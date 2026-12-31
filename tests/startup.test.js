const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

// Each scenario gets fresh ES modules, event handlers and simulated storage.
const scenarios = {
  history: 'Defer hidden history and preserve entries during goal and period changes',
  failure: 'Keep the draft and previous records when a meal write fails',
  restore: 'Refresh goal, totals and presets only after confirmed restore',
  race: 'Protect a new log while a backup is being read',
  deletion: 'Delete only the selected record even with repeated IDs',
  library: 'Start with saved records and populate the food library',
  fallback: 'Start without the database and log one custom meal',
  quick: 'Log once per quick click after repeated dashboard renders',
  meal: 'Add one ingredient and save one meal after repeated renders'
};

// Small DOM substitute for the controls used by the current tracker.
class Control {
  children = [];
  style = {};
  listeners = new Map();

  constructor(text = '', value = '') {
    this.textContent = text;
    this.value = value;
  }

  set value(input) { this.raw = String(input); }
  get value() { return this.raw; }
  set selectedIndex(index) { this.value = this.children[index]?.value ?? ''; }

  append(...nodes) { this.children.push(...nodes); }
  replaceChildren(...nodes) {
    this.children = nodes;
    this.selectedIndex = 0;
  }
  add(option) {
    this.append(option);
    if (this.children.length === 1) this.selectedIndex = 0;
  }
  addEventListener(event, handler) {
    if (!this.listeners.has(event)) this.listeners.set(event, new Set());
    this.listeners.get(event).add(handler);
  }
  fire(event) {
    assert.ok(!this.disabled, 'Control unexpectedly disabled');
    const handlers = [...(this.listeners.get(event) ?? [])];
    if (this['on' + event]) handlers.push(this['on' + event]);
    assert.equal(handlers.length, 1, 'Expected exactly one ' + event + ' handler');
    handlers[0].call(this, { target: this });
  }
}

async function run(scenario) {
  const read = path => readFileSync(join(__dirname, '..', path), 'utf8');
  const html = read('index.html');
  const foods = JSON.parse(read('data/foods.json'));
  const controls = new Map();
  for (const match of html.matchAll(/\bid="([^"]+)"/g)) {
    controls.set(match[1], new Control());
  }
  const get = id => {
    assert.ok(controls.has(id), 'Missing HTML control ' + id);
    return controls.get(id);
  };
  get('period').value = '7';
  const panels = [...html.matchAll(/<details\b[^>]*\bid="([^"]+)"[^>]*data-panel/g)]
    .map(([, id]) => Object.assign(get(id), { id, open: false }));

  const original = { id: 1, date: '2020-01-01', name: 'Existing', protein: 7 };
  const key = 'mapleProteinV1';
  const store = new Map([[key, JSON.stringify({ goal: 135, logs: [original], presets: [] })]]);
  const logs = () => JSON.parse(store.get(key)).logs;
  const alerts = [];
  let writes = 0;
  let failWrites = false;
  const requests = [];
  Object.assign(globalThis, {
    document: {
      getElementById: get,
      createElement: () => new Control(),
      querySelectorAll: selector => selector === 'details[data-panel]' ? panels : []
    },
    Option: Control,
    location: { pathname: '/test/' },
    localStorage: {
      getItem: name => store.get(name) ?? null,
      setItem(name, value) {
        if (name === key && failWrites) throw new Error('Storage full');
        if (name === key) writes++;
        store.set(name, value);
      }
    },
    alert: message => alerts.push(message),
    fetch: async url => {
      requests.push(url);
      if (scenario === 'fallback') throw new Error('Simulated unavailable database');
      return { ok: true, json: async () => foods };
    }
  });

  await import('../js/app.js');
  // Let the in-memory fetch and JSON promises finish before interacting.
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(requests, ['./data/foods.json']);
  assert.equal(get('goal').value, '135');
  assert.deepEqual(logs(), [original]);
  assert.equal(writes, 0);
  assert.equal(get('food').disabled, false);

  if (scenario === 'fallback') {
    assert.equal(alerts.length, 1);
    assert.match(alerts.pop(), /custom food/i);
    assert.equal(get('food').value, 'Custom food');
    assert.equal(get('rate').readOnly, false);
    assert.equal(get('servingSize').readOnly, false);
  } else {
    assert.equal(get('food').children.length, foods.length);
    assert.equal(get('food').value, foods[0].name);
  }
  assert.deepEqual(alerts, []);
  if (scenario === 'library') return;

  function showHistory(open) {
    const panel = get('historyPanel');
    panel.open = open;
    for (const handler of panel.listeners.get('toggle')) handler.call(panel);
  }

  function quickLog() {
    get('quickg').value = 12;
    get('quick').fire('click');
  }

  if (scenario === 'history') {
    quickLog();
    assert.equal(get('chart').children.length, 0);
    assert.equal(get('progress').value, '12');
    const row = get('entries').children[0];
    showHistory(true);
    assert.equal(get('chart').children.length, 7);
    get('period').value = 30;
    get('period').fire('change');
    assert.equal(get('chart').children.length, 30);
    get('goal').value = 150;
    get('goal').fire('change');
    assert.equal(get('progress').max, 150);
    assert.equal(get('entries').children[0], row);
    showHistory(false);
    const last = get('chart').children.at(-1);
    quickLog();
    assert.equal(get('chart').children.at(-1), last);
    showHistory(true);
    assert.equal(get('chart').children.at(-1).children[2].textContent, '24 g');
    assert.equal(writes, 3);
    return;
  }

  if (scenario === 'failure') {
    get('weight').value = 100;
    get('add').fire('click');
    get('mealname').value = 'Draft';
    failWrites = true;
    get('saveMeal').fire('click');
    assert.match(alerts.pop(), /unable to save/i);
    assert.deepEqual(logs(), [original]);
    assert.equal(get('mealname').value, 'Draft');
    assert.equal(get('ingredients').children.length, 1);
    assert.equal(get('progress').value, '0');
    failWrites = false;
    get('saveMeal').fire('click');
    assert.equal(logs().length, 2);
    assert.equal(get('ingredients').children.length, 0);
    return;
  }

  if (['restore', 'race', 'deletion'].includes(scenario)) {
    const backup = {
      goal: 125,
      logs: [original, { ...original, date: get('date').value, protein: 18 }],
      presets: [{ name: 'Lunch', items: [{ name: 'Egg', weight: 50, protein: 6 }] }]
    };
    const input = get('import');
    input.files = [{ text: async () => JSON.stringify(backup) }];
    if (scenario === 'race') {
      const pending = input.onchange();
      quickLog();
      await pending;
      assert.match(alerts.pop(), /records changed/i);
      assert.equal(writes, 1);
      assert.equal(logs().at(-1).protein, 12);
      return;
    }
    globalThis.confirm = () => false;
    await input.onchange();
    assert.equal(writes, 0);
    assert.equal(get('goal').value, '135');
    globalThis.confirm = () => true;
    await input.onchange();
    assert.equal(writes, 1);
    assert.equal(get('goal').value, '125');
    assert.equal(get('progress').value, '18');
    assert.equal(get('presets').children[1].textContent, 'Lunch');
    if (scenario === 'deletion') {
      const button = get('entries').children[0].children[1];
      button.fire('click');
      button.fire('click');
      assert.deepEqual(logs(), [original]);
      assert.equal(writes, 2);
    }
    return;
  }

  showHistory(true);
  for (const days of [30, 7, 30, 7]) {
    get('period').value = days;
    get('period').fire('change');
    get('date').fire('change');
    assert.equal(get('chart').children.length, days);
  }
  assert.equal(writes, 0);
  if (scenario === 'quick') {
    for (const grams of [13, 17]) {
      const before = writes;
      get('quickg').value = grams;
      get('quick').fire('click');
      assert.equal(writes, before + 1);
      assert.equal(logs().length, writes + 1);
      const saved = logs().at(-1);

      assert.equal(saved.protein, grams);

      for (const key of ['calories', 'carbs', 'fat', 'items']) {
        assert.equal(
          Object.hasOwn(saved, key),
          false,
          'Unexpected ' + key
        );
      }
    }
    assert.equal(get('progress').value, '30');
  } else {
    if (scenario === 'fallback') {
      get('rate').value = 10;
      get('servingSize').value = 50;
    }
    get('weight').value = 100;
    get('add').fire('click');
    assert.equal(get('ingredients').children.length, 1);
    assert.equal(writes, 0);
    get('mealname').value = 'Test meal';
    get('saveMeal').fire('click');
    assert.equal(writes, 1);
    assert.equal(logs().length, 2);
    const saved = logs()[1];
    const custom = scenario === 'fallback';

    assert.equal(saved.items.length, 1);
    assert.equal(saved.protein, custom ? 20 : foods[0].protein);

    for (const key of ['calories', 'carbs', 'fat']) {
      const expected = custom ? null : foods[0][key];

      assert.equal(saved[key], expected, 'Meal ' + key);

      assert.equal(
        saved.items[0][key] ?? null,
        expected,
        'Ingredient ' + key
      );
    }
  }
  assert.deepEqual(logs()[0], original);
  assert.deepEqual(alerts, []);
}

if (process.argv[2] === '--scenario') {
  run(process.argv[3]).catch(error => {
    console.error(error);
    process.exitCode = 1;
  });
} else {
  const { test } = require('node:test');
  for (const [key, title] of Object.entries(scenarios)) {
    test(title, () => {
      const result = spawnSync(process.execPath, [__filename, '--scenario', key], {
        encoding: 'utf8',
        timeout: 10000
      });
      assert.ifError(result.error);
      assert.equal(result.status, 0, result.stderr || result.stdout);
    });
  }
}
