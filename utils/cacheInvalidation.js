const cache = require("../utils/cache");

// Invalidate cache when loan status changes
const invalidateLoanStatusCache = (agentId) => {
  if (agentId) {
    cache.invalidateAgent(agentId);
  }
};

// Invalidate cache when earnings/payouts change
const invalidateEarningsCache = (agentId) => {
  if (agentId) {
    cache.invalidateAgent(agentId);
  }
};

module.exports = {
  invalidateLoanStatusCache,
  invalidateEarningsCache
};