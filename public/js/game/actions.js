function showStorageFeedback(message) {
  const feedbackEl = document.getElementById("storage-feedback");

  if (!feedbackEl) return;

  feedbackEl.textContent = message;
  feedbackEl.classList.remove("d-none");
}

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

export function initialiseGameActions(refreshStats) {
  window.changeWorkers = async function (buildingId, delta) {
    try {
      const data = await requestWorkerChange(buildingId, delta);

      if (data.success) {
        const workersEl = document.getElementById(
          `building-${buildingId}-workers`,
        );

        if (workersEl) {
          workersEl.textContent = data.workers_assigned;
        }

        const availableEl = document.getElementById("available-workers");

        if (availableEl) {
          availableEl.textContent = data.availableWorkers;
        }
      } else {
        alert(data.error || "Cannot change workers");
      }
    } catch (err) {
      console.error("Worker assignment error:", err);
    }
  };

  document.body.addEventListener("submit", async (e) => {
    const form = e.target;

    if (form.matches(".complete-form")) {
      e.preventDefault();

      const formData = new FormData(form);
      const taskId = formData.get("taskId");

      try {
        const res = await fetch("/complete-task", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            taskId,
          }),
        });

        const data = await res.json();

        if (data.success) {
          await refreshStats();
        } else {
          showStorageFeedback(data.error);
        }
      } catch (err) {
        console.error("Complete task error:", err);
        alert("Could not complete task.");
      }

      return;
    }

    if (form.matches(".start-task-form")) {
      e.preventDefault();

      const formData = new FormData(form);
      const recipeId = formData.get("recipeId");

      const recipeItem = form.closest("[data-recipe-id]");

      const buildingType = recipeItem?.dataset.buildingType;
      const populationGain = Number(recipeItem?.dataset.populationGain);

      const population = Number(
        document.getElementById("population-current-max")?.dataset.population ??
          0,
      );

      if (
        population === 0 &&
        buildingType === "housing" &&
        populationGain > 0
      ) {
        const confirmed = confirm(
          `This will establish ${populationGain} population when completed.\n\n` +
            `They will require ${populationGain} nutrition per minute.\n\n` +
            `Make sure you have enough food stored before continuing.`,
        );

        if (!confirmed) {
          return;
        }
      }

      try {
        const data = await requestStartTask(recipeId);

        if (data.success) {
          await refreshStats();
        } else {
          console.error(data.error);
        }
      } catch (err) {
        console.error("Start task error:", err);
      }
    }
  });
}
