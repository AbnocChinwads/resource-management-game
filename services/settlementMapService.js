import db from "../db.js";
import { buildingWidth, buildingHeight } from "../config/mapConfig.js";

export async function getOccupiedMapTiles(playerId, queryRunner = db) {
  const occupiedRes = await queryRunner.query(
    `
    SELECT
        map_column,
        map_row,
        $2::integer AS width,
        $3::integer AS height
    FROM player_buildings
    WHERE player_id = $1
        AND map_column IS NOT NULL
        AND map_row IS NOT NULL

    UNION ALL

    SELECT
        map_column,
        map_row,
        $2::integer,
        $3::integer
    FROM player_tasks
    WHERE player_id = $1
        AND completed = FALSE
        AND map_column IS NOT NULL
        AND map_row IS NOT NULL

    UNION ALL

    SELECT
        map_column,
        map_row,
        1,
        1
    FROM player_paths
    WHERE player_id = $1
    `,
    [playerId, buildingWidth, buildingHeight],
  );

  const occupiedBuildings = occupiedRes.rows.map((building) => ({
    column: building.map_column,
    row: building.map_row,
    width: building.width,
    height: building.height,
  }));

  return occupiedBuildings;
}

export async function getPlayerPaths(playerId, queryRunner = db) {
  const result = await queryRunner.query(
    `
    SELECT map_column, map_row
    FROM player_paths
    WHERE player_id = $1
    `,
    [playerId],
  );

  return result.rows;
}
