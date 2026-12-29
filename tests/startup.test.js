const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

// Each scenario gets fresh ES modules, event handlers and simulated storage.
const scenarios = {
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
      assert.equal(logs().at(-1).protein, grams);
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
    assert.equal(logs()[1].items.length, 1);
    assert.equal(logs()[1].protein, scenario === 'fallback' ? 20 : foods[0].protein);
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
