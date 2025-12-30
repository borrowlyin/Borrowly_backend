const express = require("express");
const router = express.Router();
const { authMiddleware, getTrainingVideos, markVideoComplete } = require("../Controller/trainingController");

router.get("/videos", authMiddleware, getTrainingVideos);
router.post("/video-complete", authMiddleware, markVideoComplete);
router.get("/test-status/:email", async (req, res) => {
  try {
    const AgentRegistration = require("../Model/Agent");
    const agent = await AgentRegistration.findOne({ where: { email: req.params.email } });
    if (!agent) return res.status(404).json({ error: "Agent not found" });
    res.json({
      email: agent.email,
      training_progress: agent.training_progress || { completed: 0, videos: [false, false, false] },
      dashboard_unlocked: agent.dashboard_unlocked || false
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;