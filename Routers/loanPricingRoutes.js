const express = require("express");
const router = express.Router();
const pricingController = require("../Controller/loanPricingController");

// List all pricing
router.get("/", pricingController.getAllLoanPricing);

// View pricing by ID
router.get("/:id", pricingController.getLoanPricingById);

// Edit pricing by ID
router.put("/:id", pricingController.updateLoanPricing);

module.exports = router;