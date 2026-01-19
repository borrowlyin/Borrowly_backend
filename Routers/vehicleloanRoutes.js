const express = require("express");
const router = express.Router();
const {
    getVehicleLoanSignedUrls,
    createVehicleLoan,
    getAllVehicleLoans,
    downloadVehicleLoanList,
    getVehicleLoanDetails,
    getVehicleLoansByMobileShort,
    verifyVehicleLoanWebhook,
    verifyVehicleLoanPayment
} = require("../Controller/vehicleloanController");

router.get("/generate-signed-urls", getVehicleLoanSignedUrls);
router.post("/create", createVehicleLoan);
router.get("/all", getAllVehicleLoans);
router.get("/downloadVehicleLoanList/download", downloadVehicleLoanList);
router.get("/short", getVehicleLoansByMobileShort);

router.get("/:id", getVehicleLoanDetails);

// Vehicle loan payment verification routes
router.post('/verify-payment-webhook', verifyVehicleLoanWebhook);
router.post('/verify-payment', verifyVehicleLoanPayment);

module.exports = router;
