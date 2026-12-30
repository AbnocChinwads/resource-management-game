export function canStartRecipe(recipe, data) {
  const recipeInputs = data.recipeInputs;
  const inputs = recipeInputs.filter((input) => input.recipe_id === recipe.id);
  const resources = data.resources;
  const buildings = data.buildings;
  let canStart = true;

  inputs.forEach((input) => {
    const resource = resources.find(
      (r) => r.resource_type_id === input.resource_type_id,
    );

    const amount = resource?.amount ?? 0;

    if (amount < input.amount) {
      canStart = false;
    }
  });

  if (recipe.required_building_id) {
    const hasBuilding = buildings.some(
      (b) => b.building_id === recipe.required_building_id,
    );

    if (!hasBuilding) {
      canStart = false;
    }
  }

  return canStart;
}
