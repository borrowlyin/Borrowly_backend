const express = require('express');
const router = express.Router();
const { getLoansByTable,getLoanById,updateLoanStatus,assignLoanToBank,assignManualBankToLoan,getBankDashboardStats,getAllLoansByMobile} = require('../Controller/allLoanController');
router.get("/dashboard/:bank_id", getBankDashboardStats);
router.get("/mobile/:mobile", getAllLoansByMobile);
router.get("/", getLoansByTable);
router.get('/getallloans', getLoansByTable);
router.get("/:table/:id", getLoanById);
router.patch("/:table/:id/status", updateLoanStatus);
router.post("/:table/:id/assign", assignLoanToBank);
router.post("/:table/:id/assign-manual", assignManualBankToLoan);

module.exports = router;
