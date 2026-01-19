const express = require("express");
const router = express.Router();
const { analyzeCapturedPayments } = require("../Controller/paymentAnalysisController");

router.get("/payments/analysis", analyzeCapturedPayments);

module.exports = router;
