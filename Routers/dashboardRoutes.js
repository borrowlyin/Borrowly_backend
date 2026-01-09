const express = require("express");
const router = express.Router();
const dashboardController = require("../Controller/dashboardController");
const { authMiddleware } = require("../Controller/trainingController");
const { requireDashboardAccess } = require("../utils/subscriptionMiddleware");

router.get("/agent-stats", authMiddleware, dashboardController.getAgentDashboardStats);
router.get("/stats", authMiddleware, requireDashboardAccess, dashboardController.getDashboardStats);

module.exports = router;