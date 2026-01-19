const express = require("express");
const router = express.Router();
const { getMyReferredAgentsCount } = require("../Controller/agentReferralController");

// Simple auth middleware
const agentAuthMiddleware = (req, res, next) => {
  const email = req.headers.email;
  if (!email) {
    return res.status(401).json({ error: 'Email header required' });
  }
  req.agent = { email };
  next();
};

router.get("/referred-agents-count", agentAuthMiddleware, getMyReferredAgentsCount);

module.exports = router;
