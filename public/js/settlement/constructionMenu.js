import { canStartRecipe, getRecipeRequirements } from "../game/recipes.js";

let selectedConstructionRecipeId = null;
let selectedPathAction = null;
let selectedConstructionCategory = null;
let latestConstructionData = null;
let buildRecipes = [];

const productionCategories = {
  "Build Farm": "food",
  "Build Mill": "food",
  "Build Bakery": "food",
  "Build Woodcutters Hut": "forestry",
  "Build Sawmill": "forestry",
  "Build Kiln": "forestry",
  "Build Quarry": "mining",
  "Build Mine": "mining",
  "Build Smelter": "industry",
  "Build Blacksmith": "industry",
  "Build Toolmaker": "industry",
};

function getConstructionCategory(recipe) {
  if (recipe.building_type != "production") {
    return recipe.building_type;
  }

  return productionCategories[recipe.name] ?? "industry";
}

function updateCategoryVisibility() {
  const groups = document.querySelectorAll("[data-construction-group]");

  for (const group of groups) {
    const category = group.dataset.constructionGroup;
    const isSelected = category === selectedConstructionCategory;

    group.hidden = !isSelected;
  }

  const buttons = document.querySelectorAll("[data-construction-category]");

  for (const button of buttons) {
    const isSelected =
      button.dataset.constructionCategory === selectedConstructionCategory;

    button.classList.toggle("active", isSelected);
    button.setAttribute("aria-expanded", String(isSelected));
  }
}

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

function showConstructionRequirements(recipe, data) {
  const panel = document.querySelector("#construction-requirements");
  const requirements = getRecipeRequirements(recipe, data);

  panel.innerHTML = `
    <h6>${recipe.name}</h6>

    ${requirements
      .map((requirement) => {
        const affordable = requirement.available >= requirement.required;

        return `
        <div class="${affordable ? "text-success" : "text-danger"}">
          ${requirement.name}:
          ${requirement.available} / ${requirement.required}
        </div>
      `;
      })
      .join("")}
  `;

  panel.hidden = false;
}

export function initialiseConstructionCategories() {
  const buttons = document.querySelectorAll("[data-construction-category]");

  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      const category = button.dataset.constructionCategory;

      if (selectedConstructionCategory === category) {
        selectedConstructionCategory = null;
      } else {
        selectedConstructionCategory = category;
      }

      selectedConstructionRecipeId = null;
      selectedPathAction = null;

      updateSelectionStyles();
      updateCategoryVisibility();
    });
  });

  updateCategoryVisibility();
}

export function updateConstructionMenu(data) {
  const menu = document.querySelector("#construction-menu");
  latestConstructionData = data;

  buildRecipes = data.recipes.filter(
    (recipe) => recipe.recipe_type === "build",
  );

  for (const recipe of buildRecipes) {
    const category = getConstructionCategory(recipe);

    const group = menu.querySelector(`[data-construction-group="${category}"]`);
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
      group.appendChild(button);
      button.addEventListener("mouseenter", () => {
        showConstructionRequirements(recipe, latestConstructionData);
      });

      button.addEventListener("mouseleave", () => {
        document.querySelector("#construction-requirements").hidden = true;
      });
      button.addEventListener("click", () => {
        const clickedConstructionRecipeId = Number(
          button.dataset.constructionRecipeId,
        );
        if (selectedConstructionRecipeId === clickedConstructionRecipeId) {
          selectedConstructionRecipeId = null;
        } else {
          selectedConstructionRecipeId = clickedConstructionRecipeId;
        }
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
