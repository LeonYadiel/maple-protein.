/* APPLICATION STORAGE CONFIGURATION */

const STORAGE_KEY = 'mapleProteinV1';

/* LOAD APPLICATION DATA */

export function loadData() {
  const stored = localStorage.getItem(STORAGE_KEY);

  if (stored === null) {
    return null;
  }

  const data = JSON.parse(stored);

  if (
    !data ||
    typeof data !== 'object' ||
    !Number.isFinite(data.goal) ||
    data.goal <= 0 ||
    !Array.isArray(data.logs) ||
    !Array.isArray(data.presets)
  ) {
    throw new Error('Invalid stored application data.');
  }

  return data;
}
