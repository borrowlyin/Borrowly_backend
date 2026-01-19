const express = require('express');
const router = express.Router();
const webhookController = require('../Controller/WebhookController');

// Universal webhook endpoint
router.post('/razorpay', webhookController.verifyPaymentWebhook);

module.exports = router;