const express = require("express");
const router = express.Router();
const insuranceLoanController = require("../Controller/InsuranceLoanController");


router.post("/", insuranceLoanController.createInsureLoan);

router.get("/", insuranceLoanController.getAllInsureLoans);
router.get("/InsureLoanslist/download", insuranceLoanController.downloadInsureLoansList);
router.get("/short", insuranceLoanController.getInsuranceLoansByMobileShort);

router.get("/:id", insuranceLoanController.getInsuranceLoanDetails);
router.get("/kyc/signed-urls", insuranceLoanController.getKycSignedUrls);
module.exports = router;
