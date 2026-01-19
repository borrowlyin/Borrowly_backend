const express = require("express");
const router = express.Router();
const affiliateClickController = require("../Controller/affiliateClickController");

// Track click (public endpoint)
router.post("/track-click", affiliateClickController.trackClick);

// Get clicks for specific agent
router.get("/clicks/:agentId", affiliateClickController.getAgentClicks);

// Get click statistics
router.get("/stats/:agentId", affiliateClickController.getClickStats);

// Get top performing links
router.get("/top-links/:agentId", affiliateClickController.getTopLinks);

module.exports = router;
