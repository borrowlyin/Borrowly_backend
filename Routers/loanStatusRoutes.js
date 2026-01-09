const express = require("express");
const router = express.Router();
const { approveLoan, rejectLoan, disburseLoan } = require("../Controller/loanStatusController");

router.put("/:table/:id/approve", approveLoan);
router.put("/:table/:id/reject", rejectLoan);
router.put("/:table/:id/disburse", disburseLoan);

module.exports = router;
