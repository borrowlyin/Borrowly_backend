// controllers/otpController.js
const MobileOTP = require("../Model/MobileOTP");
const axios = require("axios");
const bcrypt = require("bcryptjs");
const { Op } = require("sequelize");
const transporter = require("../config/mailer");
const PersonalLoan = require("../Model/PersonalLoan");
const BusinessLoan = require("../Model/BusinessLoan");
const HomeLoan = require("../Model/HomeLoan");
const EducationLoan = require("../Model/EducationLoan");
const VehicleLoan = require("../Model/VehicleLoan");
const GoldLoan = require("../Model/GoldLoan");
const InsuranceLoan = require("../Model/InsuranceLoan");
const Payment = require("../Model/Payment");

const TWO_FACTOR_API_KEY = process.env.TWO_FACTOR_API_KEY;
const OTP_TTL_MINUTES = Number(process.env.OTP_TTL_MINUTES || 5);
const EMAIL_FROM = process.env.EMAIL_FROM || process.env.MAIL_USER || "no-reply@example.com";

// Helper: generate numeric OTP of given length
function genNumericOTP(len = 6) {
  const min = 10 ** (len - 1);
  const max = 10 ** len - 1;
  return String(Math.floor(Math.random() * (max - min + 1) + min));
}

// Helper: extract identifiers from req
function extractIdentifier(req) {
  const rawPhone =
    req.params?.phonenumber ||
    req.params?.phone ||
    req.params?.mobile ||
    req.body?.phonenumber ||
    req.body?.phone ||
    req.body?.mobile ||
    req.query?.phonenumber ||
    req.query?.phone ||
    req.query?.mobile ||
    null;

  const rawEmail =
    req.params?.email || req.body?.email || req.query?.email || null;

  const phonenumber = rawPhone ? String(rawPhone).trim() : null;
  const email = rawEmail ? String(rawEmail).trim().toLowerCase() : null;

  return { phonenumber, email };
}

// Helper: normalize phone for provider call (keep '+' and digits, remove spaces and other chars)
function normalizePhoneForProvider(raw) {
  if (!raw) return null;
  let s = String(raw).trim();
  // keep leading + optionally, everything else only digits
  // replace anything that is not digit or plus
  s = s.replace(/[^\d+]/g, "");
  // if it has multiple plus signs, clean them
  if ((s.match(/\+/g) || []).length > 1) {
    s = s.replace(/\+/g, "");
  }
  // ensure we return something like +911234567890 or 91234567890 or 1234567890
  return s;
}

exports.GenerateOTP = async (req, res) => {
  try {
    const { phonenumber, email } = extractIdentifier(req);
    const type = req.body?.type || req.query?.type || null; // Get loan type from request body or query

    if (!phonenumber && !email) {
      return res.status(400).json({
        error:
          "Either phone number or email is required. Send 'phonenumber'|'phone'|'mobile' (params/body/query) or 'email'.",
      });
    }

    // Basic validations (format)
    if (phonenumber && !/^\+?\d{6,15}$/.test(phonenumber)) {
      return res.status(400).json({ error: "Phone number format looks invalid." });
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: "Email format looks invalid." });
    }

    // Check specific loan table based on type parameter
    if (phonenumber && type) {
      const loanTypeMap = {
        'personal_loan': { model: PersonalLoan, name: 'Personal Loan' },
        'business_loan': { model: BusinessLoan, name: 'Business Loan' },
        'home_loan': { model: HomeLoan, name: 'Home Loan' },
        'education_loan': { model: EducationLoan, name: 'Education Loan' },
        'vehicle_loan': { model: VehicleLoan, name: 'Vehicle Loan' },
        'gold_loan': { model: GoldLoan, name: 'Gold Loan' },
        'insurance_loan': { model: InsuranceLoan, name: 'Insurance Loan' }
      };

      const loanConfig = loanTypeMap[type];
      if (!loanConfig) {
        return res.status(400).json({ error: "Invalid loan type provided" });
      }

      try {
        console.log(`Checking ${loanConfig.name} for mobile: ${phonenumber}`);
        
        // First check if there's any loan with completed payment and pending status
        const completedLoan = await loanConfig.model.findOne({
          where: { 
            mobile: phonenumber,
            payment_status: { [Op.in]: ['completed', 'Completed'] },
            status: { [Op.in]: ['pending', 'Pending'] }
          },
          raw: true,
          nest: false
        });

        if (completedLoan) {
          console.log(`Found ${loanConfig.name} with completed payment - Status: '${completedLoan.status}', Payment Status: '${completedLoan.payment_status}'`);
          return res.status(400).json({ error: `Application is already pending with completed payment. OTP not required.` });
        }

        // Then check for any other loan records
        const loan = await loanConfig.model.findOne({
          where: { mobile: phonenumber },
          raw: true,
          nest: false
        });

        if (loan) {
          console.log(`Found ${loanConfig.name} - Status: '${loan.status}', Payment Status: '${loan.payment_status}'`);
          
          // Block if payment is completed and status is pending (case insensitive and trim)
          const paymentStatus = loan.payment_status?.toString().trim().toLowerCase();
          const status = loan.status?.toString().trim().toLowerCase();
          
          console.log(`Normalized - Status: '${status}', Payment Status: '${paymentStatus}'`);
          
          // Only block if payment is completed and status is pending
          if (paymentStatus === 'completed' && status === 'pending') {
            return res.status(400).json({ error: `${loanConfig.name} application is already pending with completed payment. OTP not required.` });
          }
          
          // Allow OTP generation for all other cases
          console.log(`${loanConfig.name} allows reapplication - continuing`);
          // Continue to OTP generation
        } else {
          console.log(`No ${loanConfig.name} found for mobile: ${phonenumber}`);
        }
      } catch (error) {
        console.error(`Error checking ${loanConfig.name}:`, error);
        return res.status(500).json({ error: "Database error while checking loan status" });
      }
    }

    // Continue with normal OTP generation if no type provided or verification passed

    const now = new Date();
    const expiresAt = new Date(now.getTime() + OTP_TTL_MINUTES * 60 * 1000);

    // Expire any previous unused OTPs for this identifier
    if (phonenumber) {
      await MobileOTP.update(
        { expires_at: now },
        {
          where: { phone: phonenumber, verified: false, expires_at: { [Op.gt]: now } },
          validate: false,
          individualHooks: false,
        }
      );
    } else {
      await MobileOTP.update(
        { expires_at: now },
        {
          where: { email: email, verified: false, expires_at: { [Op.gt]: now } },
          validate: false,
          individualHooks: false,
        }
      );
    }

    let otpPlain;
    let otpHash;
    let providerDetails = null;

    // SMS flow via 2factor.in (if phone provided)
    if (phonenumber) {
      if (!TWO_FACTOR_API_KEY) {
        return res.status(500).json({ error: "TWO_FACTOR_API_KEY not configured" });
      }

      const DLT_TEMPLATE_ID = "Borrowly%20OTP%20Verification";
      if (!DLT_TEMPLATE_ID) {
        return res.status(500).json({ error: "DLT_TEMPLATE_ID not configured" });
      }

      const normalized = normalizePhoneForProvider(phonenumber);
      let providerNumber = normalized;
      const digitsOnly = providerNumber.replace(/^\+/, "");
      if (digitsOnly.length === 10) {
        providerNumber = `+91${digitsOnly}`;
      } else if (!providerNumber.startsWith("+")) {
        providerNumber = `+${digitsOnly}`;
      }

      const url = `https://2factor.in/API/V1/${TWO_FACTOR_API_KEY}/SMS/${encodeURIComponent(
        providerNumber
      )}/AUTOGEN2/OTP1`;

      let data;
      try {
        const resp = await axios.get(url, { timeout: 15000 });
        data = resp.data;
      } catch (err) {
        return res.status(502).json({ error: "Failed to reach SMS provider", details: err?.message || String(err) });
      }

      if (!data || data.Status !== "Success") {
        return res.status(502).json({ error: "OTP request failed", data });
      }

      otpPlain = data.OTP;
      providerDetails = data.Details || null;

      if (!otpPlain) {
        return res.status(502).json({ error: "OTP not returned by provider", data });
      }

      otpHash = await bcrypt.hash(String(otpPlain), 10);
    }

    // Email flow
    if (email) {
      otpPlain = genNumericOTP(6);
      otpHash = await bcrypt.hash(String(otpPlain), 10);

      // Send email (transporter must be configured in ../config/mailer)
      try {
        await transporter.sendMail({
          from: `"Borrowly Support" <${EMAIL_FROM}>`,
          to: email,
          subject: "Your verification code",
          html: `<p>Your OTP is: <strong>${otpPlain}</strong></p><p>This OTP is valid for ${OTP_TTL_MINUTES} minutes.</p>`,
        });
      } catch (mailErr) {
        return res.status(502).json({ error: "Failed to send verification email", details: mailErr?.message || String(mailErr) });
      }
    }

    // Build payload dynamically to avoid inserting explicit nulls
    const payload = {
      otp_hash: otpHash,
      created_at: now,
      expires_at: expiresAt,
      verified: false,
    };
    if (phonenumber) payload.phone = phonenumber;
    if (email) payload.email = email;


    const instance = MobileOTP.build(payload);
    try {
      await instance.validate();
      await instance.save();
    } catch (validationErr) {
      return res.status(500).json({
        error: "Validation failed creating OTP",
        details: validationErr && validationErr.errors ? validationErr.errors.map((e) => e.message) : String(validationErr),
      });
    }

    return res.json({
      status: "ok",
      message: phonenumber ? "OTP sent via SMS successfully" : "OTP sent via email successfully",
      details: providerDetails,
      otp_id: instance.id,
      expires_at: expiresAt,
    });
  } catch (err) {
    console.error("GenerateOTP error:", err);
    return res.status(500).json({ error: "Failed to generate OTP", details: err?.message || String(err) });
  }
};

exports.VerifyOTP = async (req, res) => {
  try {
    const rawPhone =
      req.body?.phonenumber ||
      req.body?.phone ||
      req.body?.mobile ||
      req.params?.phonenumber ||
      req.params?.phone ||
      req.params?.mobile ||
      req.query?.phonenumber ||
      req.query?.phone ||
      req.query?.mobile ||
      null;

    const rawEmail = req.body?.email || req.params?.email || req.query?.email || null;
    const otp = req.body?.otp || req.params?.otp || req.query?.otp || null;

    const phonenumber = rawPhone ? String(rawPhone).trim() : null;
    const email = rawEmail ? String(rawEmail).trim().toLowerCase() : null;

    if ((!phonenumber && !email) || !otp) {
      return res.status(400).json({ error: "Phone number or email + OTP are required" });
    }

    const now = new Date();

    const whereClause = {
      verified: false,
      expires_at: { [Op.gt]: now },
    };
    if (phonenumber) whereClause.phone = phonenumber;
    else whereClause.email = email;

    const record = await MobileOTP.findOne({
      where: whereClause,
      order: [["created_at", "DESC"]],
    });

    if (!record) {
      return res.status(400).json({ error: "No valid OTP found (maybe expired or already used)" });
    }

    const match = await bcrypt.compare(String(otp), record.otp_hash);
    if (!match) {
      return res.status(401).json({ error: "Invalid OTP" });
    }
    try {
      record.verified = true;
      record.used_at = new Date();
      await record.save();
    } catch (saveErr) {
      console.error("Failed to mark OTP record as used:", saveErr);
      try {
        await record.destroy();
      } catch (dErr) {
        console.error("Also failed to destroy OTP record:", dErr);
      }
    }

    return res.json({ status: "ok", message: "OTP verified successfully" });
  } catch (error) {
    console.error("VerifyOTP error:", error);
    return res.status(500).json({ error: "Failed to verify OTP", details: error?.message || String(error) });
  }
};

exports.getReferralStats = async (req, res) => {
  try {
    const mobile = req.params.mobile || req.body.mobile || req.query.mobile;
    
    if (!mobile) {
      return res.status(400).json({ error: "Mobile number is required" });
    }

    const loanModels = [
      { model: PersonalLoan, name: 'Personal Loan', nameField: 'fullname' },
      { model: BusinessLoan, name: 'Business Loan', nameField: 'fullname' },
      { model: HomeLoan, name: 'Home Loan', nameField: 'fullname' },
      { model: EducationLoan, name: 'Education Loan', nameField: 'studentfullname' },
      { model: VehicleLoan, name: 'Vehicle Loan', nameField: 'fullname' },
      { model: GoldLoan, name: 'Gold Loan', nameField: 'full_name' }
    ];

    let totalReferrals = 0;
    let pendingCount = 0;
    let completedCount = 0;
    let completedPaymentCount = 0;
    const details = [];

    for (const { model, name, nameField } of loanModels) {
      const referrals = await model.findAll({
        where: { referralcode: mobile },
        attributes: ['status', 'payment_status', 'mobile', nameField],
        raw: true
      });

      if (referrals.length > 0) {
        totalReferrals += referrals.length;
        
        referrals.forEach(ref => {
          const status = ref.status?.toLowerCase();
          const paymentStatus = ref.payment_status?.toLowerCase();
          
          if (status === 'pending') pendingCount++;
          if (status === 'completed') completedCount++;
          if (paymentStatus === 'completed') completedPaymentCount++;
        });

        details.push({
          loanType: name,
          count: referrals.length,
          referrals: referrals.map(r => ({
            mobile: r.mobile,
            name: r[nameField],
            status: r.status,
            payment_status: r.payment_status
          }))
        });
      }
    }

    res.json({
      referralCode: mobile,
      totalReferrals,
      statusCounts: {
        pending: pendingCount,
        completed: completedCount,
        completedPayment: completedPaymentCount
      },
      details
    });

  } catch (error) {
    console.error('Error getting referral stats:', error);
    res.status(500).json({ error: "Database error while fetching referral statistics" });
  }
};