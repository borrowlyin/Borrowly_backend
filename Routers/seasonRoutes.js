const express = require("express");
const router = express.Router();
const {
  createSeason,
  getAllSeasons,
  addVideoToSeason,
  updateSeason,
  deleteSeason,
  updateVideo,
  deleteVideo,
  getTrainingContent,
  markVideoComplete,
} = require("../Controller/seasonController");

const authMiddleware = (req, res, next) => {
  const { email } = req.headers;
  if (!email) return res.status(401).json({ error: "Email header required" });
  req.agent = { email };
  next();
};

// Admin Routes
router.post("/admin/seasons", createSeason);
router.get("/admin/seasons", getAllSeasons);
router.put("/admin/seasons/:id", updateSeason);
router.delete("/admin/seasons/:id", deleteSeason);
router.post("/admin/videos", addVideoToSeason);
router.put("/admin/videos/:id", updateVideo);
router.delete("/admin/videos/:id", deleteVideo);

// Agent Routes
router.get("/content", authMiddleware, getTrainingContent);
router.post("/complete", authMiddleware, markVideoComplete);

module.exports = router;
