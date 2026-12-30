import db from "../db.js";
import { buildingWidth, buildingHeight } from "../config/mapConfig.js";

export async function getOccupiedMapTiles(playerId, queryRunner = db) {
  const occupiedRes = await queryRunner.query(
    `
    SELECT
      pb.map_column,
      pb.map_row,
      b.map_width AS width,
      b.map_height AS height
    FROM player_buildings pb
    JOIN buildings b
      ON pb.building_id = b.id
    WHERE pb.player_id = $1
      AND pb.map_column IS NOT NULL
      AND pb.map_row IS NOT NULL

    UNION ALL

    SELECT
      pt.map_column,
      pt.map_row,
      b.map_width AS width,
      b.map_height AS height
    FROM player_tasks pt
    JOIN recipes r
      ON pt.recipe_id = r.id
    JOIN buildings b
      ON r.output_building_id = b.id
    WHERE pt.player_id = $1
      AND pt.completed = FALSE
      AND pt.map_column IS NOT NULL
      AND pt.map_row IS NOT NULL

    UNION ALL

    SELECT
        map_column,
        map_row,
        1,
        1
    FROM player_paths
    WHERE player_id = $1
    `,
    [playerId],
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
