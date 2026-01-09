const BusinessLoan = require("../Model/BusinessLoan");
const LoanPricingListing = require("../Model/LoanPricingListing");
const Payment = require("../Model/Payment");
const { Op } = require("sequelize");
const crypto = require("crypto");
const { loansignedupurl } = require("../utils/GCP/loanurlgeneration");
const Razorpay = require('razorpay');
const { createReferralEntry } = require("../utils/Helder/createReferralEntry");

const razorpayInstance = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});
exports.createBusinessLoan = async (req, res) => {
  try {
    const data = req.body;
    console.log('BusinessLoan received data:', JSON.stringify(data, null, 2));
    
    if (data.additionalLoan === "no") {
      data.pledgeAssets = [];
    }

    // Map field names to match model
    if (data.bankstatementurl) {
      data.bankstatement_url = data.bankstatementurl;
      delete data.bankstatementurl;
    }
    
    // Handle incomeProof object from frontend
    if (data.incomeProof && typeof data.incomeProof === 'object') {
      data.income_documents = data.incomeProof;
      delete data.incomeProof;
    }
    
    // Handle documents object from frontend
    if (data.documents && typeof data.documents === 'object') {
      if (data.documents.panUrl) {
        data.pan_url = data.documents.panUrl;
      }
      if (data.documents.bankStatementUrl) {
        data.bankstatement_url = data.documents.bankStatementUrl;
      }
      delete data.documents;
    }
    
    // Handle various Aadhaar field formats
    if (data.aadhaarfront || data.aadhaarback || data.adharfront || data.adharback) {
      data.adharurl = {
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
      data.adharurl = data.aadhaar;
      delete data.aadhaar;
    }
    
    // Handle aadhar object (single 'a' variant)
    if (data.aadhar && typeof data.aadhar === 'object') {
      data.adharurl = data.aadhar;
      delete data.aadhar;
    }
    
    // Handle adhar object (typo variant)
    if (data.adhar && typeof data.adhar === 'object') {
      data.adharurl = data.adhar;
      delete data.adhar;
    }
    
    console.log('BusinessLoan processed adharurl:', data.adharurl);
    console.log('BusinessLoan processed income_documents:', data.income_documents);
    console.log('BusinessLoan processed pan_url:', data.pan_url);
    console.log('BusinessLoan processed bankstatement_url:', data.bankstatement_url);
    if (data.panUrl || data.panurl) {
      const value = data.panUrl || data.panurl;
      data.pan_url = value;
      delete data.panUrl;
      delete data.panurl;
    }
    if (data.bankstatementurl || data.bankStatementUrl || data.bankstatement_url) {
      const value = data.bankstatementurl || data.bankStatementUrl || data.bankstatement_url;
      data.bankstatement_url = value;
      delete data.bankstatementurl;
      delete data.bankStatementUrl;
    }
    if (data.payslipurl || data.payslipUrl || data.payslip_url) {
      const value = data.payslipurl || data.payslipUrl || data.payslip_url;
      data.payslip_url = value;
      delete data.payslipurl;
      delete data.payslipUrl;
    }
    
    const existingLoan = await BusinessLoan.findOne({
      where: { mobile: data.mobile, status: 'pending', payment_status: 'completed' },
    });

    if (existingLoan) {
      return res.status(409).json({
        message: "A business loan application with this mobile number already exists",
        loan: existingLoan,
      });
    }

    const Application_price = await LoanPricingListing.findOne({where: { loan_id: data.loan_id },});
    
    if (!Application_price) {
      return res.status(404).json({
        error: `Loan pricing not found for loan_id: ${data.loan_id}`
      });
    }

    const options = {
      amount: Application_price.mrp * 100,
      currency: 'INR',
      receipt: `SVC_B_${Date.now()}`,
      notes: {
        service: 'BusinessLoan',
        loan_type: 'business'
      }
    };

    const order = await razorpayInstance.orders.create(options);

    data.ord_id = order.id;
    data.payment_status = 'pending';
    const loan = await BusinessLoan.create(data);
    
    console.log('📝 Business Loan created with ID:', loan.id);
    console.log('📝 Referral code in data:', data.referralcode || data.referralCode);
    
    // Create referral entry immediately
    await createReferralEntry(data, loan.id, 'BUSINESS');

    res.status(201).json({
      message: "Business loan application created successfully",
      loan,
      order
    });
  } catch (error) {
    console.error("Error creating business loan:", error);
    res.status(500).json({ error: error.message });
  }
};


exports.getAllBusinessLoans = async (req, res) => {
  try {
    const loans = await BusinessLoan.findAll({
      order: [["created_at", "DESC"]],
    });
    res.json(loans);
  } catch (error) {
    console.error("Error fetching business loans:", error);
    res.status(500).json({ error: "Server error" });
  }
};

exports.getBusinessLoansByMobileShort = async (req, res) => {
  try {
    const { mobile } = req.query;
    if (!mobile)
      return res.status(400).json({ error: "mobile query param required" });

    const loans = await BusinessLoan.findAll({
      where: { mobile },
      order: [["created_at", "DESC"]],
      attributes: [
        "id",
        "fullname",
        "mobile",
        "currentcompany",
        "employmenttype",
        "residencecity",
        "grossannualincome",
        "desiredloanamount",
        "status",
        "created_at",
      ],
    });

    res.json(loans);
  } catch (error) {
    console.error("Error fetching short business loans:", error);
    res.status(500).json({ error: "Server error" });
  }
};

exports.getBusinessLoanDetails = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) return res.status(400).json({ error: "id param required" });

    const loan = await BusinessLoan.findByPk(id);
    if (!loan) return res.status(404).json({ error: "Business loan not found" });

    res.json(loan);
  } catch (error) {
    console.error("Error fetching business loan details:", error);
    res.status(500).json({ error: "Server error" });
  }
};


exports.downloadbusinessLoanList = async (req, res) => {
  try {
    const { status, startDate, endDate } = req.query;

    const whereClause = {};

    if (status) {
      whereClause.status = status;
    }

    if (startDate && endDate) {
      whereClause.created_at = {
        [Op.between]: [new Date(startDate), new Date(endDate)],
      };
    } else if (startDate) {
      whereClause.created_at = {
        [Op.gte]: new Date(startDate),
      };
    } else if (endDate) {
      whereClause.created_at = {
        [Op.lte]: new Date(endDate),
      };
    }

    const loans = await BusinessLoan.findAll({
      where: whereClause,
      order: [["created_at", "DESC"]],
    });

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

// Webhook verification for Business Loans
exports.verifyBusinessLoanWebhook = async (req, res) => {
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
        loan_type: 'BusinessLoan'
      });
      
      await BusinessLoan.update(
        { payment_status: 'completed', status: 'pending' },
        { where: { ord_id: paymentData.order_id } }
      );
    }

    res.status(200).json({ status: 'ok' });
  } catch (error) {
    console.error('Business loan webhook verification error:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
};

// Manual verification for Business Loans
exports.verifyBusinessLoanPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    
    // Check if payment is already completed
    const existingLoan = await BusinessLoan.findOne({
      where: { ord_id: razorpay_order_id, payment_status: 'completed' }
    });
    
    if (existingLoan) {
      return res.json({ success: true, message: 'Business loan payment verified and stored successfully' });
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
        loan_type: 'BusinessLoan'
      });
      
      await BusinessLoan.update(
        { payment_status: 'completed', status: 'pending' },
        { where: { ord_id: razorpay_order_id } }
      );
      
      res.json({ success: true, message: 'Business loan payment verified and stored successfully' });
    } else {
      res.status(400).json({ success: false, message: 'Payment verification failed' });
    }
  } catch (error) {
    console.error('Business loan payment verification error:', error);
    res.status(500).json({ error: 'Verification failed' });
  }
};

exports.getKycSignedUrls = async (req, res) => {
  try {
    const generatedUserId = crypto.randomUUID();

    const panObj = await loansignedupurl(generatedUserId, "pdf");
    const aadhaarFrontObj = await loansignedupurl(generatedUserId, "pdf");
    const aadhaarBackObj = await loansignedupurl(generatedUserId, "pdf");
    const bankStatementObj = await loansignedupurl(generatedUserId, "pdf");
    
    // Income documents for business loan
    const incomeTaxReturnsObj = await loansignedupurl(generatedUserId, "pdf");
    const itrObj = await loansignedupurl(generatedUserId, "pdf");
    const udyamRegistrationObj = await loansignedupurl(generatedUserId, "pdf");
    const msmeObj = await loansignedupurl(generatedUserId, "pdf");
    const gstCertificateObj = await loansignedupurl(generatedUserId, "pdf");

    res.json({
      signedUrls: {
        pan: panObj,
        aadhaar: {
          front: aadhaarFrontObj,
          back: aadhaarBackObj
        },
        bankStatement: bankStatementObj,
        income: {
          "INCOME TAX RETURNS OF 2 YEAR'S": incomeTaxReturnsObj,
          "2 YEAR'S ITR": itrObj,
          "UDYAM REGISTRATION": udyamRegistrationObj,
          "2 YEAR'S MSME": msmeObj,
          "GST CERTIFICATE": gstCertificateObj
        }
      },
      generatedUserId
    });
  } catch (err) {
    console.error("Error generating signed URLs:", err);
    res.status(500).json({ error: err.message || "Failed to generate signed URLs" });
  }
};
