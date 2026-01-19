const express = require("express");
const router = express.Router();

const ApplicationUser_auth = require("../Controller/ApplicationUser");

router.get("/generate_otp/:phonenumber", ApplicationUser_auth.GenerateOTP);
router.post("/generate_otp/:phonenumber", ApplicationUser_auth.GenerateOTP);
router.post("/verify_otp", ApplicationUser_auth.VerifyOTP);
router.get("/referral-stats/:mobile", ApplicationUser_auth.getReferralStats);

module.exports = router;
