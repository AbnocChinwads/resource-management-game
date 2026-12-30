import express from "express";
import { withTransaction } from "../db.js";
import { columns, rows } from "../config/mapConfig.js";
import { getOccupiedMapTiles } from "../services/settlementMapService.js";
import { createSettlementTerrain } from "../public/js/settlement/terrainMap.js";
import {
  isTerrainBuildable,
  overlapsExistingBuilding,
} from "../public/js/settlement/mapPlacement.js";

const router = express.Router();
const terrainMap = createSettlementTerrain(rows, columns);

function validatePathPosition(mapColumn, mapRow) {
  if (
    !Number.isInteger(mapColumn) ||
    !Number.isInteger(mapRow) ||
    mapColumn < 0 ||
    mapRow < 0 ||
    mapColumn >= columns ||
    mapRow >= rows
  ) {
    throw new Error("Invalid Path Position");
  }
}

router.post("/", async (req, res) => {
  const playerId = req.playerId;
  const { mapColumn, mapRow } = req.body;

  try {
    await withTransaction(async (client) => {
      await client.query("SELECT id FROM players WHERE id = $1 FOR UPDATE", [
        playerId,
      ]);

      const occupiedTiles = await getOccupiedMapTiles(playerId, client);

      // Path placement validation goes here
      validatePathPosition(mapColumn, mapRow);

      if (!isTerrainBuildable(terrainMap, mapColumn, mapRow, 1, 1)) {
        throw new Error("Unsuitable Path Terrain");
      }

      if (overlapsExistingBuilding(mapColumn, mapRow, 1, 1, occupiedTiles)) {
        throw new Error("Path Position Occupied");
      }

      await client.query(
        `
        INSERT INTO player_paths (
            player_id,
            map_column,
            map_row
        )
        VALUES ($1, $2, $3)
        `,
        [playerId, mapColumn, mapRow],
      );
    });

    return res.json({ success: true });
  } catch (err) {
    if (
      err.message === "Invalid Path Position" ||
      err.message === "Unsuitable Path Terrain" ||
      err.message === "Path Position Occupied"
    ) {
      return res.json({
        success: false,
        error: err.message,
      });
    }

    return res.status(500).json({
      success: false,
      error: "Server error",
    });
  }
});

router.delete("/", async (req, res) => {
  const playerId = req.playerId;
  const { mapColumn, mapRow } = req.body;

  try {
    await withTransaction(async (client) => {
      await client.query("SELECT id FROM players WHERE id = $1 FOR UPDATE", [
        playerId,
      ]);

      validatePathPosition(mapColumn, mapRow);

      // Delete the path here
      await client.query(
        `
        DELETE FROM player_paths
        WHERE player_id = $1
          AND map_column = $2
          AND map_row = $3
        `,
        [playerId, mapColumn, mapRow]
      )
    });

    return res.json({ success: true });
  } catch (err) {
    if (err.message === "Invalid Path Position") {
      return res.json({ success: false, error: err.message });
    }

    console.error("Path removal error:", err);
    return res.status(500).json({
      success: false,
      error: "Server error",
    });
  }
});

export default router;
