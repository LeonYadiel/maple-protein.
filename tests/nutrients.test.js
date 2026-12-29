const { test } = require('node:test');
const assert = require('node:assert/strict');

const {
  calculateNutrient,
  calculateMacro,
  calculateProtein,
  calculateCalories,
  calculateNutrition
} = require('../js/modules/nutrition/calculator.js');


/* GENERAL NUTRIENT CALCULATIONS */

test('Calculate proportional nutrient values', () => {
  assert.equal(calculateNutrient(150, 20, 100), 30);
  assert.equal(calculateNutrient(50, 20, 100), 10);
  assert.equal(calculateNutrient(25, 12, 50), 6);
});


/* CALORIE CALCULATIONS */

test('Calculate calories exceeding serving weight', () => {
  assert.equal(calculateCalories(100, 165, 100), 165);
  assert.equal(calculateCalories(150, 165, 100), 247.5);
  assert.equal(calculateCalories(50, 600, 100), 300);
});


/* MACRONUTRIENT VALIDATION */

test('Enforce physical macronutrient limits', () => {
  assert.equal(calculateMacro(100, 101, 100), 0);
  assert.equal(calculateMacro(100, 100, 100), 100);
  assert.equal(calculateMacro(150, 30, 100), 45);
});


/* INVALID INPUT PROTECTION */

test('Reject invalid nutrient inputs', () => {
  const invalid = [
    [-100, 20, 100],
    [100, -20, 100],
    [100, 20, 0],
    [Infinity, 20, 100],
    [100, NaN, 100],
    [100, 20, Infinity]
  ];

  for (const args of invalid) {
    assert.equal(calculateNutrient(...args), 0);
    assert.equal(calculateCalories(...args), 0);
    assert.equal(calculateMacro(...args), 0);
  }
});


/* BACKWARD COMPATIBILITY */

test('Preserve existing protein calculations', () => {
  assert.equal(calculateProtein(100, 31, 100), 31);
  assert.equal(calculateProtein(150, 31, 100), 46.5);
  assert.equal(calculateProtein(100, 165, 100), 0);
});


/* COMPLETE NUTRITION DATABASE */

const foods = require('../data/foods.json');

test('Scale all four nutrients across the food library', () => {
  assert.ok(foods.length > 0);

  for (const food of foods) {
    for (const grams of [25, 50, 100, 150, 200]) {
      const result = calculateNutrition(grams, food);

      for (const key of ['protein', 'carbs', 'fat', 'calories']) {
        const expected = food[key] * grams / 100;
        const actual = result[key];

        assert.ok(
          Number.isFinite(actual) &&
          Math.abs(actual - expected) < 1e-9,
          `${food.id}, ${grams} g, ${key}: expected ${expected}, got ${actual}`
        );
      }
    }
  }
});


/* MISSING NUTRIENT PROTECTION */

test('Preserve zero and distinguish missing nutrients', () => {
  assert.deepEqual(
    calculateNutrition(50, { protein: 20, carbs: 0 }),
    { protein: 10, carbs: 0, fat: null, calories: null }
  );
});


/* CUSTOM SERVINGS */

test('Scale a custom serving and isolate invalid values', () => {
  const food = { protein: 12, carbs: 31, fat: -1, calories: 120 };

  assert.deepEqual(
    calculateNutrition(15, food, 30),
    { protein: 6, carbs: null, fat: null, calories: 60 }
  );
});


/* INVALID INPUTS */

test('Reject invalid portions and food inputs', () => {
  assert.equal(calculateNutrition(0, foods[0]), null);
  assert.equal(calculateNutrition(100, foods[0], 0), null);
  assert.equal(calculateNutrition(100, null), null);
  assert.equal(calculateNutrition(100, []), null);
});
