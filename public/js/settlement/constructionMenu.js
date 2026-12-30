import { canStartRecipe } from "../game/recipes.js";

let selectedConstructionRecipeId = null;
let selectedPathAction = null;
let buildRecipes = [];

function updateSelectionStyles() {
  const menu = document.querySelector("#construction-menu");

  menu.querySelectorAll("[data-construction-recipe-id]").forEach((button) => {
    button.classList.toggle(
      "active",
      Number(button.dataset.constructionRecipeId) ===
        selectedConstructionRecipeId,
    );
  });

  menu.querySelectorAll("[data-path-action]").forEach((button) => {
    button.classList.toggle(
      "active",
      button.dataset.pathAction === selectedPathAction,
    );
  });
}

export function updateConstructionMenu(data) {
  const menu = document.querySelector("#construction-menu");

  buildRecipes = data.recipes.filter(
    (recipe) => recipe.recipe_type === "build",
  );

  for (const recipe of buildRecipes) {
    const canStart = canStartRecipe(recipe, data);

    if (!canStart && selectedConstructionRecipeId === recipe.id) {
      selectedConstructionRecipeId = null;
    }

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
        selectedPathAction = null;
        updateSelectionStyles();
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

export function getSelectedConstructionRecipe() {
  return (
    buildRecipes.find((recipe) => recipe.id === selectedConstructionRecipeId) ??
    null
  );
}

export function initialisePathControls() {
  const buttons = document.querySelectorAll("[data-path-action]");

  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      const action = button.dataset.pathAction;

      if (selectedPathAction === action) {
        selectedPathAction = null;
      } else {
        selectedPathAction = action;
      }

      selectedConstructionRecipeId = null;

      updateSelectionStyles();
    });
  });
}

export function getSelectedPathAction() {
  return selectedPathAction;
}
