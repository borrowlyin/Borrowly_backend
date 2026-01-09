const express = require("express");
const router = express.Router();
const {
  getAgentEarnings,
  getEarningsSummary,
  getEarningsByEmail,
} = require("../Controller/earningsController");

// Simple auth middleware
const agentAuthMiddleware = (req, res, next) => {
  const email = req.headers.email;
  if (!email) {
    return res.status(401).json({ error: 'Email header required' });
  }
  req.agent = { email };
  next();
};

// Agent routes (requires auth)
router.get("/my-wallet", agentAuthMiddleware, getEarningsByEmail);
router.get("/:agentId", getAgentEarnings);
router.get("/:agentId/summary", getEarningsSummary);

module.exports = router;
