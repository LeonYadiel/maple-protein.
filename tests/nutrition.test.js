const { test } = require('node:test');
const assert = require('node:assert/strict');

const {
  filterFoodRecords,
  fetchFoodRecords,
  getFoodSelection,
  createIngredient,
  prepareMeal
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


/* MEAL AND INGREDIENT TESTS */

test('Combine standard and custom servings without sharing draft items', () => {
  const a = createIngredient('Chicken', 150, '31', 100).item;
  const b = createIngredient('Custom food', 15, '24', 30).item;

  const entry = prepareMeal('', [a, b]);

  assert.equal(entry.name, 'Meal');
  assert.equal(entry.protein, 58.5);

  a.weight = 1;

  assert.equal(entry.items[0].weight, 150);
});

test('Reject invalid ingredients and distinguish blank from zero', () => {
  for (const args of [
    ['', 10, '5', 100],
    ['A', 0, '5', 100],
    ['A', 10, '5', 0],
    ['A', 10, '', 100],
    ['A', 10, '-1', 100],
    ['A', 10, '101', 100]
  ]) {
    assert.ok(createIngredient(...args).error);
  }

  const zero = createIngredient(
    'Water', 100, '0', 100
  ).item;

  assert.equal(zero.protein, 0);
  assert.equal(prepareMeal('Empty', []), null);
  assert.equal(prepareMeal('Water', [zero]), null);
});
