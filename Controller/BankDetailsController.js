const BankDetails = require("../Model/BankDetails");
const bcrypt = require("bcrypt");
const { bankSignedUploadUrl } = require("../utils/GCP/bankurlgeneration");
const { getBankFileSignedUrl } = require("../utils/GCP/BankFileAccess");
const { Op } = require("sequelize");
const crypto = require("crypto");
const LoanBankAssignment = require("../Model/LoanBankAssignment");
const bankAccountTemplate = require("../utils/MailTemplets/bankAccountTemplate");
const transporter = require("../config/mailer");
const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();
const generateRandomPassword = (length = 12) => {
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()_+[]{}|;:,.<>?";
  let password = "";
  for (let i = 0; i < length; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password;
};
/**
 * Generate signed URLs for viewing bank files (profile photos and ID proofs)
 */
exports.getBankFileUrls = async (req, res) => {
  try {
    const { urls, expiryMinutes } = req.body;

    if (!Array.isArray(urls)) {
      return res.status(400).json({ error: "urls must be an array" });
    }

    const signedUrls = await Promise.all(
      urls.map((url) => getBankFileSignedUrl(url, expiryMinutes || 15))
    );
    
    res.json({ signedUrls });
  } catch (error) {
    console.error("Error generating bank file URLs:", error);
    res.status(500).json({ error: "Failed to generate bank file URLs" });
  }
};

/**
 * Generate signed URLs for uploading profile photo and ID proof
 */
exports.getBankSignedUrls = async (req, res) => {
  try {
    const generatedBankId = crypto.randomUUID();

    const profilePhotoObj = await bankSignedUploadUrl(generatedBankId, "profilephoto", "jpg");
    const idProofObj = await bankSignedUploadUrl(generatedBankId, "idproof", "jpg");

    if (!profilePhotoObj || !idProofObj) {
      throw new Error("Failed to generate signed URLs");
    }

    res.status(200).json({
      generatedBankId,
      signedUrls: {
        profilePhoto: profilePhotoObj,
        idProof: idProofObj,
      },
    });
  } catch (err) {
    console.error("Error generating bank signed URLs:", err);
    res.status(500).json({ error: "Failed to generate signed URLs" });
  }
};

/**
 * Create new Bank Details
 */
exports.createBankDetails = async (req, res) => {
  try {
    const {
      fullname,
      email,
      phonenumber,
      designation,
      bankname,
      branchname,
      ifsccode,
      bankaddress,
      loantype,
      profilephoto,
      idprooffile,
      city,
      state,
      pincode,
    } = req.body;

    if (
      !fullname || !email || !phonenumber || !designation ||
      !bankname || !branchname || !ifsccode || !bankaddress ||
      !profilephoto || !idprooffile || !city || !state || !pincode
    ) {
      return res.status(400).json({ message: "All required fields must be provided" });
    }

    const existingEmail = await BankDetails.findOne({ where: { email } });
    if (existingEmail) {
      return res.status(409).json({ message: "A bank account with this email already exists" });
    }

    const existingPhone = await BankDetails.findOne({ where: { phonenumber } });
    if (existingPhone) {
      return res.status(409).json({ message: "A bank account with this phone number already exists" });
    }

   
    const existingIfsc = await BankDetails.findOne({ where: { ifsccode } });
    if (existingIfsc) {
      return res.status(409).json({ message: "A bank account with this IFSC code already exists" });
    }

    const plainPassword = generateRandomPassword();
    const hashedPassword = await bcrypt.hash(plainPassword, 10);
    console.log("Generated Password:", plainPassword, "Length:", plainPassword.length);

    const bank = await BankDetails.create({
      bank_id: crypto.randomUUID(),
      fullname,
      email,
      phonenumber,
      designation,
      bankname,
      branchname,
      ifsccode,
      bankaddress,
      loantype,
      password: hashedPassword,
      newpassword: hashedPassword,
      profilephoto,
      idprooftype: idprooffile,
      city,
      state,
      pincode,
    });

    const htmlContent = bankAccountTemplate(fullname, email, plainPassword);
    await transporter.sendMail({
      from: `"Borrowly Bank Portal" <${process.env.MAIL_USER}>`,
      to: email,
      subject: "Welcome to Borrowly Bank Portal – Your Login Credentials",
      html: htmlContent,
    });
    res.status(201).json({
      message: "Bank details created successfully and credentials sent via email.",
      bank_id: bank.bank_id,
    });
  } catch (err) {
    console.error("Error creating bank details:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};


/**
 * Get all bank details
 */
exports.getAllBanks = async (req, res) => {
  try {
    const allBanks = await BankDetails.findAll({
      order: [["created_at", "DESC"]], // use snake_case
    });

    res.status(200).json({
      message: "All banks fetched successfully",
      data: allBanks,
    });
  } catch (err) {
    console.error("Error fetching bank details:", err);
    res.status(500).json({ error: "Failed to fetch bank details" });
  }
};

exports.bankLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    const bank = await BankDetails.findOne({ where: { email } });
    if (!bank) {
      return res.status(404).json({ message: "Bank not found" });
    }

    const isMatch = await bcrypt.compare(password, bank.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // Return the bank_id on successful login
    res.status(200).json({
      message: "Login successful",
      bank_id: bank.bank_id,
      fullname: bank.fullname,
      email: bank.email,
      phonenumber: bank.phonenumber,
      designation: bank.designation,
      profilephoto: bank.profilephoto,
      bankname: bank.bankname,
      branchname: bank.branchname,
      ifsccode: bank.ifsccode,
      bankaddress: bank.bankaddress,
      idprooftype: bank.idprooftype,
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

exports.getAssignedLoansForBank = async (req, res) => {
  try {
    const { bank_id } = req.params;

    if (!bank_id) {
      return res.status(400).json({ success: false, message: "Bank ID is required" });
    }

    const assignments = await LoanBankAssignment.findAll({
      where: { bank_id },
    });

    if (assignments.length === 0) {
      return res.status(200).json({ success: true, data: [] });
    }
    const results = [];

    for (const record of assignments) {
      const [loanDetails] = await sequelize.query(
        `SELECT * FROM ${record.loan_type} WHERE id = :loan_id`,
        {
          replacements: { loan_id: record.loan_id },
          type: sequelize.QueryTypes.SELECT,
        }
      );

      if (loanDetails) {
        results.push({ ...loanDetails, loan_type: record.loan_type });
      }
    }

    res.status(200).json({ success: true, data: results });
  } catch (err) {
    console.error("Error fetching assigned loans:", err);
    res.status(500).json({ success: false, message: "Server error", error: err.message });
  }
};

exports.changeBankPassword = async (req, res) => {
  try {
    const { bank_id, currentPassword, newPassword } = req.body;

    if (!bank_id || !currentPassword || !newPassword) {
      return res.status(400).json({ message: "All fields are required" });
    }

    // Fetch the bank user
    const bank = await BankDetails.findOne({ where: { bank_id } });
    if (!bank) {
      return res.status(404).json({ message: "Bank user not found" });
    }

    // Check if current password matches
    const isMatch = await bcrypt.compare(currentPassword, bank.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Current password is incorrect" });
    }

    // Hash the new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Update password
    bank.password = hashedPassword;
    bank.newpassword = hashedPassword; // Optional: store newpassword for history if you need
    await bank.save();

    res.status(200).json({ message: "Password updated successfully" });
  } catch (err) {
    console.error("Error changing password:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    const bank = await BankDetails.findOne({ where: { email } });
    if (!bank) {
      return res.status(404).json({ message: "Bank account not found" });
    }

    // Generate and save OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiryTimestamp = Date.now() + 15 * 60 * 1000;
    const hashedOtp = await bcrypt.hash(otp, 10);

    bank.otp = hashedOtp;
    bank.otp_expiry = expiryTimestamp;
    await bank.save();

    // Send OTP email
    await transporter.sendMail({
      from: `"Borrowly Bank Portal" <${process.env.MAIL_USER}>`,
      to: email,
      subject: "Borrowly Bank Portal - Password Reset OTP",
      html: `
        <h3>Hello ${bank.fullname},</h3>
        <p>Your OTP for password reset is:</p>
        <h2>${otp}</h2>
        <p>This OTP will expire in 15 minutes.</p>
        <p>Borrowly Team</p>
      `,
    });

    res.status(200).json({ message: "OTP sent to your registered email address" });
  } catch (err) {
    console.error("Forgot Password Error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};

exports.verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({ message: "Email and OTP are required" });
    }

    const bank = await BankDetails.findOne({ where: { email } });
    if (!bank) return res.status(404).json({ message: "Bank account not found" });

    if (!bank.otp || !bank.otp_expiry) {
      return res.status(400).json({ message: "No OTP found. Please request again." });
    }

    // Check OTP and expiry
    const isOtpValid = await bcrypt.compare(otp, bank.otp);
    if (!isOtpValid) {
      return res.status(400).json({ message: "Invalid OTP" });
    }

    if (Date.now() > bank.otp_expiry) {
      return res.status(400).json({ message: "OTP expired" });
    }

    // Mark OTP as verified (or simply clear OTP)
    bank.otp = null;
    bank.otp_expiry = null;
    await bank.save();

    res.status(200).json({ message: "OTP verified successfully" });
  } catch (err) {
    console.error("OTP Verification Error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};
exports.resetPassword = async (req, res) => {
  try {
    const { email, newPassword, confirmPassword } = req.body;

    if (!email || !newPassword || !confirmPassword) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (newPassword !== confirmPassword) {
      return res.status(400).json({ message: "Passwords do not match" });
    }

    const bank = await BankDetails.findOne({ where: { email } });
    if (!bank) return res.status(404).json({ message: "Bank account not found" });

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    bank.password = hashedPassword;
    bank.newpassword = hashedPassword;
    await bank.save();

    res.status(200).json({ message: "Password reset successfully" });
  } catch (err) {
    console.error("Reset Password Error:", err);
    res.status(500).json({ message: "Server error", error: err.message });
  }
};