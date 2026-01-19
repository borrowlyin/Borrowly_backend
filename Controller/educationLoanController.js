const { v4: uuidv4 } = require("uuid");
const EducationLoan = require("../Model/EducationLoan");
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

exports.getDocumentSignedUrls = async (req, res) => {
  try {
    const generatedUserId = crypto.randomUUID();
    const studentPassportDoc = await loansignedupurl(generatedUserId, "pdf");
    const studentVisaDoc = await loansignedupurl(generatedUserId, "pdf");
    const admissionLetterDoc = await loansignedupurl(generatedUserId, "pdf");
    const feeStructureDoc = await loansignedupurl(generatedUserId, "pdf");
    const academicRecordsDoc = await loansignedupurl(generatedUserId, "pdf");
    const coApplicantPanDoc = await loansignedupurl(generatedUserId, "pdf");
    const coApplicantAadharDoc = await loansignedupurl(generatedUserId, "pdf");
    const incomeProofDoc = await loansignedupurl(generatedUserId, "pdf");
    const panUrl = await loansignedupurl(generatedUserId, "pdf");
    const aadhaarFrontUrl = await loansignedupurl(generatedUserId, "pdf");
    const aadhaarBackUrl = await loansignedupurl(generatedUserId, "pdf");
    
    res.json({
      signedUrls: {
        studentPassportDoc,
        studentVisaDoc,
        admissionLetterDoc,
        feeStructureDoc,
        academicRecordsDoc,
        coApplicantPanDoc,
        coApplicantAadharDoc,
        incomeProofDoc,
        panUrl,
        aadhaar: {
          front: aadhaarFrontUrl,
          back: aadhaarBackUrl
        },
      },
      generatedUserId
    });
  } catch (err) {
    console.error("Error generating signed URLs:", err);
    res.status(500).json({ error: err.message || "Failed to generate signed URLs" });
  }
};

exports.createEducationLoan = async (req, res) => {
  try {
    const data = req.body;
    console.log('EducationLoan received data:', JSON.stringify(data, null, 2));
    
    // Handle various Aadhaar field formats - store in aadharcard
    if (data.aadhaarfront || data.aadhaarback || data.adharfront || data.adharback) {
      data.aadharcard = {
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
      data.aadharcard = data.aadhaar;
      delete data.aadhaar;
    }
    
    // Handle aadhar object (single 'a' variant)
    if (data.aadhar && typeof data.aadhar === 'object') {
      data.aadharcard = data.aadhar;
      delete data.aadhar;
    }
    
    console.log('EducationLoan processed aadharcard:', data.aadharcard);
    
    const {
      studentFullName,
      mobile,
      passportNumber,
      panCard,
      email,
      currentAddress,
      permanentAddress,
      emergencyContact,
      university,
      courseName,
      courseDuration,
      visaStatus,
      lastQualification,
      passedOutYear,
      ieltsScore,
      greGmatScore,
      tuitionFees,
      livingExpenses,
      travelVisaExpenses,
      insurance,
      booksEquipment,
      proposedRepaymentTenure,
      totalLoanRequired,
      relationWithApplicant,
      coApplicantFullName,
      coApplicantPan,
      coApplicantAadhar,
      occupationType,
      monthlyIncome,
      annualIncome,
      coApplicantAddress,
      coApplicantContact,
      admissionStatus,
      studentPassportDoc,
      studentVisaDoc,
      admissionLetterDoc,
      feeStructureDoc,
      academicRecordsDoc,
      coApplicantPanDoc,
      coApplicantAadharDoc,
      incomeProofDoc,
      generateduserid,
      pan_url: panUrl,
      aadhaar_url: aadhaarUrl,
      loan_id
    } = req.body;

    const Application_price = await LoanPricingListing.findOne({where: { loan_id },});

    const options = {
      amount: Application_price.mrp * 100,
      currency: 'INR',
      receipt: `SVC_D_${Date.now()}`,
      notes: {
        service: 'EducationLoan',
        loan_type: 'education'
      }
    };

    const order = await razorpayInstance.orders.create(options);

    const newLoan = await EducationLoan.create({
      studentfullname: studentFullName,
      mobile,
      passportnumber: passportNumber,
      pancard: panCard,
      aadharcard: data.aadharcard || '',
      email,
      currentaddress: currentAddress,
      permanentaddress: permanentAddress,
      emergencycontact: emergencyContact,
      university,
      coursename: courseName,
      courseduration: courseDuration,
      visastatus: visaStatus,
      lastqualification: lastQualification,
      passedoutyear: passedOutYear,
      ieltsscore: ieltsScore,
      gregmatscore: greGmatScore,
      tuitionfees: tuitionFees,
      livingexpenses: livingExpenses,
      travelvisaexpenses: travelVisaExpenses,
      insurance,
      booksequipment: booksEquipment,
      proposedrepaymenttenure: proposedRepaymentTenure,
      totalloanrequired: totalLoanRequired,
      relationwithapplicant: relationWithApplicant,
      coapplicantfullname: coApplicantFullName,
      coapplicantpan: coApplicantPan,
      coapplicantaadhar: coApplicantAadhar,
      occupationtype: occupationType,
      monthlyincome: monthlyIncome,
      annualincome: annualIncome,
      coapplicantaddress: coApplicantAddress,
      coapplicantcontact: coApplicantContact,
      admissionstatus: admissionStatus,
      studentpassportdoc: studentPassportDoc,
      studentvisadoc: studentVisaDoc,
      admissionletterdoc: admissionLetterDoc,
      feestructuredoc: feeStructureDoc,
      academicrecordsdoc: academicRecordsDoc,
      coapplicantpandoc: coApplicantPanDoc,
      coapplicantaadhardoc: coApplicantAadharDoc,
      incomeproofdoc: incomeProofDoc,
      generatedUserId: generateduserid,
      pan_url: panUrl,
      aadhaar_url: aadhaarUrl,
      referralcode: data.referralcode,
      status: "Pending",
      ord_id: order.id,
      payment_status: 'pending'
    });
    
    console.log('📝 Education Loan created with ID:', newLoan.id);
    console.log('📝 Referral code in data:', data.referralcode || data.referralCode);
    
    // Create referral entry immediately
    await createReferralEntry(data, newLoan.id, 'EDUCATION');

    res.status(201).json({ 
      message: "Education loan created", 
      data: newLoan,
      order 
    });
  } catch (err) {
    console.error("Error creating education loan:", err);
    res.status(500).json({ error: "Failed to create education loan" });
  }
};

exports.getAllLoans = async (req, res) => {
  try {
    const loans = await EducationLoan.findAll({
      order: [["createdat", "DESC"]]
    });
    
    // Filter out empty document URLs to prevent frontend errors
    const filteredLoans = loans.map(loan => {
      const loanData = loan.toJSON();
      const documentFields = [
        'studentpassportdoc', 'studentvisadoc', 'admissionletterdoc', 
        'feestructuredoc', 'academicrecordsdoc', 'coapplicantpandoc',
        'coapplicantaadhardoc', 'incomeproofdoc', 'pan_url'
      ];
      
      documentFields.forEach(field => {
        if (!loanData[field] || loanData[field].trim() === '') {
          loanData[field] = null;
        }
      });
      
      return loanData;
    });
    
    res.status(200).json({ success: true, data: filteredLoans });
  } catch (err) {
    console.error("Error fetching education loans:", err);
    res.status(500).json({ success: false, message: "Failed to fetch education loans" });
  }
};



exports.downloadEducationLoanList = async (req, res) => {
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

    const loans = await EducationLoan.findAll({
      where: whereClause,
      order: [["createdat", "DESC"]],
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


exports.getEducationLoansByMobileShort = async (req, res) => {
  try {
    const { mobile } = req.query;
    if (!mobile)
      return res.status(400).json({ error: "mobile query param required" });

    const loans = await EducationLoan.findAll({
      where: { mobile },
      order: [["createdat", "DESC"]],
      attributes: [
        "id",
        "studentfullname",
        "mobile",
        "university",
        "coursename",
        "annualincome",
        "totalloanrequired",
        "status",
        "createdat",
      ],
    });

    res.json(loans);
  } catch (error) {
    console.error("Error fetching short education loans:", error);
    res.status(500).json({ error: "Server error" });
  }
};

// Get full details of one education loan by ID
exports.getEducationLoanDetails = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id) return res.status(400).json({ error: "id param required" });

    const loan = await EducationLoan.findByPk(id);
    if (!loan)
      return res.status(404).json({ error: "Education loan not found" });

    // Filter out null/empty document URLs to prevent "NoSuchKey" errors
    const loanData = loan.toJSON();
    const documentFields = [
      'studentpassportdoc', 'studentvisadoc', 'admissionletterdoc', 
      'feestructuredoc', 'academicrecordsdoc', 'coapplicantpandoc',
      'coapplicantaadhardoc', 'incomeproofdoc', 'pan_url'
    ];
    
    documentFields.forEach(field => {
      if (!loanData[field] || loanData[field].trim() === '') {
        loanData[field] = null;
      }
    });
    
    // Handle aadhaar_url object
    if (loanData.aadhaar_url && typeof loanData.aadhaar_url === 'object') {
      if (!loanData.aadhaar_url.front || loanData.aadhaar_url.front.trim() === '') {
        loanData.aadhaar_url.front = null;
      }
      if (!loanData.aadhaar_url.back || loanData.aadhaar_url.back.trim() === '') {
        loanData.aadhaar_url.back = null;
      }
    }
    
    // Handle aadharcard object
    if (loanData.aadharcard && typeof loanData.aadharcard === 'object') {
      if (!loanData.aadharcard.front || loanData.aadharcard.front.trim() === '') {
        loanData.aadharcard.front = null;
      }
      if (!loanData.aadharcard.back || loanData.aadharcard.back.trim() === '') {
        loanData.aadharcard.back = null;
      }
    }

    res.json(loanData);
  } catch (error) {
    console.error("Error fetching education loan details:", error);
    res.status(500).json({ error: "Server error" });
  }
};

// Webhook verification for Education Loans
exports.verifyEducationLoanWebhook = async (req, res) => {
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
        loan_type: 'EducationLoan'
      });
      
      await EducationLoan.update(
        { payment_status: 'completed', status: 'pending' },
        { where: { ord_id: paymentData.order_id } }
      );
    }

    res.status(200).json({ status: 'ok' });
  } catch (error) {
    console.error('Education loan webhook verification error:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
};

// Manual verification for Education Loans
exports.verifyEducationLoanPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
    
    // Check if payment is already completed
    const existingLoan = await EducationLoan.findOne({
      where: { ord_id: razorpay_order_id, payment_status: 'completed' }
    });
    
    if (existingLoan) {
      return res.json({ success: true, message: 'Education loan payment verified and stored successfully' });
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
        loan_type: 'EducationLoan'
      });
      
      await EducationLoan.update(
        { payment_status: 'completed', status: 'pending' },
        { where: { ord_id: razorpay_order_id } }
      );
      
      res.json({ success: true, message: 'Education loan payment verified and stored successfully' });
    } else {
      res.status(400).json({ success: false, message: 'Payment verification failed' });
    }
  } catch (error) {
    console.error('Education loan payment verification error:', error);
    res.status(500).json({ error: 'Verification failed' });
  }
};
// Handle document viewing with error handling for missing files
exports.getDocumentUrl = async (req, res) => {
  try {
    const { loanId, documentType } = req.params;
    
    const loan = await EducationLoan.findByPk(loanId);
    if (!loan) {
      return res.status(404).json({ error: "Education loan not found" });
    }
    
    let documentUrl = null;
    
    switch (documentType) {
      case 'passport':
        documentUrl = loan.studentpassportdoc;
        break;
      case 'visa':
        documentUrl = loan.studentvisadoc;
        break;
      case 'admission':
        documentUrl = loan.admissionletterdoc;
        break;
      case 'fee':
        documentUrl = loan.feestructuredoc;
        break;
      case 'academic':
        documentUrl = loan.academicrecordsdoc;
        break;
      case 'coapplicant-pan':
        documentUrl = loan.coapplicantpandoc;
        break;
      case 'coapplicant-aadhar':
        documentUrl = loan.coapplicantaadhardoc;
        break;
      case 'income':
        documentUrl = loan.incomeproofdoc;
        break;
      case 'pan':
        documentUrl = loan.pan_url;
        break;
      case 'aadhar-front':
        documentUrl = loan.adhar_url?.front || loan.aadhaar_url?.front || loan.aadharcard?.front;
        break;
      case 'aadhar-back':
        documentUrl = loan.adhar_url?.back || loan.aadhaar_url?.back || loan.aadharcard?.back;
        break;
      default:
        return res.status(400).json({ error: "Invalid document type" });
    }
    
    if (!documentUrl || documentUrl.trim() === '') {
      return res.status(404).json({ 
        error: "Document not found", 
        message: "This document was not uploaded or is not accessible" 
      });
    }
    
    // Try to generate signed URL to verify file exists
    try {
      const { getSignedAccessUrl } = require('../utils/GCP/GiveAccess');
      const signedUrl = await getSignedAccessUrl(documentUrl, 15);
      res.json({ documentUrl: signedUrl });
    } catch (error) {
      return res.status(404).json({ 
        error: "Document not accessible", 
        message: "The document file does not exist in storage" 
      });
    }
  } catch (error) {
    console.error("Error fetching document URL:", error);
    res.status(500).json({ error: "Server error" });
  }
};
