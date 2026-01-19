const express = require("express");
const router = express.Router();
const personalLoanController = require("../Controller/PersonalLoanController");
const { trackReferral } = require("../utils/Helder/referralMiddleware");

router.post("/", trackReferral("PERSONAL"), personalLoanController.createPersonalLoan);
router.get("/", personalLoanController.getAllPersonalLoans);

router.get("/persoanlloanlist/download", personalLoanController.downloadPersonalLoanList);


router.get("/persoanlloanlist/short", personalLoanController.getPersonalLoansByMobileShort);
router.get("/persoanlloanlist/:id", personalLoanController.getPersonalLoanDetails);

router.get("/kyc/signed-urls", personalLoanController.getKycSignedUrls);


router.post('/verify-payment', personalLoanController.verifyPayment);


module.exports = router;