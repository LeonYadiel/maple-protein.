const { test } = require('node:test');
const assert = require('node:assert/strict');

const {
  getDailyNutrition,
  calculateProgress
} = require('../js/modules/nutrition/dashboard.js');

const date = '2026-12-31';

const meal = {
  date,
  protein: 31,
  calories: 165,
  carbs: 0,
  fat: 3.6
};


/* DAILY NUTRITION */

test('Summarize only the selected day across all four nutrients', () => {
  const other = { ...meal, date: '2026-12-30' };

  const { entries, nutrients } = getDailyNutrition(
    [other, meal],
    date
  );

  assert.deepEqual(entries, [meal]);

  for (const key of ['protein', 'calories', 'carbs', 'fat']) {
    assert.equal(nutrients[key].total, meal[key], key);
  }
});


/* PROGRESS BAR LIMITS */

test('Cap bar fill while preserving actual progress and excess', () => {
  for (const [protein, fill, remaining, excess] of [
    [50, 50, 50, 0],
    [100, 100, 0, 0],
    [125, 100, 0, 25]
  ]) {
    const { nutrients } = getDailyNutrition(
      [{ date, protein }],
      date
    );

    assert.deepEqual(calculateProgress(nutrients.protein, 100), {
      amount: protein,
      complete: true,
      percent: protein,
      fill,
      remaining,
      excess
    });
  }
});


/* INCOMPLETE NUTRITION */

test('Keep partial calories separate from complete protein', () => {
  const logs = [meal, { date, protein: 10 }];
  const { nutrients } = getDailyNutrition(logs, date);

  assert.equal(nutrients.protein.total, 41);

  assert.deepEqual(calculateProgress(nutrients.calories, 330), {
    amount: 165,
    complete: false,
    percent: 50,
    fill: 50,
    remaining: null,
    excess: null
  });
});


/* ZERO AND EMPTY DAYS */

test('Distinguish zero intake from an empty day', () => {
  const day = getDailyNutrition([meal], date);
  const empty = getDailyNutrition([], date);

  assert.equal(
    calculateProgress(day.nutrients.carbs, 200).fill,
    0
  );

  assert.equal(
    calculateProgress(empty.nutrients.carbs, 200).fill,
    null
  );
});


/* INVALID GOALS */

test('Keep the amount when a goal is missing or invalid', () => {
  const { nutrients } = getDailyNutrition([meal], date);

  for (const goal of [undefined, null, 0, -1, NaN, Infinity]) {
    assert.deepEqual(calculateProgress(nutrients.fat, goal), {
      amount: 3.6,
      complete: true,
      percent: null,
      fill: null,
      remaining: null,
      excess: null
    });
  }
});
