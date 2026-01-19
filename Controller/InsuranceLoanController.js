const InsuranceLoan = require("../Model/InsuranceLoan");
const { Op } = require("sequelize");
const { loansignedupurl } = require("../utils/GCP/loanurlgeneration");
const crypto = require("crypto");
const { createReferralEntry } = require("../utils/Helder/createReferralEntry");
// Create new Insure Loan entry
exports.createInsureLoan = async (req, res) => {
  try {
    const data = req.body;
    console.log('InsuranceLoan received data:', JSON.stringify(data, null, 2));
    
    // Handle various Aadhaar field formats
    if (data.aadhaarfront || data.aadhaarback || data.adharfront || data.adharback) {
      data.aadhaar_url = {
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
      data.aadhaar_url = data.aadhaar;
      delete data.aadhaar;
    }
    
    // Handle aadhar object (single 'a' variant)
    if (data.aadhar && typeof data.aadhar === 'object') {
      data.aadhaar_url = data.aadhar;
      delete data.aadhar;
    }
    
    console.log('InsuranceLoan processed aadhaar_url:', data.aadhaar_url);

    // Check if an application already exists for this mobile number
    const existingLoan = await InsuranceLoan.findOne({
      where: { mobile: data.mobile, status: 'pending' },
    });

    if (existingLoan) {
      return res.status(409).json({
        message: "An insurance loan application with this mobile number already exists",
        loan: existingLoan,
      });
    }

     const loan = await InsuranceLoan.create({
      ...data
    });
    
    await createReferralEntry(data, loan.id, 'INSURANCE');

    res.status(201).json({
      message: "Insurance loan application created successfully",
      loan,
    });
  } catch (error) {
    console.error("Error creating insurance loan:", error);
    res.status(500).json({ error: "Server error" });
  }
};

// Get all Insure Loan applications
exports.getAllInsureLoans = async (req, res) => {
  try {
    const loans = await InsuranceLoan.findAll({
      order: [["created_at", "DESC"]],
    });
    res.json(loans);
  } catch (error) {
    console.error("Error fetching insurance loans:", error);
    res.status(500).json({ error: "Server error" });
  }
};


exports.downloadInsureLoansList = async (req, res) => {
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

    const loans = await InsuranceLoan.findAll({
      where: whereClause,
      order: [["created_at", "DESC"]],
    });

    if (loans.length === 0) {
      return res.status(404).json({ message: "No records found" });
    }

    res.status(200).json({
      message: "Filtered insurance loan list fetched successfully",
      count: loans.length,
      loans,
    });
  } catch (error) {
    console.error("Error downloading insurance loan list:", error);
    res.status(500).json({ error: "Server error" });
  }
};
exports.getInsuranceLoansByMobileShort = async (req, res) => {
  try {
    const { mobile } = req.query;

    if (!mobile) {
      return res.status(400).json({ error: "mobile query param required" });
    }

    const loans = await InsuranceLoan.findAll({
      where: { mobile },
      order: [["created_at", "DESC"]],
      attributes: [
        "id",
        "fullname",
        "mobile",
        "dob",
        "gender",
        "employment_type",
        "annual_income",
        "desiredloanamount",
        "city",
        "pincode",
        "tobacco_usage",
        "status",
        "created_at",
      ],
    });

    res.json(loans);
  } catch (error) {
    console.error("Error fetching short insurance loans:", error);
    res.status(500).json({ error: "Server error" });
  }
};

// 2️⃣ Get full insurance loan details by ID
exports.getInsuranceLoanDetails = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({ error: "id param required" });
    }

    const loan = await InsuranceLoan.findByPk(id);

    if (!loan) {
      return res.status(404).json({ error: "Insurance loan not found" });
    }

    res.json(loan);
  } catch (error) {
    console.error("Error fetching insurance loan details:", error);
    res.status(500).json({ error: "Server error" });
  }
};

exports.getKycSignedUrls = async (req, res) => {
  try {
    const generatedUserId = crypto.randomUUID();

    const panObj = await loansignedupurl(generatedUserId, "pdf");
    const aadhaarFrontObj = await loansignedupurl(generatedUserId, "pdf");
    const aadhaarBackObj = await loansignedupurl(generatedUserId, "pdf");

    res.json({
      signedUrls: {
        pan: panObj,
        aadhaar: {
          front: aadhaarFrontObj,
          back: aadhaarBackObj
        }
      },
      generatedUserId
    });
  } catch (err) {
    console.error("Error generating signed URLs:", err);
    res.status(500).json({ error: err.message || "Failed to generate signed URLs" });
  }
};
