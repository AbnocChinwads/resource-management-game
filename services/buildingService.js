import db from "../db.js";
import {
  calculateProductionRate,
  calculateConsumptionRate,
  getProductionStatus,
} from "./productionService.js";
import { getPlayerToolStates } from "./toolEfficiencyService.js";

export function degradeBuilding(building) {
  return Math.max(0, building.health - building.degradation);
}

export function getEffectiveWorkerCapacity(building) {
  if (building.health <= 0) {
    return 0;
  }

  return Math.ceil(
    building.max_workers * (building.health / building.max_health),
  );
}

export async function getPlayerBuildings(
  playerId,
  resources,
  storage,
  recipeInputs,
) {
  const result = await db.query(
    `
    SELECT 
    pb.*, 
    b.name, 
    b.type, 
    b.max_workers, 
    b.max_health, 
    b.population_gain,
    b.storage_category,
    b.storage_capacity,
    b.map_width,
    b.map_height,
    r.id AS recipe_id,
    r.output_resource_id,
    r.output_amount,
    r.craft_time_seconds,
    rt.name AS output_resource_name,
    ROW_NUMBER() OVER (
    PARTITION BY pb.building_id
    ORDER BY pb.id ASC
    ) AS building_number
    FROM player_buildings pb
    JOIN buildings b ON pb.building_id = b.id
    LEFT JOIN recipes r
    ON r.id = b.production_recipe_id
    LEFT JOIN resource_types rt
    ON rt.id = r.output_resource_id
    WHERE pb.player_id = $1
    ORDER BY
    b.type ASC,
    b.name ASC,
    pb.id ASC`,
    [playerId],
  );

  const buildings = result.rows;
  const toolStates = await getPlayerToolStates(playerId);
  const recipeInputsMap = new Map();

  for (const input of recipeInputs) {
    if (!recipeInputsMap.has(input.recipe_id)) {
      recipeInputsMap.set(input.recipe_id, []);
    }

    recipeInputsMap.get(input.recipe_id).push(input);
  }

  for (const building of buildings) {
    const toolState = toolStates.get(Number(building.id));

    building.effectiveWorkerCapacity = getEffectiveWorkerCapacity(building);
    
    building.toolEfficiencyMultiplier = toolState?.multiplier ?? 1;
    
    building.toolRemainingSeconds = toolState?.remainingSeconds ?? 0;

    building.toolDurationSeconds = toolState?.durationSeconds ?? 0;

    if (!building.recipe_id) {
      building.productionRate = 0;
      building.consumptionRates = [];
      continue;
    }

    building.productionRate = calculateProductionRate(building);

    const inputs = recipeInputsMap.get(building.recipe_id) || [];

    building.consumptionRates = inputs.map((input) => ({
      resource_type_id: input.resource_type_id,
      name: input.name,
      amount: calculateConsumptionRate(
        input,
        building.workers_assigned,
        building.craft_time_seconds,
        building.toolEfficiencyMultiplier,
      ),
    }));

    building.productionStatus = getProductionStatus(
      building,
      inputs,
      resources,
      storage,
    );
  }

  return buildings;
}
