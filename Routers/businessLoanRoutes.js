const express = require("express");
const router = express.Router();
const businessLoanController = require("../Controller/businessLoanController");


router.post("/", businessLoanController.createBusinessLoan);
router.get("/", businessLoanController.getAllBusinessLoans);
router.get("/businessLoanlist/download", businessLoanController.downloadbusinessLoanList);
router.get("/businessloanlist/short", businessLoanController.getBusinessLoansByMobileShort);
router.get("/businessloanlist/:id", businessLoanController.getBusinessLoanDetails);
router.get("/kyc/signed-urls", businessLoanController.getKycSignedUrls);

router.post('/verify-payment', businessLoanController.verifyBusinessLoanPayment);

module.exports = router;
