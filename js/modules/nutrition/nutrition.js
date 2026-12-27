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
