const crypto = require('crypto');
const Payment = require('../Model/Payment');
const PersonalLoan = require('../Model/PersonalLoan');
const BusinessLoan = require('../Model/BusinessLoan');
const HomeLoan = require('../Model/HomeLoan');
const EducationLoan = require('../Model/EducationLoan');
const VehicleLoan = require('../Model/VehicleLoan');
const GoldLoan = require('../Model/GoldLoan');
const Razorpay = require('razorpay');

const razorpayInstance = new Razorpay({
  key_id: process.env.RAZORPAYX_API_KEY,
  key_secret: process.env.RAZORPAYX_SECRET_KEY,
});

// Service handlers
const handleServiceA = async (payment) => {
  const loan = await PersonalLoan.findOne({ where: { ord_id: payment.order_id } });
  if (loan?.payment_status === 'completed') {
    console.log('⚠️ PersonalLoan already completed:', payment.order_id);
    return 'PersonalLoan';
  }
  await PersonalLoan.update(
    { payment_status: 'completed', status: 'pending', payment_id: payment.id },
    { where: { ord_id: payment.order_id } }
  );
  return 'PersonalLoan';
};

const handleServiceB = async (payment) => {
  const loan = await BusinessLoan.findOne({ where: { ord_id: payment.order_id } });
  if (loan?.payment_status === 'completed') {
    console.log('⚠️ BusinessLoan already completed:', payment.order_id);
    return 'BusinessLoan';
  }
  await BusinessLoan.update(
    { payment_status: 'completed', status: 'pending', payment_id: payment.id },
    { where: { ord_id: payment.order_id } }
  );
  return 'BusinessLoan';
};

const handleServiceC = async (payment) => {
  const loan = await HomeLoan.findOne({ where: { ord_id: payment.order_id } });
  if (loan?.payment_status === 'completed') {
    console.log('⚠️ HomeLoan already completed:', payment.order_id);
    return 'HomeLoan';
  }
  await HomeLoan.update(
    { payment_status: 'completed', status: 'pending', payment_id: payment.id },
    { where: { ord_id: payment.order_id } }
  );
  return 'HomeLoan';
};

const handleServiceD = async (payment) => {
  const loan = await EducationLoan.findOne({ where: { ord_id: payment.order_id } });
  if (loan?.payment_status === 'completed') {
    console.log('⚠️ EducationLoan already completed:', payment.order_id);
    return 'EducationLoan';
  }
  await EducationLoan.update(
    { payment_status: 'completed', status: 'pending', payment_id: payment.id },
    { where: { ord_id: payment.order_id } }
  );
  return 'EducationLoan';
};

const handleServiceE = async (payment) => {
  const loan = await VehicleLoan.findOne({ where: { ord_id: payment.order_id } });
  if (loan?.payment_status === 'completed') {
    console.log('⚠️ VehicleLoan already completed:', payment.order_id);
    return 'VehicleLoan';
  }
  await VehicleLoan.update(
    { payment_status: 'completed', status: 'pending', payment_id: payment.id },
    { where: { ord_id: payment.order_id } }
  );
  return 'VehicleLoan';
};

const handleServiceF = async (payment) => {
  const loan = await GoldLoan.findOne({ where: { ord_id: payment.order_id } });
  if (loan?.payment_status === 'completed') {
    console.log('⚠️ GoldLoan already completed:', payment.order_id);
    return 'GoldLoan';
  }
  await GoldLoan.update(
    { payment_status: 'completed', status: 'pending', payment_id: payment.id },
    { where: { ord_id: payment.order_id } }
  );
  return 'GoldLoan';
};

// Universal webhook handler
exports.verifyPaymentWebhook = async (req, res) => {
  try {
    console.log('🔔 Webhook received:', new Date().toISOString());
    console.log('📋 Headers:', req.headers);
    
    const webhookSignature = req.headers['x-razorpay-signature'];
    const webhookBody = req.body.toString();
    
    console.log('🔐 Webhook signature:', webhookSignature);
    console.log('📄 Webhook body:', webhookBody);
    
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
      .update(webhookBody)
      .digest('hex');

    console.log('✅ Expected signature:', expectedSignature);
    console.log('🔍 Signature match:', webhookSignature === expectedSignature);

    if (webhookSignature !== expectedSignature) {
      console.error('❌ Signature verification failed');
      return res.status(400).json({ error: 'Invalid signature' });
    }

    const { event, payload } = JSON.parse(webhookBody);
    console.log('🎯 Event type:', event);
    console.log('📦 Payload:', JSON.stringify(payload, null, 2));
    
    if (event === 'payment.captured') {
      const payment = payload.payment.entity;
      const orderId = payment.order_id;
      
      console.log('💳 Payment ID:', payment.id);
      console.log('📋 Order ID:', orderId);
      console.log('📝 Payment Notes:', payment.notes);
      
      // Check if payment already processed
      const existingPayment = await Payment.findOne({
        where: { razorpay_payment_id: payment.id }
      });
      
      if (existingPayment) {
        console.log('⚠️ Payment already processed, skipping:', payment.id);
        return res.status(200).json({ status: 'already_processed' });
      }
      
      // Fetch order details from Razorpay to get receipt
      let receipt = 'UNKNOWN';
      try {
        const orderDetails = await razorpayInstance.orders.fetch(orderId);
        receipt = orderDetails.receipt;
        console.log('📦 Order Details:', orderDetails);
        console.log('🧾 Receipt from order:', receipt);
      } catch (orderError) {
        console.error('❌ Failed to fetch order details:', orderError);
        // Fallback: try to get service from notes
        const service = payment.notes?.service;
        if (service) {
          console.log('🔄 Using service from notes:', service);
          receipt = service === 'PersonalLoan' ? 'SVC_A_fallback' :
                   service === 'BusinessLoan' ? 'SVC_B_fallback' :
                   service === 'HomeLoan' ? 'SVC_C_fallback' :
                   service === 'EducationLoan' ? 'SVC_D_fallback' :
                   service === 'VehicleLoan' ? 'SVC_E_fallback' :
                   service === 'GoldLoan' ? 'SVC_F_fallback' : 'UNKNOWN';
        }
      }
      
      let loanType = 'Unknown';
      
      // Route based on receipt prefix
      if (receipt.startsWith('SVC_A_')) {
        console.log('🎯 Routing to PersonalLoan (SVC_A)');
        loanType = await handleServiceA(payment);
      } else if (receipt.startsWith('SVC_B_')) {
        console.log('🎯 Routing to BusinessLoan (SVC_B)');
        loanType = await handleServiceB(payment);
      } else if (receipt.startsWith('SVC_C_')) {
        console.log('🎯 Routing to HomeLoan (SVC_C)');
        loanType = await handleServiceC(payment);
      } else if (receipt.startsWith('SVC_D_')) {
        console.log('🎯 Routing to EducationLoan (SVC_D)');
        loanType = await handleServiceD(payment);
      } else if (receipt.startsWith('SVC_E_')) {
        console.log('🎯 Routing to VehicleLoan (SVC_E)');
        loanType = await handleServiceE(payment);
      } else if (receipt.startsWith('SVC_F_')) {
        console.log('🎯 Routing to GoldLoan (SVC_F)');
        loanType = await handleServiceF(payment);
      } else {
        console.warn(`❌ Unknown service prefix in receipt: ${receipt}`);
        return res.status(400).json({ error: 'Unknown service' });
      }
      
      console.log('✅ Loan updated successfully. Type:', loanType);
      
      // Create payment record
      const paymentRecord = await Payment.create({
        razorpay_payment_id: payment.id,
        razorpay_order_id: payment.order_id,
        amount: payment.amount,
        currency: payment.currency,
        status: payment.status,
        method: payment.method,
        description: payment.description,
        email: payment.email,
        contact: payment.contact,
        vpa: payment.vpa,
        fee: payment.fee,
        tax: payment.tax,
        refund_status: payment.refund_status,
        amount_refunded: payment.amount_refunded,
        international: payment.international,
        captured: payment.captured,
        notes: payment.notes,
        acquirer_data: payment.acquirer_data,
        error_code: payment.error_code,
        error_description: payment.error_description,
        created_at_unix: payment.created_at,
        loan_type: loanType
      });
      
      console.log('💾 Payment record created:', paymentRecord.id);
    } else {
      console.log('ℹ️ Event not handled:', event);
    }

    console.log('✅ Webhook processed successfully');
    res.status(200).json({ status: 'ok' });
  } catch (error) {
    console.error('❌ Universal webhook verification error:', error);
    console.error('📊 Error stack:', error.stack);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
};