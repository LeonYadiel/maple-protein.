/* GENERAL NUTRIENT CALCULATION */

export function calculateNutrient(weight, rate, servingSize) {
  if (
    !Number.isFinite(weight) ||
    !Number.isFinite(rate) ||
    !Number.isFinite(servingSize) ||
    weight <= 0 ||
    servingSize <= 0 ||
    rate < 0
  ) {
    return 0;
  }

  return (weight / servingSize) * rate;
}


/* MASS-BASED NUTRIENTS */

export function calculateMacro(weight, rate, servingSize) {
  if (rate > servingSize) {
    return 0;
  }

  return calculateNutrient(weight, rate, servingSize);
}


/* PROTEIN */

export function calculateProtein(weight, rate, servingSize) {
  return calculateMacro(weight, rate, servingSize);
}


/* CALORIES */

export function calculateCalories(weight, rate, servingSize) {
  return calculateNutrient(weight, rate, servingSize);
}
