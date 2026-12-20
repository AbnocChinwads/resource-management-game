import { canStartRecipe } from "../game/recipes.js";

let selectedConstructionRecipeId = null;

export function updateConstructionMenu(data) {
  const menu = document.querySelector("#construction-menu");

  const buildRecipes = data.recipes.filter(
    (recipe) => recipe.recipe_type === "build",
  );

  for (const recipe of buildRecipes) {
    const canStart = canStartRecipe(recipe, data);
    let button = menu.querySelector(
      `[data-construction-recipe-id="${recipe.id}"]`,
    );

    if (!button) {
      button = document.createElement("button");
      button.dataset.constructionRecipeId = recipe.id;
      button.classList.add("btn", "btn-outline-light", "m-1");
      button.textContent = recipe.name;
      menu.appendChild(button);
      button.addEventListener("click", () => {
        const clickedConstructionRecipeId = Number(
          button.dataset.constructionRecipeId,
        );
        if (selectedConstructionRecipeId === clickedConstructionRecipeId) {
          selectedConstructionRecipeId = null;
        } else {
          selectedConstructionRecipeId = clickedConstructionRecipeId;
        }
        console.log(selectedConstructionRecipeId);
        const constructionButtons = menu.querySelectorAll(
          "[data-construction-recipe-id]",
        );

        constructionButtons.forEach((button) => {
          const isSelected =
            Number(button.dataset.constructionRecipeId) ===
            selectedConstructionRecipeId;
          button.classList.toggle("active", isSelected);
        });
      });
    }

    if (recipe.hide_until_available && !canStart) {
      button.style.display = "none";
    } else {
      button.style.display = "";
    }

    button.disabled = !canStart;
  }
}

export function getSelectedConstructionRecipeId() {
  return selectedConstructionRecipeId;
}
