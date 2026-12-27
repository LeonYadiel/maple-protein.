const { test } = require('node:test');
const assert = require('node:assert/strict');

const {
  filterFoodRecords,
  fetchFoodRecords,
  getFoodSelection
} = require('../js/modules/nutrition/nutrition.js');

test('Food filtering by category and search', () => {
  const a = { name: 'Chicken breast', category: 'meat' };
  const b = { name: 'Turkey', category: 'meat' };
  const c = { name: 'Chickpeas', category: 'legumes' };
  const foods = [a, b, c];

  assert.deepEqual(filterFoodRecords(foods, 'all', ''), [a, b, c]);
  assert.deepEqual(filterFoodRecords(foods, 'meat', ''), [a, b]);
  assert.deepEqual(filterFoodRecords(foods, 'all', ' CHICK '), [a, c]);
  assert.deepEqual(filterFoodRecords(foods, 'meat', 'chick'), [a]);
  assert.deepEqual(filterFoodRecords(foods, 'all', 'salmon'), []);
  assert.deepEqual(filterFoodRecords([], 'all', ''), []);
});


/* FOOD DATABASE */

const library = require('../data/foods.json');

const readFoods = records => fetchFoodRecords(async () => ({
  ok: true,
  json: async () => records
}));

test('Load the full food library', async () => {
  assert.deepEqual(await readFoods(library), library);
});

test('Reject empty or invalid food records', async () => {
  for (const records of [
    [],
    null,
    [{ ...library[0], protein: -1 }]
  ]) {
    await assert.rejects(
      readFoods(records),
      /Invalid food database/
    );
  }
});

test('Reject duplicate IDs, names and reserved names', async () => {
  const [a, b] = library;

  for (const patch of [
    { id: a.id },
    { name: a.name },
    { name: 'Custom food' }
  ]) {
    await assert.rejects(
      readFoods([a, { ...b, ...patch }]),
      /Duplicate or reserved/
    );
  }
});

test('Report unavailable food database', async () => {
  const missing = async () => ({
    ok: false,
    status: 404
  });

  await assert.rejects(
    fetchFoodRecords(missing),
    /HTTP error: 404/
  );
});


/* FOOD SELECTION TESTS */
test('Food selection preserves serving and input rules', () => {
  const foods = {
    Chicken: 31,
    'Custom food': 0
  };

  assert.deepEqual(getFoodSelection('Chicken', foods), {
    isCustom: false,
    servingSize: 100,
    rate: 31,
    canAdd: true
  });

  assert.deepEqual(getFoodSelection('Custom food', foods), {
    isCustom: true,
    servingSize: 100,
    rate: 0,
    canAdd: true
  });

  assert.deepEqual(getFoodSelection('', foods), {
    isCustom: false,
    servingSize: 100,
    rate: '',
    canAdd: false
  });
});
