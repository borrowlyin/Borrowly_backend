const express = require("express");
const { login ,sendOtp,verifyOtp,resetPassword,createAdmin,setAdminStatus,getAllAdmins} = require("../Controller/adminController");

const router = express.Router();

// POST /api/admin/login
router.post("/login", login);
router.post("/create", createAdmin);
router.post("/send-otp", sendOtp);
router.post("/verify-otp", verifyOtp);
router.post("/reset-password", resetPassword);
router.put("/:adminId/status", setAdminStatus);
router.get("/getAllAdmins", getAllAdmins);
module.exports = router;
