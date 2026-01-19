const express = require("express");
const router = express.Router();
const {
  getPlans,
  createOrder,
  verifyPayment,
  getSubscriptionStatus,
} = require("../Controller/subscriptionController");

const authMiddleware = (req, res, next) => {
  const { email } = req.headers;
  if (!email) return res.status(401).json({ error: "Email header required" });
  req.agent = { email };
  next();
};

router.get("/plans", getPlans);
router.post("/create-order", authMiddleware, createOrder);
router.post("/verify-payment", authMiddleware, verifyPayment);
router.get("/status", authMiddleware, getSubscriptionStatus);

module.exports = router;
