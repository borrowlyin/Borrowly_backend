const express = require("express");
const router = express.Router();
const referralController = require("../Controller/referralController");

// Validate guide code (public - used by borrowers)
router.get("/validate-guide-code", referralController.validateGuideCode);

// Create referral (called when borrower submits loan application)
router.post("/create", referralController.createReferral);

// Update loan status (admin/bank only)
router.put("/update-status", referralController.updateLoanStatus);

// Get agent referrals
router.get("/agent/:guide_code/referrals", referralController.getAgentReferrals);

// Get agent earnings
router.get("/agent/:guide_code/earnings", referralController.getAgentEarnings);

module.exports = router;
