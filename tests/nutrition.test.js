const { test } = require('node:test');
const assert = require('node:assert/strict');

const { filterFoodRecords } = require(
  '../js/modules/nutrition/nutrition.js'
);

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
