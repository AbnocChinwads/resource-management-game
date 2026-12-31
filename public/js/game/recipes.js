export function canStartRecipe(recipe, data) {
  const requirements = getRecipeRequirements(recipe, data);

  let canStart = requirements.every(
    (requirement) => requirement.available >= requirement.required,
  );

  if (recipe.required_building_id) {
    const hasBuilding = data.buildings.some(
      (b) => b.building_id === recipe.required_building_id,
    );

    if (!hasBuilding) {
      canStart = false;
    }
  }

  return canStart;
}

export function getRecipeRequirements(recipe, data) {
  const inputs = data.recipeInputs.filter(
    (input) => input.recipe_id === recipe.id,
  );

  return inputs.map((input) => {
    const resource = data.resources.find(
      (r) => r.resource_type_id === input.resource_type_id,
    );

    return {
      name: input.name,
      required: Number(input.amount),
      available: Number(resource?.amount ?? 0),
    };
  });
}
