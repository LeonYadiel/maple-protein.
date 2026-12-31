const { test } = require('node:test');
const assert = require('node:assert/strict');

const {
  createNavigation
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
