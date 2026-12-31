/* APPLICATION NAVIGATION */

export const DEFAULT_VIEW = 'today';

export const VIEWS = Object.freeze([
  'today',
  'log',
  'history',
  'settings',
  'detail'
]);


/* VIEW VALIDATION */

export function isValidView(view) {
  return VIEWS.includes(view);
}


/* NAVIGATION CONTROLLER */

export function createNavigation() {
  let current = DEFAULT_VIEW;

  const listeners = new Set();

  function navigate(view) {
    if (!isValidView(view)) return false;

    if (view === current) return true;

    const previous = current;

    current = view;

    for (const listener of listeners) {
      listener(current, previous);
    }

    return true;
  }

  function subscribe(listener) {
    listeners.add(listener);

    return () => listeners.delete(listener);
  }

  return {
    navigate,
    subscribe,
    currentView: () => current
  };
}
