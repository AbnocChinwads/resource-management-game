import db, { withTransaction } from "../db.js";
import { addPlayerResource } from "./resourceService.js";
import {
  canAddPlayerResource,
  getStorageForResource,
  ensurePlayerStorage,
} from "./storageService.js";
import { establishInitialPopulation } from "./populationService.js";

export async function completeTask(playerId, taskId) {
  return withTransaction(async (client) => {
    await client.query("SELECT id FROM players WHERE id = $1 FOR UPDATE", [
      playerId,
    ]);

    const taskRes = await client.query(
      `
      SELECT
        pt.id,
        pt.recipe_id,
        pt.map_column,
        pt.map_row,
        r.output_resource_id,
        r.output_amount,
        r.output_building_id
      FROM player_tasks pt
      JOIN recipes r
        ON pt.recipe_id = r.id
      WHERE pt.id = $1
        AND pt.player_id = $2
        AND pt.completed = FALSE
        AND NOW() >= pt.started_at + pt.duration_seconds * INTERVAL '1 second'
      `,
      [taskId, playerId],
    );

    if (taskRes.rows.length === 0) {
      throw new Error(`Could Not Complete Task ${taskId}`);
    }

    const {
      output_resource_id,
      output_amount,
      output_building_id,
      map_column,
      map_row,
    } = taskRes.rows[0];

    await client.query(
      `
      UPDATE player_tasks
      SET completed = TRUE
      WHERE id = $1
      `,
      [taskId],
    );

    if (output_resource_id) {
      const canStore = await canAddPlayerResource(
        playerId,
        output_resource_id,
        output_amount,
        client,
      );

      if (!canStore) {
        const storage = await getStorageForResource(
          playerId,
          output_resource_id,
          client,
        );

        throw new Error(
          `Not Enough Storage: ${storage.storageCategory} storage is full (${storage.used.toFixed(1)}/${storage.capacity})`,
        );
      }

      await addPlayerResource(
        playerId,
        output_resource_id,
        output_amount,
        client,
      );
    }

    if (output_building_id) {
      const insertRes = await client.query(
        `
        INSERT INTO player_buildings (
          player_id,
          building_id,
          health,
          map_column,
          map_row
        )
        SELECT
          $1,
          id,
          max_health,
          $3,
          $4
        FROM buildings
        WHERE id = $2
        RETURNING id
        `,
        [playerId, output_building_id, map_column, map_row],
      );

      const newBuildingId = insertRes.rows[0].id;

      const buildingRes = await client.query(
        `
        SELECT
          type,
          population_gain,
          production_recipe_id,
          storage_category,
          storage_capacity
        FROM buildings
        WHERE id = $1`,
        [output_building_id],
      );
      const {
        type,
        population_gain,
        production_recipe_id,
        storage_category,
        storage_capacity,
      } = buildingRes.rows[0];
      if (storage_capacity > 0 && storage_category) {
        await ensurePlayerStorage(playerId, storage_category, client);
        await client.query(
          `
          UPDATE player_storage
          SET capacity = capacity + $1
          WHERE player_id = $2
            AND storage_category = $3`,
          [storage_capacity, playerId, storage_category],
        );
      }

      if (type === "production" && production_recipe_id) {
        const recipeRes = await client.query(
          `
          SELECT output_resource_id
          FROM recipes
          WHERE id = $1
          `,
          [production_recipe_id],
        );

        const outputResourceId = recipeRes.rows[0]?.output_resource_id;

        if (outputResourceId) {
          await addPlayerResource(playerId, outputResourceId, 0, client);
          await getStorageForResource(playerId, outputResourceId, client);
        }
      }

      if (type === "housing") {
        await establishInitialPopulation(playerId, population_gain, client);
      }

      if (type === "production") {
        const workerRes = await client.query(
          `
          SELECT
            workers,
            (
              SELECT COALESCE(SUM(workers_assigned), 0)
              FROM player_buildings
              WHERE player_id = $1
            ) AS assigned_workers
          FROM players
          WHERE id = $1
          `,
          [playerId],
        );

        const { workers, assigned_workers } = workerRes.rows[0];

        const availableWorkers = workers - Number(assigned_workers);

        if (availableWorkers > 0) {
          await client.query(
            `
            UPDATE player_buildings
            SET workers_assigned = 1
            WHERE id = $1
            `,
            [newBuildingId],
          );
        }
      }
    }

    return true;
  });
}

export async function completeFinishedTasks(playerId) {
  const completedTasksRes = await db.query(
    `
    SELECT pt.id
    FROM player_tasks pt
    JOIN recipes r ON pt.recipe_id = r.id
    WHERE pt.player_id = $1
    AND pt.completed = FALSE
    AND r.recipe_type = 'build'
    AND pt.map_column IS NOT NULL
    AND pt.map_row IS NOT NULL
    AND NOW() >= started_at + duration_seconds * INTERVAL '1 second'
    `,
    [playerId],
  );

  for (const task of completedTasksRes.rows) {
    await completeTask(playerId, task.id);
  }
}
