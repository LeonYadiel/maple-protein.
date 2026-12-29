const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const { calculateProtein } = require(
  '../js/modules/nutrition/calculator.js'
);

const root = join(__dirname, '..');

const foods = JSON.parse(
  readFileSync(join(root, 'data', 'foods.json'), 'utf8')
);

const examples = [
  ['Chicken 100 g', 100, 31, 100, 31],
  ['Chicken 150 g', 150, 31, 100, 46.5],
  ['Egg 50 g', 50, 12.6, 100, 6.3],
  ['Custom serving', 15, 24, 30, 12],
  ['Zero serving size', 15, 24, 0, 0],
  ['Negative weight', -15, 24, 30, 0],
  ['Protein exceeds serving', 15, 31, 30, 0],
  ['Zero protein', 100, 0, 100, 0],
  ['Negative protein', 100, -1, 100, 0],
  ['Non-finite weight', Infinity, 31, 100, 0],
  ['Non-finite rate', 100, NaN, 100, 0],
  ['Non-finite serving', 100, 31, Infinity, 0],
  ['Zero weight', 0, 31, 100, 0],
  ['Negative serving', 100, 31, -100, 0]
];

for (const [name, weight, rate, serving, expected] of examples) {
  test(name, () => assert.equal(calculateProtein(weight, rate, serving), expected));
}

const portions = [[25, 0.25], [50, 0.5], [100, 1], [150, 1.5], [200, 2]];
assert.ok(Array.isArray(foods) && foods.length > 0, 'Food library must not be empty');

test(`Food library: ${foods.length} foods × ${portions.length} portions`, () => {
  const failures = [];

  for (const food of foods) {
    for (const [grams, multiplier] of portions) {
      const label = `${food.id} at ${grams} g`;
      const expected = food.protein * multiplier;

      try {
        const actual = calculateProtein(
          grams,
          food.protein,
          100
        );

        if (!(
          Number.isFinite(actual) &&
          Math.abs(actual - expected) <= 1e-9
        )) {
          failures.push(
            `${label}: expected ${expected}, got ${actual}`
          );
        }
      } catch (error) {
        failures.push(`${label}: ${error.message}`);
      }
    }
  }

  if (failures.length) {
    assert.fail(failures.join('\n'));
  }
});
