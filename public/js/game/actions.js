export async function requestStartTask(recipeId, mapColumn, mapRow) {
  const res = await fetch("/start-task", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    body: JSON.stringify({
      recipeId,
      mapColumn,
      mapRow,
    }),
  });

  if (!res.ok) {
    throw new Error(`Task request failed: ${res.status}`);
  }

  return res.json();
}

export async function requestWorkerChange(buildingId, delta) {
  const res = await fetch("/update-workers", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    credentials: "include",
    body: JSON.stringify({
      buildingId,
      delta,
    }),
  });

  const data = res.json();
  return data;
}

export function initialiseWorkerButtons(
  getSelectedBuildingId,
  onWorkerChanged,
) {
  document.querySelectorAll("[data-worker-delta]").forEach((button) => {
    button.addEventListener("click", async () => {
      const buildingId = getSelectedBuildingId();
      const delta = Number(button.dataset.workerDelta);

      if (buildingId == null) {
        return;
      }

      try {
        const data = await requestWorkerChange(buildingId, delta);

        if (data.success) {
          onWorkerChanged(buildingId, data);
        } else {
          alert(data.error || "Cannot change workers");
        }
      } catch (err) {
        console.error("Worker assignment error:", err);
      }
    });
  });
}
