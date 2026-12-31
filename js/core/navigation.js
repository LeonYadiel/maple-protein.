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


/* CONNECT NAVIGATION TO THE INTERFACE */

export function initializeNavigation(root = document) {
  const views = [...root.querySelectorAll('[data-view]')]
    .filter(view => isValidView(view.dataset.view));

  const available = new Set(
    views.map(view => view.dataset.view)
  );

  if (!available.has(DEFAULT_VIEW)) return null;

  const navigation = createNavigation();
  const buttons = root.querySelectorAll('button[data-nav]');
  const controller = new AbortController();


  /* SAFE NAVIGATION */

  function navigate(view) {
    return available.has(view) && navigation.navigate(view);
  }


  /* VIEW RENDERING */

  function render(current) {
    for (const view of views) {
      view.hidden = view.dataset.view !== current;
    }

    for (const button of buttons) {
      const active = button.dataset.nav === current;

      button.classList.toggle('active', active);

      if (active) {
        button.setAttribute('aria-current', 'page');
      } else {
        button.removeAttribute('aria-current');
      }
    }
  }


  /* NAVIGATION EVENTS */

  for (const button of buttons) {
    button.addEventListener(
      'click',
      () => navigate(button.dataset.nav),
      { signal: controller.signal }
    );
  }

  const unsubscribe = navigation.subscribe(render);

  render(navigation.currentView());


  /* PUBLIC INTERFACE AND CLEANUP */

  return {
    ...navigation,
    navigate,

    destroy() {
      controller.abort();
      unsubscribe();
    }
  };
}
