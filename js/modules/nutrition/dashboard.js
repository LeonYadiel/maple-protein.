import { $, el, fmt } from '../../core/dom.js';
import { day, getHistory } from './history.js';
import { summarizeNutrient } from './nutrition.js';


/* DAILY NUTRITION DATA */

export function getDailyNutrition(logs, date) {
  const entries = date
    ? logs.filter(entry => entry.date === date)
    : [];

  return {
    entries,

    nutrients: {
      protein: summarizeNutrient(entries, 'protein'),
      calories: summarizeNutrient(entries, 'calories'),
      carbs: summarizeNutrient(entries, 'carbs'),
      fat: summarizeNutrient(entries, 'fat')
    }
  };
}

export function initializeDashboard(records) {
  const date = $('date');
  const period = $('period');
  const panel = $('historyPanel');
  date.value = day(new Date());

  function refreshHistory() {
    if (!panel.open) return;
    if (!date.value) {
      $('stats').replaceChildren();
      $('chart').replaceChildren();
      $('averages').textContent = '';
      return;
    }
    const { logs, goal } = records.read();
    renderHistory(getHistory(logs, date.value, Number(period.value)), goal);
  }

  let nutrients;

  function refreshDay() {
    const { logs, goal } = records.read();
    const dayData = getDailyNutrition(logs, date.value);

    nutrients = dayData.nutrients;

    renderEntries(dayData.entries, records.remove);
    renderProgress(nutrients, goal);
    refreshHistory();
  }

  date.onchange = refreshDay;
  period.onchange = refreshHistory;
  panel.addEventListener('toggle', refreshHistory);
  records.subscribe((next, before) => {
    if (next.logs !== before.logs) {
      refreshDay();
    } else if (next.goal !== before.goal) {
      renderProgress(nutrients, next.goal);
      refreshHistory();
    }
  });

  refreshDay();
  return () => date.value;
}

/* NUTRIENT PROGRESS */

export function calculateProgress(summary, goal) {
  const complete = summary.total !== null;
  const amount = summary.total ?? summary.subtotal;

  const hasGoal =
    Number.isFinite(goal) && goal > 0;

  const result = {
    amount,
    complete,
    percent: null,
    fill: null,
    remaining: null,
    excess: null
  };

  if (!hasGoal || !Number.isFinite(amount)) {
    return result;
  }

  const percent = (amount / goal) * 100;

  if (!Number.isFinite(percent)) {
    return result;
  }

  result.percent = percent;
  result.fill = Math.min(percent, 100);

  if (complete) {
    result.remaining = Math.max(0, goal - amount);
    result.excess = Math.max(0, amount - goal);
  }

  return result;
}


/* PROGRESS RENDERING */

function renderProgress(nutrients, goal) {
  const progress = calculateProgress(
    nutrients.protein,
    goal
  );

  const amount = progress.amount ?? 0;

  $('today').textContent =
    fmt(amount) + ' / ' + fmt(goal);

  $('progress').max = goal;
  $('progress').value = amount;

  $('remaining').textContent =
    progress.remaining === 0
      ? 'Goal reached!'
      : fmt(progress.remaining ?? goal) + ' remaining';
}

function renderEntries(logs, onDelete) {
  let entries = $('entries');
  entries.replaceChildren();

  logs.forEach(x => {
    let r = el('div', '');
    r.className = 'entry';

    let desc = el('div', x.name + ' · ' + fmt(x.protein));

    if (x.items) {
      desc.append(
        el(
          'small',
          ' (' + x.items.map(
            i => i.name + ' ' + i.weight + ' g'
          ).join(', ') + ')'
        )
      );
    }

    let b = el('button', 'Delete');
    b.className = 'secondary';

    b.onclick = () => onDelete(x);

    r.append(desc, b);
    entries.append(r);
  });

  if (!entries.children.length) {
    entries.textContent = 'No meals logged yet.';
  }
}

function renderHistory(summary, g) {
  const {
    today: v, week: wt, month: mt, weekAverage, monthAverage, chart
  } = summary;

  $('stats').replaceChildren();

  [
    ['Day', v],
    ['Week', wt],
    ['Month', mt]
  ].forEach(([k, n]) => {
    let box = el('div', k);
    box.append(el('strong', fmt(n)));
    $('stats').append(box);
  });

  $('averages').textContent =
    'Week average: ' +
    fmt(weekAverage) +
    ' · Month average: ' +
    fmt(monthAverage);

  const max = Math.max(g, ...chart.map(row => row.protein));

  $('chart').replaceChildren();

  chart.forEach(({ date: k, protein }) => {
    let r = el('div', '');
    r.className = 'chartrow';

    let b = el('div', '');
    b.className = 'bar';
    b.style.width = (100 * protein / max) + '%';

    r.append(
      el('span', k.slice(5)),
      b,
      el('span', fmt(protein))
    );

    $('chart').append(r);
  });
}
