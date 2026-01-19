const express = require("express");
const router = express.Router();
const {
  getDashboardData,
  getReferralLinks,
  getAllAgentReferrals,
  getAgentEarnings,
  getAgentBankDetails,
  updateAgentBankDetails,
  getCacheStats
} = require("../Controller/agentDashboardController");

router.get("/dashboard/:agent_id", getDashboardData);
router.get("/referral-links/:agent_id", getReferralLinks);
router.get("/referrals/:agent_id", getAllAgentReferrals);
router.get("/all-referrals/:agent_id", getAllAgentReferrals);
router.get("/earnings/:agent_id", getAgentEarnings);
router.get("/bank-details/:agent_id", getAgentBankDetails);
router.put("/bank-details/:agent_id", updateAgentBankDetails);
router.get("/cache-stats", getCacheStats);

module.exports = router;
