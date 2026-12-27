/* FOOD LIBRARY FILTERING */

export function filterFoodRecords(
  foodLibrary,
  category,
  query
) {
  const normalizedQuery = query.trim().toLowerCase();

  return foodLibrary.filter(food => {
    const matchesCategory =
      category === 'all' || food.category === category;

    const matchesSearch =
      food.name.toLowerCase().includes(normalizedQuery);

    return matchesCategory && matchesSearch;
  });
}


/* FOOD DATABASE */

export async function fetchFoodRecords(request = fetch) {
  const response = await request('./data/foods.json');

  if (!response.ok) {
    throw new Error(`HTTP error: ${response.status}`);
  }

  const records = await response.json();

  const text = value =>
    typeof value === 'string' && value.trim() !== '';

  const nutrient = value =>
    Number.isFinite(value) && value >= 0 && value <= 100;

  if (!Array.isArray(records) || !records.length || !records.every(food =>
    food && text(food.id) && text(food.name) && text(food.category) &&
    nutrient(food.protein) && nutrient(food.carbs) && nutrient(food.fat) &&
    Number.isFinite(food.calories) && food.calories >= 0
  )) {
    throw new Error('Invalid food database');
  }

  const ids = new Set(records.map(food => food.id));
  const names = new Set(records.map(food => food.name));

  if (
    ids.size !== records.length ||
    names.size !== records.length ||
    names.has('Custom food')
  ) {
    throw new Error('Duplicate or reserved food identifiers');
  }

  return records;
}


/* FOOD SELECTION */

export function getFoodSelection(name, foods) {
  return {
    isCustom: name === 'Custom food',
    servingSize: 100,
    rate: name ? (foods[name] ?? 0) : '',
    canAdd: Boolean(name)
  };
}
