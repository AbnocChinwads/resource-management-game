import "dotenv/config";
import "./services/simulationRunnerService.js";

import express from "express";
import path from "path";
import { appVersion } from "./config/appVersion.js";

import db from "./db.js";

import { requireAuth, resolvePlayer } from "./middleware/auth.js";
import authRoutes from "./routes/auth.js";
import betterAuthRoutes from "./routes/betterAuth.js";

import announcementsRoute from "./routes/announcements.js";
import homeRoute from "./routes/home.js";
import accountRoute from "./routes/accounts.js";
import playerStatsRoute from "./routes/playerStats.js";
import updateWorkersRoute from "./routes/updateWorkers.js";
import startRoute from "./routes/startTask.js";
import completeRoute from "./routes/completeTask.js";
import buildingMaintenanceRoute from "./routes/updateMaintenance.js";
import updateToolPolicyRoute from "./routes/updateToolPolicy.js";

import { requireAdmin } from "./middleware/admin.js";
import devRoute from "./routes/dev.js";
import feedbackRoutes from "./routes/feedback.js";
import infoRoute from "./routes/info.js";

const app = express();

let isReady = false;

app.set("view engine", "ejs");
app.set("views", path.join(process.cwd(), "views"));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static("public"));
app.use((req, res, next) => {
  res.locals.appVersion = appVersion;
  next();
});
app.get("/config/mapConfig.js", (req, res) => {
  res.sendFile(path.join(process.cwd(), "config", "mapConfig.js"));
});

app.get("/health", (req, res) => {
  res.status(200).json({ ok: true });
});

app.get("/ready", async (req, res) => {
  if (!isReady) {
    return res.status(503).json({ ready: false });
  }

  try {
    await db.query("SELECT 1");
    return res.status(200).json({ ready: true });
  } catch (err) {
    return res.status(503).json({ ready: false, db: "down" });
  }
});

app.use(resolvePlayer);

app.use((req, res, next) => {
  res.locals.isAdmin = req.isAdmin || false;
  res.locals.user = req.user || null;
  next();
});

/* ROUTES */

app.use("/api/auth", betterAuthRoutes);
app.use("/", authRoutes);

app.use(requireAuth);

// protected routes
app.use("/dev", requireAdmin, devRoute);
app.use("/api/announcements", announcementsRoute);

app.use("/", homeRoute);
app.use("/", accountRoute);
app.use("/api/player-stats", playerStatsRoute);
app.use("/update-workers", updateWorkersRoute);
app.use("/start-task", startRoute);
app.use("/complete-task", completeRoute);
app.use("/update-maintenance", buildingMaintenanceRoute);
app.use("/update-tool-policy", updateToolPolicyRoute);
app.use("/feedback", feedbackRoutes);
app.use("/info", infoRoute);

/* END OF ROUTES */

async function start() {
  try {
    console.log("Starting service...");

    console.log("Connecting database...");
    // verify DB is reachable at boot
    await db.query("SELECT 1");

    console.log("Running startup tasks...");

    console.log("Service ready.");

    app.listen(3000, () => {
      isReady = true;
      console.log("Server listening on port 3000");
      console.log("Service ready.");
    });
  } catch (err) {
    console.error("Startup failure:", err);
    process.exit(1);
  }
}

start();
