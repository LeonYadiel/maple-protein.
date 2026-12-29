const { test } = require('node:test');
const assert = require('node:assert/strict');

const {
  calculateNutrient,
  calculateMacro,
  calculateProtein,
  calculateCalories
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
