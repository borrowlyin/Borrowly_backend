const express = require("express");
const router = express.Router();
const goldLoanController = require("../Controller/goldLoanController");


router.get("/upload-kyc-docs", goldLoanController.getKycSignedUrls);

router.post("/", goldLoanController.createGoldLoan);
router.get("/", goldLoanController.getAllGoldLoans);

router.get("/GoldLoanList/download", goldLoanController.downloadGoldLoanList);
router.get("/short", goldLoanController.getGoldLoansByMobileShort);

router.get("/:id", goldLoanController.getGoldLoanDetails);

// Gold loan payment verification routes
router.post('/verify-payment-webhook', goldLoanController.verifyGoldLoanWebhook);
router.post('/verify-payment', goldLoanController.verifyGoldLoanPayment);

module.exports = router;
