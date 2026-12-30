import express from "express";
import { withTransaction } from "../db.js";
import {
  columns,
  rows,
  buildingWidth,
  buildingHeight,
} from "../config/mapConfig.js";
import {
  overlapsExistingBuilding,
  isTerrainBuildable,
  countNearbyTerrain,
} from "../public/js/settlement/mapPlacement.js";
import { createSettlementTerrain } from "../public/js/settlement/terrainMap.js";

const router = express.Router();
const terrainMap = createSettlementTerrain(rows, columns);

// Start a task
router.post("/", async (req, res) => {
  const playerId = req.playerId;
  const { recipeId, mapColumn, mapRow } = req.body;

  try {
    await withTransaction(async (client) => {
      await client.query("SELECT id FROM players WHERE id = $1 FOR UPDATE", [
        playerId,
      ]);

      const recipeRes = await client.query(
        `
        SELECT
          r.*,
          b.required_terrain,
          b.terrain_range
        FROM recipes r
        LEFT JOIN buildings b ON r.output_building_id = b.id
        WHERE r.id = $1
        `,
        [recipeId],
      );
      const recipe = recipeRes.rows[0];

      if (!recipe) {
        throw new Error("Recipe Not Found");
      }

      if (recipe.recipe_type !== "build") {
        throw new Error("Only construction tasks can be started");
      }

      if (
        !Number.isInteger(mapColumn) ||
        !Number.isInteger(mapRow) ||
        mapColumn + buildingWidth > columns ||
        mapRow + buildingHeight > rows ||
        mapColumn < 0 ||
        mapRow < 0
      ) {
        throw new Error("Invalid Construction Position");
      }

      if (
        !isTerrainBuildable(
          terrainMap,
          mapColumn,
          mapRow,
          buildingWidth,
          buildingHeight,
        )
      ) {
        throw new Error("Unsuitable Construction Terrain");
      }

      if (recipe.required_terrain !== null) {
        const nearbyTerrain = countNearbyTerrain(
          terrainMap,
          mapColumn,
          mapRow,
          buildingWidth,
          buildingHeight,
          recipe.required_terrain,
          recipe.terrain_range,
        );

        if (nearbyTerrain === 0) {
          throw new Error("Required Terrain Not Nearby");
        }
      }

      const occupiedRes = await client.query(
        `
        SELECT map_column, map_row
        FROM player_buildings
        WHERE player_id = $1
          AND map_column IS NOT NULL
          AND map_row IS NOT NULL

        UNION ALL

        SELECT map_column, map_row
        FROM player_tasks
        WHERE player_id = $1
          AND completed = FALSE
          AND map_column IS NOT NULL
          AND map_row IS NOT NULL
        `,
        [playerId],
      );

      const occupiedBuildings = occupiedRes.rows.map((building) => ({
        column: building.map_column,
        row: building.map_row,
        width: buildingWidth,
        height: buildingHeight,
      }));

      if (
        overlapsExistingBuilding(
          mapColumn,
          mapRow,
          buildingWidth,
          buildingHeight,
          occupiedBuildings,
        )
      ) {
        throw new Error("Construction Position Occupied");
      }

      // Check inputs
      const resourceRes = await client.query(
        "SELECT resource_type_id, amount FROM recipe_inputs WHERE recipe_id = $1",
        [recipeId],
      );

      for (const resource of resourceRes.rows) {
        const playerRes = await client.query(
          "SELECT amount FROM player_resources WHERE player_id = $1 AND resource_type_id = $2 FOR UPDATE",
          [playerId, resource.resource_type_id],
        );
        const playerAmount = playerRes.rows[0]?.amount || 0;
        if (playerAmount < resource.amount) {
          throw new Error("Not Enough Resources");
        }
      }

      // Deduct resources
      for (const resource of resourceRes.rows) {
        await client.query(
          "UPDATE player_resources SET amount = amount - $1 WHERE player_id = $2 AND resource_type_id = $3",
          [resource.amount, playerId, resource.resource_type_id],
        );
      }

      const durationSeconds = recipe.craft_time_seconds;

      await client.query(
        `INSERT INTO player_tasks (
        player_id,
        recipe_id,
        started_at,
        completed,
        duration_seconds,
        map_column,
        map_row)
        VALUES ($1, $2, NOW(), FALSE, $3, $4, $5)`,
        [playerId, recipeId, durationSeconds, mapColumn, mapRow],
      );
    });

    return res.json({ success: true });
  } catch (err) {
    if (
      err.message === "Not Enough Resources" ||
      err.message === "Recipe Not Found" ||
      err.message === "Invalid Construction Position" ||
      err.message === "Construction Position Occupied" ||
      err.messaage === "Only construction tasks can be started" ||
      err.message === "Unsuitable Construction Terrain" ||
      err.message === "Required Terrain Not Nearby"
    ) {
      return res.json({
        success: false,
        error: err.message,
      });
    }

    console.error("Start task error:", err);

    return res.status(500).json({
      success: false,
      error: "Server error",
    });
  }
});

export default router;
