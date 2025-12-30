const express = require("express");
const router = express.Router();
const dashboardController = require("../Controller/dashboardController");
const { authMiddleware, checkTrainingComplete } = require("../Controller/trainingController");

router.get("/stats", authMiddleware, checkTrainingComplete, dashboardController.getDashboardStats);

module.exports = router;
