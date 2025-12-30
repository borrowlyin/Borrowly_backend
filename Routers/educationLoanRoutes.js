const express = require("express");
const router = express.Router();
const educationLoanController = require("../Controller/educationLoanController");

router.post("/", educationLoanController.createEducationLoan);

router.get("/upload-kyc-docs", educationLoanController.getDocumentSignedUrls);

router.get("/", educationLoanController.getAllLoans);

router.get("/EducationLoanList/download", educationLoanController.downloadEducationLoanList);
router.get("/short", educationLoanController.getEducationLoansByMobileShort);

router.get("/:id", educationLoanController.getEducationLoanDetails);

// Get document URL with error handling
router.get("/:loanId/document/:documentType", educationLoanController.getDocumentUrl);

// Education loan payment verification routes
router.post('/verify-payment-webhook', educationLoanController.verifyEducationLoanWebhook);
router.post('/verify-payment', educationLoanController.verifyEducationLoanPayment);

module.exports = router;
