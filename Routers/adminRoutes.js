const express = require("express");
const { 
  login, 
  sendOtp, 
  verifyOtp, 
  resetPassword, 
  createAdmin, 
  setAdminStatus, 
  getAllAdmins,
  assignBank,
  approveLoan,
  rejectLoan
} = require("../Controller/adminController");

const router = express.Router();

// POST /api/admin/login
router.post("/login", login);
router.post("/create", createAdmin);
router.post("/send-otp", sendOtp);
router.post("/verify-otp", verifyOtp);
router.post("/reset-password", resetPassword);
router.put("/:adminId/status", setAdminStatus);
router.get("/getAllAdmins", getAllAdmins);

// Enhanced Loan Approval Flow
router.post("/assign-bank", assignBank);
router.post("/approve-loan", approveLoan);
router.post("/reject-loan", rejectLoan);

module.exports = router;
