const { test } = require('node:test');
const assert = require('node:assert/strict');

const {
  loadData,
  saveData,
  parseBackup,
  loadPanelPreferences,
  savePanelPreferences
} = require('../js/core/storage.js');

/* SIMULATED BROWSER STORAGE */

function mockStorage(t, value) {
  const original = Object.getOwnPropertyDescriptor(
    globalThis,
    'localStorage'
  );

  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem(key) {
        assert.equal(key, 'mapleProteinV1');

        if (value instanceof Error) {
          throw value;
        }

        return value;
      },

      setItem() {
        assert.fail('Unexpected storage write.');
      },

      removeItem() {
        assert.fail('Unexpected storage deletion.');
      },

      clear() {
        assert.fail('Unexpected storage reset.');
      }
    }
  });

  t.after(() => {
    if (original) {
      Object.defineProperty(
        globalThis,
        'localStorage',
        original
      );
    } else {
      delete globalThis.localStorage;
    }
  });
}

/* EXISTING APPLICATION DATA */

test('Preserve existing application records', t => {
  const data = {
    goal: 135,
    logs: [
      {
        id: 1,
        date: '2026-12-26',
        name: 'Migration Test',
        protein: 25
      }
    ],
    presets: [
      {
        name: 'Migration Chicken',
        items: [
          {
            name: 'Chicken breast, cooked',
            weight: 150,
            protein: 46.5
          }
        ]
      }
    ]
  };

  mockStorage(t, JSON.stringify(data));

  assert.deepEqual(loadData(), data);
});

/* MISSING STORAGE */

test('Return null for missing records', t => {
  mockStorage(t, null);

  assert.equal(loadData(), null);
});

/* CORRUPTED STORAGE */

test('Reject malformed JSON', t => {
  mockStorage(t, '{invalid');

  assert.throws(() => loadData(), SyntaxError);
});

/* INVALID DATA STRUCTURE */

test('Reject invalid application structure', t => {
  mockStorage(t, JSON.stringify({
    goal: 135,
    logs: 'invalid',
    presets: []
  }));

  assert.throws(
    () => loadData(),
    /Invalid stored application data/
  );
});

/* STORAGE ACCESS FAILURE */

test('Propagate storage access failures', t => {
  mockStorage(t, new Error('Storage unavailable'));

  assert.throws(
    () => loadData(),
    /Storage unavailable/
  );
});

/* SIMULATED WRITABLE STORAGE */

function mockWritableStorage(t) {
  let stored = JSON.stringify({
    goal: 135,
    logs: [
      {
        id: 1,
        date: '2026-12-26',
        name: 'Migration Test',
        protein: 25
      }
    ],
    presets: []
  });

  mockStorage(t, stored);

  localStorage.getItem = key => {
    assert.equal(key, 'mapleProteinV1');
    return stored;
  };

  localStorage.setItem = (key, value) => {
    assert.equal(key, 'mapleProteinV1');
    stored = value;
  };

  return () => stored;
}


/* SUCCESSFUL STORAGE WRITE */

test('Save and reload application data', t => {
  const snapshot = mockWritableStorage(t);

  const data = loadData();

  data.goal = 150;

  const saved = saveData(data);

  assert.equal(saved, snapshot());
  assert.deepEqual(loadData(), data);
});


/* INVALID STORAGE WRITES */

const invalidWrites = [
  ['Reject zero goal', { goal: 0 }],
  ['Reject excessive goal', { goal: 501 }],
  ['Reject invalid goal', { goal: NaN }],
  ['Reject invalid logs', { logs: null }],
  ['Reject invalid presets', { presets: null }],
  ['Reject negative protein', {
    logs: [{
      date: '2026-12-26',
      name: 'Invalid',
      protein: -10
    }]
  }],
  ['Reject invalid ingredient', {
    presets: [{
      name: 'Invalid meal',
      items: [{
        name: 'Chicken',
        weight: -100,
        protein: 31
      }]
    }]
  }]
];

for (const [name, changes] of invalidWrites) {
  test(name, t => {
    const snapshot = mockWritableStorage(t);
    const original = snapshot();

    const data = {
      ...loadData(),
      ...changes
    };

    assert.throws(() => saveData(data), /Invalid/);

    assert.equal(snapshot(), original);
  });
}


/* STORAGE WRITE FAILURE */

test('Preserve records when storage write fails', t => {
  const snapshot = mockWritableStorage(t);
  const original = snapshot();

  const data = loadData();
  data.goal = 200;

  localStorage.setItem = () => {
    throw new Error('Storage quota exceeded');
  };

  assert.throws(
    () => saveData(data),
    /Storage quota exceeded/
  );

  assert.equal(snapshot(), original);
});


/* SERIALIZATION FAILURE */

test('Preserve records when serialization fails', t => {
  const snapshot = mockWritableStorage(t);
  const original = snapshot();

  const data = loadData();

  data.circular = data;

  assert.throws(
    () => saveData(data),
    TypeError
  );

  assert.equal(snapshot(), original);
});
  

/* FAILED INITIALIZATION PROTECTION */

const initializationFailures = [
  ['Block writes after corrupted JSON', '{invalid', SyntaxError],

  ['Block writes after invalid stored data',
    JSON.stringify({
      goal: 135,
      logs: 'invalid',
      presets: []
    }),
    /Invalid stored application data/
  ],

  ['Block writes after storage access failure',
    new Error('Storage unavailable'),
    /Storage unavailable/
  ]
];

for (const [name, value, expected] of initializationFailures) {
  test(name, t => {
    mockStorage(t, value);

    assert.throws(() => loadData(), expected);

    assert.throws(
      () => saveData({
        goal: 135,
        logs: [],
        presets: []
      }),
      /initialization incomplete/
    );
  });
}


/* EXTERNAL STORAGE MODIFICATION */

test('Prevent overwriting externally modified records', t => {
  const snapshot = mockWritableStorage(t);
  const data = loadData();

  const externalData = {
    ...data,
    goal: 180
  };

  localStorage.setItem(
    'mapleProteinV1',
    JSON.stringify(externalData)
  );

  data.goal = 150;

  assert.throws(
    () => saveData(data),
    /Storage changed externally/
  );

  assert.equal(
    snapshot(),
    JSON.stringify(externalData)
  );

  assert.throws(
    () => saveData(data),
    /initialization incomplete/
  );
});


/* FIRST-TIME USER INITIALIZATION */

test('Allow first save after missing storage', t => {
  mockStorage(t, null);

  let stored = null;

  localStorage.setItem = (key, value) => {
    assert.equal(key, 'mapleProteinV1');
    stored = value;
  };

  assert.equal(loadData(), null);

  const data = {
    goal: 110,
    logs: [],
    presets: []
  };

  saveData(data);

  assert.deepEqual(JSON.parse(stored), data);
});


/* SNAPSHOT SYNCHRONIZATION */

test('Allow consecutive successful saves', t => {
  const snapshot = mockWritableStorage(t);
  const data = loadData();

  data.goal = 150;
  saveData(data);

  data.goal = 160;
  saveData(data);

  assert.deepEqual(JSON.parse(snapshot()), data);
});


/* SIMULATED PANEL STORAGE */

function mockPanelStorage(t) {
  mockStorage(t, null);

  const records = new Map();

  localStorage.getItem = key =>
    records.get(key) ?? null;

  localStorage.setItem = (key, value) => {
    records.set(key, value);
  };

  return records;
}


/* PANEL PREFERENCE PERSISTENCE */

test('Save and restore panel preferences', t => {
  mockPanelStorage(t);

  const preferences = {
    quickLogPanel: true,
    historyPanel: false
  };

  savePanelPreferences('/app/', preferences);

  assert.deepEqual(
    loadPanelPreferences('/app/'),
    preferences
  );
});


/* MISSING PREFERENCES */

test('Return empty preferences for new users', t => {
  mockPanelStorage(t);

  assert.deepEqual(
    loadPanelPreferences('/app/'),
    {}
  );
});


/* PATH NORMALIZATION */

test('Normalize index.html panel storage paths', t => {
  mockPanelStorage(t);

  savePanelPreferences('/app/index.html', {
    historyPanel: true
  });

  assert.deepEqual(
    loadPanelPreferences('/app/'),
    { historyPanel: true }
  );
});


/* ENVIRONMENT ISOLATION */

test('Separate staging and production panels', t => {
  mockPanelStorage(t);

  savePanelPreferences('/maple-protein./', {
    quickLogPanel: true
  });

  savePanelPreferences('/maple-protein-staging/', {
    quickLogPanel: false
  });

  assert.equal(
    loadPanelPreferences('/maple-protein./').quickLogPanel,
    true
  );

  assert.equal(
    loadPanelPreferences('/maple-protein-staging/').quickLogPanel,
    false
  );
});


/* INVALID PANEL PREFERENCES */

test('Reject invalid panel preference values', t => {
  const records = mockPanelStorage(t);

  assert.throws(
    () => savePanelPreferences('/app/', {
      historyPanel: 'invalid'
    }),
    /Invalid panel preferences/
  );

  assert.equal(records.size, 0);
});


/* NUTRITION RECORD ISOLATION */

test('Panel changes preserve nutrition records', t => {
  const records = mockPanelStorage(t);

  const original = JSON.stringify({
    goal: 135,
    logs: [],
    presets: []
  });

  records.set('mapleProteinV1', original);

  savePanelPreferences('/app/', {
    historyPanel: true
  });

  assert.equal(
    records.get('mapleProteinV1'),
    original
  );

  assert.equal(
    records.get('mapleProteinPanelsV1:/app/'),
    JSON.stringify({ historyPanel: true })
  );
});


/* BACKUP VALIDATION */

const backup = {
  goal: 135,
  logs: [
    {
      date: '2024-02-29',
      name: 'Lunch',
      protein: 25
    }
  ],
  presets: [
    {
      name: 'Chicken',
      items: [
        {
          name: 'Chicken',
          weight: 150,
          protein: 46.5
        }
      ]
    }
  ]
};

test('Preview a leap-day backup without saving it', t => {
  const snapshot = mockWritableStorage(t);
  const before = snapshot();

  assert.deepEqual(
    parseBackup(JSON.stringify(backup)),
    backup
  );

  assert.equal(snapshot(), before);
});

const withDate = date => ({
  ...backup,
  logs: [{ ...backup.logs[0], date }]
});

const invalidBackups = [
  [
    'Malformed JSON',
    '{',
    SyntaxError
  ],
  [
    'Invalid goal',
    { ...backup, goal: 0 },
    /Invalid application data/
  ],
  [
    'Impossible date',
    withDate('2026-02-29'),
    /Invalid log date/
  ],
  [
    'Wrong date format',
    withDate('2026-2-01'),
    /Invalid log date/
  ],
  [
    'Invalid ingredient',
    {
      ...backup,
      presets: [{ name: 'Meal', items: [{}] }]
    },
    /Invalid ingredient/
  ]
];

for (const [name, change, expected] of invalidBackups) {
  test('Reject backup without changing storage: ' + name, t => {
    const snapshot = mockWritableStorage(t);
    const before = snapshot();

    const text = typeof change === 'string'
      ? change
      : JSON.stringify(change);

    assert.throws(() => parseBackup(text), expected);
    assert.equal(snapshot(), before);
  });
}


/* NUTRIENT STORAGE COMPATIBILITY */

test('Preserve legacy logs, unknown nutrients and zeros', t => {
  mockWritableStorage(t);

  const data = loadData();

  const item = {
    name: 'Egg',
    weight: 50,
    protein: 6,
    carbs: 0,
    fat: null
  };

  data.logs.push({
    ...data.logs[0],
    id: 2,
    protein: 6,
    calories: 75,
    items: [item]
  });

  data.presets.push({
    name: 'Breakfast',
    items: [item]
  });

  saveData(data);

  assert.deepEqual(loadData(), data);
  assert.deepEqual(parseBackup(JSON.stringify(data)), data);
});


/* INVALID NUTRIENT PROTECTION */

test('Reject invalid nutrients without changing storage', t => {
  const snapshot = mockWritableStorage(t);
  const before = snapshot();
  const data = loadData();

  const item = {
    name: 'Egg',
    weight: 50,
    protein: 6
  };

  data.logs[0].items = [{ ...item }];

  data.presets.push({
    name: 'Breakfast',
    items: [item]
  });

  for (const [record, key, value] of [
    [data.logs[0], 'calories', -1],
    [data.logs[0].items[0], 'carbs', '5'],
    [item, 'fat', false]
  ]) {
    record[key] = value;

    const error = new RegExp('Invalid ' + key);

    assert.throws(() => saveData(data), error);

    assert.throws(
      () => parseBackup(JSON.stringify(data)),
      error
    );

    assert.equal(snapshot(), before);

    delete record[key];
  }
});
