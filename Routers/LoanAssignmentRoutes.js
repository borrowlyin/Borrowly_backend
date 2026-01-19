const express = require("express");
const router = express.Router();
const { getAssignedLoansForBank,getLoanStatuses ,updateLoanStatus,getBankDashboardStats} = require("../Controller/LoanAssignmentController");

router.get("/banks/:bank_id/assigned-loans/:loan_type", getAssignedLoansForBank);
router.get("/loans/:loan_type/:loan_id/statuses", getLoanStatuses);
router.get("/statuses/:loan_id/:loan_type", getLoanStatuses);
router.put("/loan-assignments/:id/status", updateLoanStatus);
router.get("/dashboard/:bank_id", getBankDashboardStats);
module.exports = router;
