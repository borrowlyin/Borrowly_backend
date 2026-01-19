const express = require("express");
const router = express.Router();
const {createBankDetails, getBankFileUrls, getBankSignedUrls,getAllBanks,bankLogin,changeBankPassword,forgotPassword,verifyOtp,resetPassword} = require ("../Controller/BankDetailsController")

router.post("/CreateBank",createBankDetails)
router.post("/bank-file-urls", getBankFileUrls);
router.get("/GetBankSignedUrls", getBankSignedUrls);
router.get("/getAllBanks", getAllBanks);
router.post("/banklogin",bankLogin)
router.put("/ChangeBankPassword", changeBankPassword);
router.post("/forgotBankpassword", forgotPassword);
router.post("/verifyBankotp",verifyOtp);
router.post("/resetBankpassword",resetPassword);
module.exports = router;