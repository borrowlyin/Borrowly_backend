const PersonalLoan = require("../Model/PersonalLoan");
const LoanPricingListing = require("../Model/LoanPricingListing");
const Payment = require("../Model/Payment");
const { Op } = require("sequelize");
const crypto = require("crypto");
const { loansignedupurl } = require("../utils/GCP/loanurlgeneration");
const { createReferralEntry } = require("../utils/Helder/createReferralEntry");

let razorpayInstance = null;
if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
  const Razorpay = require('razorpay');
  razorpayInstance = new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  });
}

exports.createPersonalLoan = async (req, res) => {
  try {
    const data = req.body;
    console.log('Received data:', JSON.stringify(data, null, 2));
    
    // Map field names to match model
    if (data.bankstatementurl) {
      data.bankstatement_url = data.bankstatementurl;
      delete data.bankstatementurl;
    }
    if (data.payslipurl) {
      data.payslip_url = data.payslipurl;
      delete data.payslipurl;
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
    
    console.log('Processed adharurl:', data.adharurl);
    
    const existingLoan = await PersonalLoan.findOne({where: { mobile: data.mobile, status: 'pending',payment_status:'completed' },});

    if (existingLoan) {
      return res.status(409).json({
        message: "A personal loan application with this mobile number already exists",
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
      receipt: `SVC_A_${Date.now()}`,
      notes: {
        service: 'PersonalLoan',
        loan_type: 'personal'
      }
    };

    const order = await razorpayInstance.orders.create(options);

    data.ord_id = order.id;
    data.payment_status = 'pending';
    const loan = await PersonalLoan.create(data);
    
    console.log('📝 Loan created with ID:', loan.id);
    console.log('📝 Referral code in data:', data.referralcode || data.referralCode);
    
    // Create referral entry immediately after loan creation
    await createReferralEntry(data, loan.id, 'PERSONAL');
    
    res.status(201).json({
      message: "Personal loan application created successfully",
      loan,
      order
    });
  } catch (error) {
    console.error("Error creating personal loan:", error);
    res.status(500).json({ error: "Server error" });
  }
};

// exports.createPersonalLoan = async (req, res) => {
//   try {
//     const data = req.body;

//     const existingLoan = await PersonalLoan.findOne({
//       where: { mobile: data.mobile, status: 'pending' },
//     });

//     if (existingLoan) {
//       return res.status(409).json({
//         message: "A personal loan application with this mobile number already exists",
//         loan: existingLoan,
//       });
//     }

//     const loan = await PersonalLoan.create(data);

//     res.status(201).json({
//       message: "Personal loan application created successfully",
//       loan,
//     });
//   } catch (error) {
//     console.error("Error creating personal loan:", error);
//     res.status(500).json({ error: "Server error" });
//   }
// };

// Get all applications
exports.getAllPersonalLoans = async (req, res) => {
  try {
    const loans = await PersonalLoan.findAll({
      order: [["created_at", "DESC"]],
    });
    res.json(loans);
  } catch (error) {
    console.error("Error fetching personal loans:", error);
    res.status(500).json({ error: "Server error" });
  }
};

exports.getPersonalLoansByMobileShort = async (req, res) => {
  try {
    const { mobile } = req.query;
    if (!mobile) return res.status(400).json({ error: "mobile query param required" });

    const loans = await PersonalLoan.findAll({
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
    console.error("Error fetching short personal loans:", error);
    res.status(500).json({ error: "Server error" });
  }
};

// 2) Full details by loan id
exports.getPersonalLoanDetails = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) return res.status(400).json({ error: "id param required" });

    const loan = await PersonalLoan.findByPk(id);
    if (!loan) return res.status(404).json({ error: "Personal loan not found" });

    console.log(loan);
    res.json(loan);
  
  } catch (error) {
    console.error("Error fetching personal loan details:", error);
    res.status(500).json({ error: "Server error" });
  }
};

exports.downloadPersonalLoanList = async (req, res) => {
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

    const loans = await PersonalLoan.findAll({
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



// Manual verification (Backup method)
exports.verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    
    // Check if payment is already completed
    const existingLoan = await PersonalLoan.findOne({
      where: { ord_id: razorpay_order_id, payment_status: 'completed' }
    });
    
    if (existingLoan) {
      return res.json({ success: true, message: 'Payment verified and stored successfully' });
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
        loan_type: 'PersonalLoan'
      });
      
      await PersonalLoan.update(
        { payment_status: 'completed', status: 'pending', payment_id: razorpay_payment_id },
        { where: { ord_id: razorpay_order_id } }
      );
      
      res.json({ success: true, message: 'Payment verified and stored successfully' });
    } else {
      res.status(400).json({ success: false, message: 'Payment verification failed' });
    }
  } catch (error) {
    console.error('Payment verification error:', error);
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
    const payslipObj = await loansignedupurl(generatedUserId, "pdf");

    res.json({
      signedUrls: {
        pan: panObj,
        aadhaar: {
          front: aadhaarFrontObj,
          back: aadhaarBackObj
        },
        bankStatement: bankStatementObj,
        payslip: payslipObj,
      },
      generatedUserId
    });
  } catch (err) {
    console.error("Error generating signed URLs:", err);
    res.status(500).json({ error: err.message || "Failed to generate signed URLs" });
  }
};

exports.uploadDocument = async (req, res) => {
  try {
    const { documentType, userId } = req.body;
    
    if (!documentType || !userId) {
      return res.status(400).json({ error: "documentType and userId are required" });
    }

    const extension = "pdf";
    const uploadObj = await loansignedupurl(userId, extension);

    res.json({
      uploadUrl: uploadObj.uploadUrl,
      publicUrl: uploadObj.publicUrl,
      filename: uploadObj.filename
    });
  } catch (error) {
    console.error("Error generating upload URL:", error);
    res.status(500).json({ error: error.message || "Failed to generate upload URL" });
  }
};