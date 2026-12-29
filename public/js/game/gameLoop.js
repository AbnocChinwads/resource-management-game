import { fetchGameData } from "/js/api/gameData.js";
import { checkDiscovery } from "./discovery.js";
import { checkAnnouncements } from "./announcements.js";
import { initialiseTownMap, updateTownMap } from "../settlement/townMap.js";
import { startProgressUpdates } from "./progressBars.js";

async function updateStats() {
  try {
    const data = await fetchGameData();

    const discoveryChanged = checkDiscovery(data);

    const updatedData = discoveryChanged ? await fetchGameData() : data;

    updateTownMap(updatedData);
  } catch (err) {
    console.error("Stats update error:", err);
  }
}

async function initialiseGame() {
  startProgressUpdates();

  await checkAnnouncements();

  initialiseTownMap(updateStats);

  await updateStats();

  setInterval(updateStats, 3000);
}

initialiseGame();
