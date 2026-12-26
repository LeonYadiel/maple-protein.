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


/* VALIDATE APPLICATION DATA BEFORE SAVING */

function validateData(data) {
  if (
    !data ||
    typeof data !== 'object' ||
    Array.isArray(data) ||
    !Number.isFinite(data.goal) ||
    data.goal <= 0 ||
    data.goal > 500 ||
    !Array.isArray(data.logs) ||
    !Array.isArray(data.presets)
  ) {
    throw new Error('Invalid application data.');
  }

  function validateItems(items) {
    if (!Array.isArray(items)) {
      throw new Error('Invalid ingredient list.');
    }

    for (const item of items) {
      if (
        !item ||
        typeof item.name !== 'string' ||
        !Number.isFinite(item.weight) ||
        item.weight <= 0 ||
        !Number.isFinite(item.protein) ||
        item.protein < 0
      ) {
        throw new Error('Invalid ingredient.');
      }
    }
  }

  for (const entry of data.logs) {
    if (
      !entry ||
      typeof entry.date !== 'string' ||
      typeof entry.name !== 'string' ||
      !Number.isFinite(entry.protein) ||
      entry.protein < 0
    ) {
      throw new Error('Invalid protein log entry.');
    }

    if (entry.items !== undefined) {
      validateItems(entry.items);
    }
  }

  for (const preset of data.presets) {
    if (
      !preset ||
      typeof preset.name !== 'string' ||
      !preset.name.trim()
    ) {
      throw new Error('Invalid meal preset.');
    }

    validateItems(preset.items);
  }
}


/* SAVE APPLICATION DATA */

export function saveData(data) {
  validateData(data);

  const serialized = JSON.stringify(data);

  localStorage.setItem(STORAGE_KEY, serialized);
}
