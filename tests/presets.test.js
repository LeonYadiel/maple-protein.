const { test } = require('node:test');
const assert = require('node:assert/strict');

const {
  copyPreset,
  preparePreset,
  removePreset
} = require('../js/modules/nutrition/presets.js');


/* PRESET VALIDATION */

test('Reject unnamed or empty presets', () => {
  assert.equal(preparePreset([], ' ', [{}]), null);
  assert.equal(preparePreset([], 'Lunch', []), null);
});


/* INGREDIENT ISOLATION */

test('Isolate saved and loaded ingredients', () => {
  const items = [
    {
      name: 'Chicken',
      weight: 150,
      protein: 46.5
    }
  ];

  const saved = preparePreset([], ' Lunch ', items).next[0];

  items[0].weight = 1;
  copyPreset(saved).items[0].weight = 2;

  assert.equal(saved.name, 'Lunch');
  assert.equal(saved.items[0].weight, 150);
});


/* OVERWRITE AND DELETE */

test('Overwrite by name and delete without mutating the original', () => {
  const list = [
    { name: 'Lunch', items: [] },
    { name: 'Tea', items: [] }
  ];

  const { existing, next } = preparePreset(
    list,
    ' LUNCH ',
    [{ name: 'Rice' }]
  );

  assert.equal(existing, list[0]);
  assert.equal(next.length, 2);
  assert.equal(next[0].items[0].name, 'Rice');

  assert.deepEqual(removePreset(next, 0), [list[1]]);
  assert.equal(next.length, 2);
  assert.equal(list[0].items.length, 0);
});
