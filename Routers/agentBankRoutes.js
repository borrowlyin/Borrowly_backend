const express = require("express");
const router = express.Router();
const {
  getPassbookUploadUrl,
  submitBankDetails,
  getBankDetails,
  getAllBankDetails,
  verifyBankDetails,
} = require("../Controller/agentBankController");

// Auth middleware
const agentAuthMiddleware = (req, res, next) => {
  const email = req.headers.email;
  if (!email) {
    return res.status(401).json({ error: "Email header required" });
  }
  req.agent = { email };
  next();
};

// Agent routes
router.get("/passbook-upload-url", agentAuthMiddleware, getPassbookUploadUrl);
router.post("/submit", agentAuthMiddleware, submitBankDetails);
router.get("/my-details", agentAuthMiddleware, getBankDetails);

// Admin routes
router.get("/all", getAllBankDetails);
router.put("/verify/:id", verifyBankDetails);

module.exports = router;
