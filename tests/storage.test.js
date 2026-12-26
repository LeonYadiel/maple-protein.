const { test } = require('node:test');
const assert = require('node:assert/strict');

const { loadData } = require('../js/core/storage.js');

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
