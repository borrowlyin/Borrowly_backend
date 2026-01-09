const express = require("express");
const router = express.Router();
const {
  getPendingEarnings,
  getAllEarnings,
  approveEarning,
  rejectEarning,
  bulkPayout,
  getEarningsStats
} = require("../Controller/adminEarningsController");

// Admin routes (add admin auth middleware in production)
router.get("/pending", getPendingEarnings);
router.get("/all", getAllEarnings);
router.get("/stats", getEarningsStats);
router.post("/:id/approve", approveEarning);
router.post("/:id/reject", rejectEarning);
router.post("/bulk-payout", bulkPayout);

module.exports = router;
