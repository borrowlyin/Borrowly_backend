const { loansignedupurl } = require("../utils/GCP/loanurlgeneration");
const crypto = require("crypto");
const VehicleLoan = require("../Model/VehicleLoan");
const LoanPricingListing = require("../Model/LoanPricingListing");
const Payment = require("../Model/Payment");
const { Op } = require("sequelize");
const Razorpay = require('razorpay');
const { createReferralEntry } = require("../utils/Helder/createReferralEntry");

const razorpayInstance = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

exports.getVehicleLoanSignedUrls = async (req, res) => {
  try {
    const generatedUserId = crypto.randomUUID();

    // Generate signed URLs for each required document
    const applicantpancard = await loansignedupurl(generatedUserId, "pdf");
    const applicantaadhaarfront = await loansignedupurl(generatedUserId, "pdf");
    const applicantaadhaarback = await loansignedupurl(generatedUserId, "pdf");
    const salaryslips = await loansignedupurl(generatedUserId, "pdf");
    const recentbankstatement = await loansignedupurl(generatedUserId, "pdf");
    const applicantphoto = await loansignedupurl(generatedUserId, "jpg");
    const cancelledcheque = await loansignedupurl(generatedUserId, "pdf");
    const proformainvoice = await loansignedupurl(generatedUserId, "pdf");
    const coApplicantpanCard = await loansignedupurl(generatedUserId, "pdf");
    const coApplicantaadhaarcard = await loansignedupurl(generatedUserId, "pdf");
    const coApplicantincomeProof = await loansignedupurl(generatedUserId, "pdf");

    // Send structured response
    res.json({
      signedUrls: {
        applicantpancard: applicantpancard,
        applicantaadhaar: {
          front: applicantaadhaarfront,
          back: applicantaadhaarback
        },
        salaryslips: salaryslips,
        recentbankstatement: recentbankstatement,
        applicantphoto: applicantphoto,
        cancelledcheque: cancelledcheque,
        proformainvoice: proformainvoice,
        coapplicantpancard: coApplicantpanCard,
        coapplicantaadhaarcard: coApplicantaadhaarcard,
        coapplicantincomeproof: coApplicantincomeProof,
      },
      generatedUserId
    });
  } catch (error) {
    console.error("Error generating signed URLs:", error);
    res.status(500).json({ success: false, message: "Failed to generate signed URLs" });
  }
};


exports.createVehicleLoan = async (req, res) => {
  try {
    const data = req.body;
    console.log('VehicleLoan received data:', JSON.stringify(data, null, 2));
    
    // Handle various Aadhaar field formats
    if (data.aadhaarfront || data.aadhaarback || data.adharfront || data.adharback) {
      data.applicantaadhaardcard = {
        front: data.aadhaarfront || data.adharfront || null,
        back: data.aadhaarback || data.adharback || null
      };
      delete data.aadhaarfront;
      delete data.aadhaarback;
      delete data.adharfront;
      delete data.adharback;
    }
    
    // Handle aadhaar object
    if (data.aadhaar && typeof data.aadhaar === 'object') {
      data.applicantaadhaardcard = data.aadhaar;
      delete data.aadhaar;
    }
    
    // Handle aadhar object (single 'a' variant)
    if (data.aadhar && typeof data.aadhar === 'object') {
      data.applicantaadhaardcard = data.aadhar;
      delete data.aadhar;
    }
    
    // Handle existing applicantaadhaardcard object (keep as is if already JSON)
    if (data.applicantaadhaardcard && typeof data.applicantaadhaardcard === 'object') {
      // Already in correct format, keep as is
    }
    
    console.log('VehicleLoan processed applicantaadhaardcard:', data.applicantaadhaardcard);
    
    const existingLoan = await VehicleLoan.findOne({
      where: { mobile: data.mobile, status: 'pending', payment_status: 'completed' },
    });
    if (existingLoan) {
      return res.status(409).json({
        message: "A Vehicle loan application with this mobile number already exists",
        loan: existingLoan,
      });
    }

    const Application_price = await LoanPricingListing.findOne({where: { loan_id: data.loan_id },});

    const options = {
      amount: Application_price.mrp * 100,
      currency: 'INR',
      receipt: `SVC_E_${Date.now()}`,
      notes: {
        service: 'VehicleLoan',
        loan_type: 'vehicle'
      }
    };

    const order = await razorpayInstance.orders.create(options);

    const keyMap = {
      gemailaddressid: "generateduserid",
      applicantPanCard: "applicantpancard",
      applicantAadhaarCard: "applicantaadhaarcard",
      salarySlips: "salaryslips",
      recentBankStatement: "recentbankstatement",
      applicantPhoto: "applicantphoto",
      cancelledCheque: "cancelledcheque",
      proformaInvoice: "proformainvoice",
      coApplicantPanCard: "coapplicantpancard",
      coApplicantAadhaarCard: "coapplicantaadhaarcard",
      coApplicantIncomeProof: "coapplicantincomeproof",
    };

    const transformedData = {};

    for (const [key, value] of Object.entries(data)) {
      if (keyMap[key]) {
        transformedData[keyMap[key]] = value;
      } else {
        transformedData[key] = value;
      }
    }

    transformedData.ord_id = order.id;
    transformedData.payment_status = 'pending';

    const loan = await VehicleLoan.create(transformedData);
    
    // Create referral entry immediately
    await createReferralEntry(data, loan.id, 'VEHICLE');

    res.status(201).json({ 
      success: true, 
      data: loan,
      order 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to create vehicle loan" });
  }
};


exports.getAllVehicleLoans = async (req, res) => {
  try {
    const loans = await VehicleLoan.findAll();
    res.status(200).json({ success: true, data: loans });
  } catch (error) {
    console.error("Error fetching vehicle loans:", error);
    res.status(500).json({ success: false, message: "Failed to fetch vehicle loans" });
  }
};

exports.downloadVehicleLoanList = async (req, res) => {
  try {
    const { status, startDate, endDate } = req.query;
    const whereClause = {};

    if (status) {
      whereClause.status = status;
    }

    if (startDate && endDate) {
      whereClause.createdat = {
        [Op.between]: [new Date(startDate), new Date(endDate)],
      };
    } else if (startDate) {
      whereClause.createdat = {
        [Op.gte]: new Date(startDate),
      };
    } else if (endDate) {
      whereClause.createdat = {
        [Op.lte]: new Date(endDate),
      };
    }

    const loans = await VehicleLoan.findAll({ where: whereClause,order: [["createdat", "DESC"]],});

    if (loans.length === 0) {
      return res.status(404).json({ message: "No records found" });
    }

    res.status(200).json({
      message: "Filtered personal loan list fetched successfully",
      count: loans.length,
      loans,
    });
  } catch (error) {
    console.error("Error downloading personal loan list:", error);
    res.status(500).json({ error: "Server error" });
  }
};

exports.getVehicleLoansByMobileShort = async (req, res) => {
  try {
    const { mobile } = req.query;

    if (!mobile) {
      return res.status(400).json({ error: "mobile query param required" });
    }

    const loans = await VehicleLoan.findAll({
      where: { mobile },
      order: [["createdat", "DESC"]],
      attributes: [
        "id",
        "fullname",
        "mobile",
        "vehicletype",
        "vehiclemakemodel",
        "desiredloanamount",
        "status",
        "createdat",
      ],
    });

    res.json(loans);
  } catch (error) {
    console.error("Error fetching short vehicle loans:", error);
    res.status(500).json({ error: "Server error" });
  }
};

// 2️⃣ Get full Vehicle Loan details by ID
exports.getVehicleLoanDetails = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({ error: "id param required" });
    }

    const loan = await VehicleLoan.findByPk(id);

    if (!loan) {
      return res.status(404).json({ error: "Vehicle loan not found" });
    }

    res.json(loan);
  } catch (error) {
    console.error("Error fetching vehicle loan details:", error);
    res.status(500).json({ error: "Server error" });
  }
};

// Webhook verification for Vehicle Loans
exports.verifyVehicleLoanWebhook = async (req, res) => {
  try {
    const webhookSignature = req.headers['x-razorpay-signature'];
    const webhookBody = req.body.toString();
    
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
      .update(webhookBody)
      .digest('hex');

    if (webhookSignature !== expectedSignature) {
      return res.status(400).json({ error: 'Invalid signature' });
    }

    const { event, payload } = JSON.parse(webhookBody);
    
    if (event === 'payment.captured') {
      const paymentData = payload.payment.entity;
      
      await Payment.create({
        razorpay_payment_id: paymentData.id,
        razorpay_order_id: paymentData.order_id,
        amount: paymentData.amount,
        currency: paymentData.currency,
        status: paymentData.status,
        method: paymentData.method,
        description: paymentData.description,
        email: paymentData.email,
        contact: paymentData.contact,
        vpa: paymentData.vpa,
        fee: paymentData.fee,
        tax: paymentData.tax,
        refund_status: paymentData.refund_status,
        amount_refunded: paymentData.amount_refunded,
        international: paymentData.international,
        captured: paymentData.captured,
        notes: paymentData.notes,
        acquirer_data: paymentData.acquirer_data,
        error_code: paymentData.error_code,
        error_description: paymentData.error_description,
        created_at_unix: paymentData.created_at,
        loan_type: 'VehicleLoan'
      });
      
      await VehicleLoan.update(
        { payment_status: 'completed', status: 'pending' },
        { where: { ord_id: paymentData.order_id } }
      );
    }

    res.status(200).json({ status: 'ok' });
  } catch (error) {
    console.error('Vehicle loan webhook verification error:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
};

exports.verifyVehicleLoanPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    
    // Check if payment is already completed
    const existingLoan = await VehicleLoan.findOne({
      where: { ord_id: razorpay_order_id, payment_status: 'completed' }
    });
    
    if (existingLoan) {
      return res.json({ success: true, message: 'Vehicle loan payment verified and stored successfully' });
    }
    
    const body = razorpay_order_id + '|' + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest('hex');

    if (expectedSignature === razorpay_signature) {
      const paymentDetails = await razorpayInstance.payments.fetch(razorpay_payment_id);
      
      await Payment.create({
        razorpay_payment_id: paymentDetails.id,
        razorpay_order_id: paymentDetails.order_id,
        amount: paymentDetails.amount,
        currency: paymentDetails.currency,
        status: paymentDetails.status,
        method: paymentDetails.method,
        description: paymentDetails.description,
        email: paymentDetails.email,
        contact: paymentDetails.contact,
        vpa: paymentDetails.vpa,
        fee: paymentDetails.fee,
        tax: paymentDetails.tax,
        refund_status: paymentDetails.refund_status,
        amount_refunded: paymentDetails.amount_refunded,
        international: paymentDetails.international,
        captured: paymentDetails.captured,
        notes: paymentDetails.notes,
        acquirer_data: paymentDetails.acquirer_data,
        error_code: paymentDetails.error_code,
        error_description: paymentDetails.error_description,
        created_at_unix: paymentDetails.created_at,
        loan_type: 'VehicleLoan'
      });
      
      await VehicleLoan.update(
        { payment_status: 'completed', status: 'pending' },
        { where: { ord_id: razorpay_order_id } }
      );
      
      res.json({ success: true, message: 'Vehicle loan payment verified and stored successfully' });
    } else {
      res.status(400).json({ success: false, message: 'Payment verification failed' });
    }
  } catch (error) {
    console.error('Vehicle loan payment verification error:', error);
    res.status(500).json({ error: 'Verification failed' });
  }
};
