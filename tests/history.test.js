const { test } = require('node:test');
const assert = require('node:assert/strict');

const {
  getHistory
} = require('../js/modules/nutrition/history.js');


/* DAILY TOTALS */

test('Count multiple entries and exclude future dates', () => {
  const h = getHistory([
    { date: '2024-03-01', protein: 10 },
    { date: '2024-03-01', protein: 20 },
    { date: '2024-03-02', protein: 99 }
  ], '2024-03-01', 7);

  assert.deepEqual(
    [h.today, h.week, h.month],
    [30, 30, 30]
  );
});


/* WEEKLY AND MONTHLY AVERAGES */

test('Monday resets the week and missing days count as zero', () => {
  const h = getHistory([
    { date: '2024-03-03', protein: 30 },
    { date: '2024-03-04', protein: 20 }
  ], '2024-03-05', 7);

  assert.deepEqual(
    [h.today, h.weekAverage, h.monthAverage],
    [0, 10, 10]
  );
});


/* CALENDAR BOUNDARIES */

test('Chart includes leap day across the month boundary', () => {
  const h = getHistory([
    { date: '2024-02-29', protein: 15 }
  ], '2024-03-01', 30);

  assert.equal(h.chart.length, 30);
  assert.equal(h.week, 15);
  assert.equal(h.month, 0);

  assert.deepEqual(h.chart.slice(-2), [
    { date: '2024-02-29', protein: 15 },
    { date: '2024-03-01', protein: 0 }
  ]);
});
