import { createSettlementTerrain } from "./terrainMap.js";
import { columns, rows } from "/config/mapConfig.js";
import {
  overlapsExistingBuilding,
  isTerrainBuildable,
  countNearbyTerrain,
} from "./mapPlacement.js";
import {
  drawTileMap,
  drawBuilding,
  drawSelectedBuilding,
} from "./townRenderer.js";
import { updateBuildingInfo } from "./buildingInfo.js";
import {
  setupToolPolicyControl,
  updateToolTimer,
  startToolTimer,
} from "../game/buildingProduction.js";
import { setupMaintenanceControl } from "../game/buildingMaintenance.js";
import {
  initialiseWorkerButtons,
  requestStartTask,
  requestPathChange,
} from "../game/actions.js";
import { updatePlayerDisplay } from "../game/playerDisplay.js";
import {
  updateConstructionMenu,
  getSelectedConstructionRecipe,
  initialisePathControls,
  getSelectedPathAction,
  initialiseConstructionCategories,
} from "./constructionMenu.js";

const canvas = document.querySelector("#town-map");
const ctx = canvas.getContext("2d");

let selectedBuildingId = null;
let maintenanceAvailable = false;
let hoveredTile = null;

const tileSize = 32;
const tileTypes = {
  0: {
    name: "Grass",
    colour: "#348C31",
  },
  1: {
    name: "Dirt",
    colour: "#BA6742",
  },
  2: {
    name: "Forest",
    colour: "#205C36",
  },
  3: {
    name: "Rock",
    colour: "#858B90",
  },
};
const buildingColours = {
  housing: "#D6B87A",
  production: "#7BB3D1",
  storage: "#B797CD",
  maintenance: "#A5CAB1",
};

const drawableBuildings = [];
let drawableConstructionSites = [];
let drawablePaths = [];

function getConstructionPlacementError(left, top, recipe) {
  const width = recipe.map_width;
  const height = recipe.map_height;

  if (left + width > columns || top + height > rows || left < 0 || top < 0) {
    return "Cannot build here: exceeds map area";
  }

  if (!isTerrainBuildable(terrainMap, left, top, width, height)) {
    return "Cannot build here: unsuitable terrain";
  }

  if (recipe.required_terrain !== null) {
    const nearbyTerrain = countNearbyTerrain(
      terrainMap,
      left,
      top,
      width,
      height,
      recipe.required_terrain,
      recipe.terrain_range,
    );

    if (nearbyTerrain === 0) {
      return "Cannot build here: not close enough to suitable terrain";
    }
  }

  const overlaps = overlapsExistingBuilding(left, top, width, height, [
    ...drawableBuildings,
    ...drawableConstructionSites,
    ...drawablePaths,
  ]);

  if (overlaps) {
    return "Cannot build here: another building occupies these tiles";
  }

  return null;
}

function getPathPlacementError(left, top, action) {
  if (left < 0 || top < 0 || left >= columns || top >= rows) {
    return "Invalid path position";
  }

  if (action === "place") {
    if (!isTerrainBuildable(terrainMap, left, top, 1, 1)) {
      return "Cannot place path: unsuitable terrain";
    }

    if (
      overlapsExistingBuilding(left, top, 1, 1, [
        ...drawableBuildings,
        ...drawableConstructionSites,
        ...drawablePaths,
      ])
    ) {
      return "Cannot place path: tile occupied";
    }
  }

  if (action === "remove") {
    const pathExists = drawablePaths.some(
      (path) => path.column === left && path.row === top,
    );

    if (!pathExists) {
      return "Cannot remove path: no path here";
    }
  }
  return null;
}

function getMouseTile(event) {
  const rect = canvas.getBoundingClientRect();

  const x = (event.clientX - rect.left) * (canvas.width / rect.width);
  const y = (event.clientY - rect.top) * (canvas.height / rect.height);

  return {
    left: Math.floor(x / tileSize),
    top: Math.floor(y / tileSize),
  };
}

function drawConstructionPreview() {
  const recipe = getSelectedConstructionRecipe();

  if (!recipe || !hoveredTile) {
    return;
  }

  const { left, top } = hoveredTile;

  const placementError = getConstructionPlacementError(left, top, recipe);

  const preview = {
    column: left,
    row: top,
    width: recipe.map_width,
    height: recipe.map_height,
    colour: placementError === null ? "lightgreen" : "red",
  };

  ctx.save();
  ctx.globalAlpha = 0.5;

  drawBuilding(ctx, preview, tileSize);

  ctx.restore();
}

function drawPathPreview() {
  const action = getSelectedPathAction();

  if (!action || !hoveredTile) {
    return;
  }

  const { left, top } = hoveredTile;

  const placementError = getPathPlacementError(left, top, action);
  const validColour = action === "remove" ? "orange" : "lightgreen";

  const preview = {
    column: left,
    row: top,
    width: 1,
    height: 1,
    colour: placementError === null ? validColour : "red",
  };

  ctx.save();
  ctx.globalAlpha = 0.5;

  drawBuilding(ctx, preview, tileSize);

  ctx.restore();
}

export function initialiseTownMap(refreshStats) {
  initialisePathControls();
  initialiseConstructionCategories();

  canvas.addEventListener("mousemove", (event) => {
    const tile = getMouseTile(event);

    if (hoveredTile?.left === tile.left && hoveredTile?.top === tile.top) {
      return;
    }

    hoveredTile = tile;
    drawMap();
  });

  canvas.addEventListener("mouseleave", () => {
    hoveredTile = null;
    drawMap();
  });

  canvas.addEventListener("click", async (event) => {
    const { left, top } = getMouseTile(event);

    const selectedRecipe = getSelectedConstructionRecipe();
    const selectedRecipeId = selectedRecipe?.id;

    const selectedPathAction = getSelectedPathAction();

    //Path placement
    if (selectedPathAction !== null) {
      const placementError = getPathPlacementError(
        left,
        top,
        selectedPathAction,
      );

      if (placementError !== null) {
        console.log(placementError);
        return;
      }

      try {
        const data = await requestPathChange(selectedPathAction, left, top);

        if (data.success) {
          await refreshStats();
        } else {
          console.error(data.error);
        }
      } catch (err) {
        console.error("Path request failed:", err);
      }
      return;
    }

    // Construction placement
    if (selectedRecipeId != null) {
      const placementError = getConstructionPlacementError(
        left,
        top,
        selectedRecipe,
      );

      if (placementError !== null) {
        console.log(placementError);
        return;
      }

      try {
        const data = await requestStartTask(selectedRecipeId, left, top);

        if (data.success) {
          console.log("Construction Started");
          await refreshStats();
        } else {
          console.error(data.error);
        }
      } catch (err) {
        console.error("Construction request failed:", err);
      }
      return;
    }

    selectedBuildingId = null;
    let selectedBuilding = null;

    drawableBuildings.forEach((building) => {
      if (top >= building.row && top < building.row + building.height) {
        if (
          left >= building.column &&
          left < building.column + building.width
        ) {
          selectedBuildingId = building.id;
          selectedBuilding = building;
        }
      }
    });
    updateBuildingInfo(selectedBuilding, maintenanceAvailable);
    drawMap();
  });
}

initialiseWorkerButtons(
  () => selectedBuildingId,
  (buildingId, data) => {
    const building = drawableBuildings.find(
      (building) => building.id === buildingId,
    );

    if (!building) {
      return;
    }

    building.workers_assigned = data.workers_assigned;

    if (building.id === selectedBuildingId) {
      updateBuildingInfo(building, maintenanceAvailable);
    }
  },
);

setupToolPolicyControl(
  document.querySelector("#building-tool-policy"),
  () => selectedBuildingId,
  (buildingId, toolPolicy) => {
    const building = drawableBuildings.find(
      (drawable) => drawable.id === buildingId,
    );

    if (!building) return;

    building.tool_policy = toolPolicy;

    if (selectedBuildingId === buildingId) {
      updateBuildingInfo(building, maintenanceAvailable);
    }
  },
);

setupMaintenanceControl(
  document.querySelector("#building-maintenance-checkbox"),
  () => selectedBuildingId,
  (buildingId, autoRepair) => {
    const building = drawableBuildings.find(
      (drawable) => drawable.id === buildingId,
    );

    if (!building) return;

    building.auto_repair = autoRepair;

    if (selectedBuildingId === buildingId) {
      updateBuildingInfo(building, maintenanceAvailable);
    }
  },
);

startToolTimer(() => selectedBuildingId);

canvas.width = columns * tileSize;
canvas.height = rows * tileSize;

const terrainMap = createSettlementTerrain(rows, columns);

export async function updateTownMap(data) {
  updatePlayerDisplay(data);
  updateConstructionMenu(data);

  const buildings = data.buildings;

  maintenanceAvailable = buildings.some(
    (building) =>
      building.type === "maintenance" && Number(building.health) > 0,
  );

  drawablePaths = data.paths.map((path) => ({
    column: path.map_column,
    row: path.map_row,
    width: 1,
    height: 1,
    colour: tileTypes[1].colour,
  }));

  drawableConstructionSites = data.tasks
    .filter((task) => task.recipe_type === "build")
    .map((task) => ({
      ...task,
      width: task.map_width,
      height: task.map_height,
      row: task.map_row,
      column: task.map_column,
      colour: "orange",
    }));

  buildings.forEach((building) => {
    updateToolTimer(building);
    const existingBuilding = drawableBuildings.find((drawable) => {
      return drawable.id === building.id;
    });

    if (existingBuilding) {
      Object.assign(existingBuilding, building);

      return;
    }

    const drawableBuilding = {
      ...building,
      width: building.map_width,
      height: building.map_height,
      row: building.map_row,
      column: building.map_column,
      colour: buildingColours[building.type] ?? "#D0D0D0",
    };
    drawableBuildings.push(drawableBuilding);
  });
  const selectedBuilding = drawableBuildings.find(
    (drawable) => drawable.id === selectedBuildingId,
  );
  updateBuildingInfo(selectedBuilding, maintenanceAvailable);
  drawMap();
}

function drawMap() {
  drawTileMap(ctx, canvas, terrainMap, tileSize, tileTypes);
  drawablePaths.forEach((path) => {
    drawBuilding(ctx, path, tileSize);
  });
  drawableBuildings.forEach((building) => {
    drawBuilding(ctx, building, tileSize);
  });
  drawableBuildings.forEach((building) => {
    if (selectedBuildingId === building.id) {
      drawSelectedBuilding(ctx, building, tileSize);
    }
  });
  drawableConstructionSites.forEach((site) => {
    drawBuilding(ctx, site, tileSize);
  });
  drawConstructionPreview();
  drawPathPreview();
}

drawMap();
