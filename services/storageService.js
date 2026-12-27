import db from "../db.js";

export async function ensurePlayerStorage(
  playerId,
  storageCategory,
  queryRunner = db,
) {
  await queryRunner.query(
    `
    INSERT INTO player_storage (
      player_id,
      storage_category,
      capacity
    )
    SELECT
      $1,
      sd.storage_category,
      sd.default_capacity
    FROM storage_defaults sd
    WHERE sd.storage_category = $2
    ON CONFLICT (player_id, storage_category)
    DO NOTHING
    `,
    [playerId, storageCategory],
  );
}

export async function getStorageForResource(
  playerId,
  resourceTypeId,
  queryRunner = db,
) {
  const resourceResult = await queryRunner.query(
    `
    SELECT
      storage_category
    FROM resource_types
    WHERE id = $1
    `,
    [resourceTypeId],
  );

  if (resourceResult.rows.length === 0) {
    throw new Error(`Resource type ${resourceTypeId} not found`);
  }

  const { storage_category } = resourceResult.rows[0];

  await ensurePlayerStorage(playerId, storage_category, queryRunner);

  const storageResult = await queryRunner.query(
    `
    SELECT
      capacity,
      COALESCE(
        (
          SELECT SUM(pr.amount)
          FROM player_resources pr
          JOIN resource_types rt
            ON rt.id = pr.resource_type_id
          WHERE pr.player_id = $1
            AND rt.storage_category = $2
        ),
        0
      ) AS used
    FROM player_storage
    WHERE player_id = $1
      AND storage_category = $2
    FOR UPDATE
    `,
    [playerId, storage_category],
  );

  if (storageResult.rows.length === 0) {
    throw new Error(
      `No storage default found for category ${storage_category}`,
    );
  }

  const capacity = Number(storageResult.rows[0].capacity);
  const used = Number(storageResult.rows[0].used);

  return {
    storageCategory: storage_category,
    capacity,
    used,
    available: capacity - used,
  };
}

export async function getPlayerStorage(playerId, queryRunner = db) {
  const result = await queryRunner.query(
    `
    SELECT
      ps.storage_category,
      ps.capacity,
      COALESCE(SUM(pr.amount), 0) AS used,
      COALESCE(
        (
          SELECT json_agg(
            json_build_object(
              'name', building_data.name,
              'building_number', building_data.building_number,
              'storage_capacity', building_data.storage_capacity
            )
            ORDER BY building_data.name, building_data.building_number
          )
          FROM (
            SELECT
              b.name,
              b.storage_capacity,
              ROW_NUMBER() OVER (
                PARTITION BY pb.building_id
                ORDER BY pb.id ASC
              ) AS building_number
            FROM player_buildings pb
            JOIN buildings b
              ON pb.building_id = b.id
            WHERE pb.player_id = ps.player_id
              AND b.storage_category = ps.storage_category
              AND b.storage_capacity > 0
          ) AS building_data
        ),
        '[]'::json
      ) AS buildings
    FROM player_storage ps
    LEFT JOIN resource_types rt
      ON rt.storage_category = ps.storage_category
    LEFT JOIN player_resources pr
      ON pr.resource_type_id = rt.id
      AND pr.player_id = ps.player_id
    WHERE ps.player_id = $1
    GROUP BY
      ps.player_id,
      ps.storage_category,
      ps.capacity;
    `,
    [playerId],
  );

  return result.rows;
}

export async function canAddPlayerResource(
  playerId,
  resourceTypeId,
  amount,
  queryRunner = db,
) {
  const storage = await getStorageForResource(
    playerId,
    resourceTypeId,
    queryRunner,
  );

  return Number(amount) <= storage.available;
}
