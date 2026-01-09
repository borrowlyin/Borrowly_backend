const GoldLoan = require("../Model/GoldLoan");
const LoanPricingListing = require("../Model/LoanPricingListing");
const Payment = require("../Model/Payment");
const { loansignedupurl } = require("../utils/GCP/loanurlgeneration");
const crypto = require("crypto");
const { Op } = require("sequelize");
const Razorpay = require('razorpay');
const { createReferralEntry } = require("../utils/Helder/createReferralEntry");

const razorpayInstance = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

exports.getKycSignedUrls = async (req, res) => {
  try {
    const generatedUserId = crypto.randomUUID();

    const panObj = await loansignedupurl(generatedUserId, "pdf");
    const aadhaarFrontObj = await loansignedupurl(generatedUserId, "pdf");
    const aadhaarBackObj = await loansignedupurl(generatedUserId, "pdf");
    const bankStatementObj = await loansignedupurl(generatedUserId, "pdf");

    res.json({
      signedUrls: {
        pan: panObj,
        aadhaar: {
          front: aadhaarFrontObj,
          back: aadhaarBackObj
        },
        bankStatement: bankStatementObj
      },
      generatedUserId
    });
  } catch (err) {
    console.error("Error generating signed URLs:", err);
    res.status(500).json({ error: err.message || "Failed to generate signed URLs" });
  }
};


// CREATE Gold Loan
exports.createGoldLoan = async (req, res) => {
  try {
    const data = req.body;
    console.log('GoldLoan received data:', JSON.stringify(data, null, 2));
    
    // Handle various Aadhaar field formats
    if (data.aadhaarfront || data.aadhaarback || data.adharfront || data.adharback) {
      data.aadhar_card_url = {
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
      data.aadhar_card_url = data.aadhaar;
      delete data.aadhaar;
    }
    
    // Handle aadhar object (single 'a' variant)
    if (data.aadhar && typeof data.aadhar === 'object') {
      data.aadhar_card_url = data.aadhar;
      delete data.aadhar;
    }
    
    // Handle existing aadharCardUrl field
    if (data.aadharCardUrl && typeof data.aadharCardUrl === 'string') {
      data.aadhar_card_url = { front: data.aadharCardUrl, back: null };
      delete data.aadharCardUrl;
    }
    
    console.log('GoldLoan processed aadhar_card_url:', data.aadhar_card_url);
    
    const {
      fullName,
      mobile,
      email,
      currentAddress,
      permanentAddress,
      panCardUrl,
      bankStatementUrl,
      loanAmount,
      goldWeight,
      termsAndConditions,
      generatedUserId,
      loan_id
    } = data;
    
    const existingLoan = await GoldLoan.findOne({
      where: {
        mobile,
        status: 'pending',
        payment_status: 'completed'
      },
    });

    if (existingLoan) {
      return res.status(400).json({
        error: "A gold loan with this mobile number already exists"
      });
    }

    const Application_price = await LoanPricingListing.findOne({where: { loan_id },});
    
    if (!Application_price) {
      return res.status(404).json({
        error: `Loan pricing not found for loan_id: ${loan_id}`
      });
    }

    const options = {
      amount: Application_price.mrp * 100,
      currency: 'INR',
      receipt: `SVC_F_${Date.now()}`,
      notes: {
        service: 'GoldLoan',
        loan_type: 'gold'
      }
    };

    const order = await razorpayInstance.orders.create(options);

    const newLoan = await GoldLoan.create({
      full_name: fullName,
      mobile,
      email,
      current_address: currentAddress,
      permanent_address: permanentAddress,
      pan_card_url: panCardUrl,
      aadhar_card_url: data.aadhar_card_url,
      bankstatement_url: bankStatementUrl,
      loan_amount: loanAmount,
      gold_weight: goldWeight,
      terms_and_conditions: termsAndConditions,
      generated_user_id: generatedUserId,
      referralcode: data.referralcode,
      status: "pending",
      ord_id: order.id,
      payment_status: 'pending'
    });
    
    console.log('📝 Gold Loan created with ID:', newLoan.id);
    console.log('📝 Referral code in data:', data.referralcode || data.referralCode);
    
    await createReferralEntry(data, newLoan.id, 'GOLD');

    res.status(201).json({ 
      message: "Gold loan created", 
      data: newLoan,
      order 
    });
  } catch (err) {
    console.error("Error creating gold loan:", err);
    res.status(500).json({ error: "Failed to create gold loan", details: err.message });
  }
};

exports.getAllGoldLoans = async (req, res) => {
  try {
    const allLoans = await GoldLoan.findAll({
      order: [["createdAt", "DESC"]], 
    });

    res.status(200).json({ data: allLoans });
  } catch (err) {
    console.error("Error fetching gold loans:", err);
    res.status(500).json({ error: "Failed to fetch gold loans" });
  }
};



exports.downloadGoldLoanList = async (req, res) => {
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

    const loans = await GoldLoan.findAll({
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


exports.getGoldLoansByMobileShort = async (req, res) => {
  try {
    const { mobile } = req.query;
    if (!mobile) {
      return res.status(400).json({ error: "mobile query param required" });
    }

    const loans = await GoldLoan.findAll({
      where: { mobile },
      order: [["created_at", "DESC"]],
      attributes: [
        "id",
        "full_name",
        "mobile",
        "loan_amount",
        "gold_weight",
        "status",
        "created_at",
      ],
    });

    res.json(loans);
  } catch (error) {
    console.error("Error fetching short gold loans:", error);
    res.status(500).json({ error: "Server error" });
  }
};

// 2️⃣ Get full details of a Gold Loan by ID
exports.getGoldLoanDetails = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ error: "id param required" });
    }

    const loan = await GoldLoan.findByPk(id);
    if (!loan) {
      return res.status(404).json({ error: "Gold loan not found" });
    }

    res.json(loan);
  } catch (error) {
    console.error("Error fetching gold loan details:", error);
    res.status(500).json({ error: "Server error" });
  }
};

// Webhook verification for Gold Loans
exports.verifyGoldLoanWebhook = async (req, res) => {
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
        loan_type: 'GoldLoan'
      });
      
      await GoldLoan.update(
        { payment_status: 'completed', status: 'pending' },
        { where: { ord_id: paymentData.order_id } }
      );
    }

    res.status(200).json({ status: 'ok' });
  } catch (error) {
    console.error('Gold loan webhook verification error:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
};

// Manual verification for Gold Loans
exports.verifyGoldLoanPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    
    // Check if payment is already completed
    const existingLoan = await GoldLoan.findOne({
      where: { ord_id: razorpay_order_id, payment_status: 'completed' }
    });
    
    if (existingLoan) {
      return res.json({ success: true, message: 'Gold loan payment verified and stored successfully' });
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
        loan_type: 'GoldLoan'
      });
      
      await GoldLoan.update(
        { payment_status: 'completed', status: 'pending' },
        { where: { ord_id: razorpay_order_id } }
      );
      
      res.json({ success: true, message: 'Gold loan payment verified and stored successfully' });
    } else {
      res.status(400).json({ success: false, message: 'Payment verification failed' });
    }
  } catch (error) {
    console.error('Gold loan payment verification error:', error);
    res.status(500).json({ error: 'Verification failed' });
  }
};
