const { test } = require('node:test');
const assert = require('node:assert/strict');

const {
  createNavigation,
  initializeNavigation
} = require('../js/core/navigation.js');


/* VIEW NAVIGATION */

test('Start on Today and reach every Kintsugi view', () => {
  const nav = createNavigation();

  assert.equal(nav.currentView(), 'today');

  for (const view of ['log', 'history', 'settings', 'detail', 'today']) {
    assert.equal(nav.navigate(view), true);
    assert.equal(nav.currentView(), view);
  }
});


/* INVALID VIEW PROTECTION */

test('Reject invalid views without changing state or notifying', () => {
  const nav = createNavigation();

  nav.navigate('history');

  nav.subscribe(() => assert.fail('Unexpected view change'));

  for (const view of ['', 'unknown', null, undefined, 0]) {
    assert.equal(nav.navigate(view), false);
    assert.equal(nav.currentView(), 'history');
  }
});


/* DUPLICATE EVENT PROTECTION */

test('Notify once per change with the new and previous views', () => {
  const nav = createNavigation();
  const changes = [];

  nav.subscribe((next, previous) => {
    changes.push([next, previous]);
  });

  nav.navigate('log');
  nav.navigate('log');
  nav.navigate('today');

  assert.deepEqual(changes, [
    ['log', 'today'],
    ['today', 'log']
  ]);
});


/* LISTENER CLEANUP */

test('Unsubscribe one listener while keeping the other active', () => {
  const nav = createNavigation();
  const calls = [];

  const stop = nav.subscribe(() => calls.push('first'));

  nav.subscribe(() => calls.push('second'));

  nav.navigate('detail');
  stop();
  nav.navigate('today');

  assert.deepEqual(calls, ['first', 'second', 'second']);
});


/* EXISTING LAYOUT COMPATIBILITY */

test('Keep the existing layout usable without views', () => {
  const root = {
    querySelectorAll: () => []
  };

  assert.equal(initializeNavigation(root), null);
});


/* INTERFACE INTEGRATION */

test('Switch views, reject missing screens and clean up clicks', () => {
  const views = ['today', 'log'].map(view => ({
    dataset: { view }
  }));

  const buttons = ['today', 'log', 'detail'].map(nav =>
    Object.assign(new EventTarget(), {
      dataset: { nav },

      classList: {
        toggle(key, value) {
          this[key] = value;
        }
      },

      setAttribute(key, value) {
        this[key] = value;
      },

      removeAttribute(key) {
        delete this[key];
      }
    })
  );

  const root = {
    querySelectorAll(selector) {
      if (selector === '[data-view]') return views;
      if (selector === 'button[data-nav]') return buttons;
      return [];
    }
  };

  const nav = initializeNavigation(root);

  const click = index =>
    buttons[index].dispatchEvent(new Event('click'));

  assert.equal(buttons[0]['aria-current'], 'page');

  assert.deepEqual(
    views.map(v => v.hidden),
    [false, true]
  );

  click(1);

  assert.equal(nav.currentView(), 'log');
  assert.equal(buttons[1].classList.active, true);
  assert.equal(buttons[1]['aria-current'], 'page');
  assert.equal(buttons[0]['aria-current'], undefined);

  assert.deepEqual(
    views.map(v => v.hidden),
    [true, false]
  );

  click(2);

  assert.equal(nav.currentView(), 'log');

  nav.destroy();
  click(0);

  assert.equal(nav.currentView(), 'log');
});
