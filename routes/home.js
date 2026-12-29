import express from "express";
import { requireAuth } from "../middleware/auth.js";
import { initialiseSettlement } from "../services/playerService.js";

const router = express.Router();

router.get("/", requireAuth, async (req, res) => {
  try {
    await initialiseSettlement(req.playerId);

    res.render("index.ejs");
  } catch (err) {
    console.error("Settlement initialisation error:", err);
    res.status(500).send("Unable to load settlement");
  }
});

export default router;
