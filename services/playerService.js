import db, { withTransaction } from "../db.js";
import {
  STARTING_POPULATION,
  STARTING_RESOURCES,
} from "../config/startingSettlement.js";
import { establishInitialPopulation } from "./populationService.js";
import { canAddPlayerResource } from "./storageService.js";
import { addPlayerResource } from "./resourceService.js";

export async function getAllPlayers() {
  const result = await db.query(`
        SELECT id, name
        FROM players
        ORDER BY name
    `);

  return result.rows;
}

export async function getActivePlayers() {
  const result = await db.query(
    `
    SELECT id
    FROM players
    WHERE settlement_started_at IS NOT NULL
    `,
  );

  return result.rows;
}

export async function initialiseSettlement(playerId) {
  return withTransaction(async (client) => {
    const playerRes = await client.query(
      `
      SELECT settlement_started_at
      FROM players
      WHERE id = $1
      FOR UPDATE
      `,
      [playerId],
    );

    const player = playerRes.rows[0];

    if (!player) {
      throw new Error("Player Not Found");
    }

    if (player.settlement_started_at !== null) {
      return false;
    }

    // Initialise settlement here
    const resourceRes = await client.query(
      `
      SELECT id, name
      FROM resource_types
      WHERE name = ANY($1::text[])
      `,
      [Object.keys(STARTING_RESOURCES)],
    );

    for (const [resourceName, amount] of Object.entries(STARTING_RESOURCES)) {
      const resource = resourceRes.rows.find((r) => r.name === resourceName);

      if (!resource) {
        throw new Error(`Starting resource not found: ${resourceName}`);
      }
      const canStore = await canAddPlayerResource(
        playerId,
        resource.id,
        amount,
        client,
      );

      if (!canStore) {
        throw new Error(`Insufficient ${resourceName} storage`);
      }
      await addPlayerResource(playerId, resource.id, amount, client);
    }

    await establishInitialPopulation(playerId, STARTING_POPULATION, client);
    await client.query(
      `
      UPDATE players
      SET
        settlement_started_at = NOW(),
        last_food_tick = NOW()
      WHERE id = $1
      `,
      [playerId],
    );

    return true;
  });
}
