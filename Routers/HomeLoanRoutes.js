const express = require("express");
const router = express.Router();
const homeLoanController = require("../Controller/HomeLoanController");


router.post("/", homeLoanController.createHomeLoan);
router.get("/", homeLoanController.getAllHomeLoans);

router.get("/HomeLoanist/download", homeLoanController.downloadHomeLoanList);
router.get("/homeloanlist/short", homeLoanController.getHomeLoansByMobileShort);

router.get("/homeloanlist/:id", homeLoanController.getHomeLoanDetails);
router.get("/kyc/signed-urls", homeLoanController.getKycSignedUrls);

router.post('/verify-payment', homeLoanController.verifyHomeLoanPayment);

module.exports = router;
