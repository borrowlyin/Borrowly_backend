const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const Admin = require("../Model/Admin");
const adminAccountTemplate = require("../utils/MailTemplets/AdminAccountTemplate");
const transporter = require("../config/mailer");
const otpEmailTemplate = require("../utils/MailTemplets/emailTemplate");
function generatePassword(length = 10) {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789@#$!";
  let password = "";
  for (let i = 0; i < length; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password;
}
// Login Controller
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const admin = await Admin.findOne({ where: { email } });
    if (!admin) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const isMatch = await bcrypt.compare(password, admin.password_hash);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    if (!admin.is_enabled) {
      return res.status(403).json({ message: "Account is disabled" });
    }


    const token = jwt.sign(
      { id: admin.id, role: admin.role },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    res.json({
      message: "Login successful",
      token,
      admin: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        is_enabled: admin.is_enabled,
      },
    });
  } catch (err) {
    console.error("Login Error:", err);
    res.status(500).json({ message: "Server error" });
  }
};


exports.sendOtp = async (req, res) => {
  try {
    const { email } = req.body;
    const admin = await Admin.findOne({ where: { email } });

    if (!admin) {
      return res.status(404).json({ message: "Admin not found" });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expires = new Date(Date.now() + 5 * 60 * 1000); // 5 mins

    admin.reset_otp = otp;
    admin.reset_otp_expires = expires;
    admin.is_otp_verified = false;
    await admin.save();

    await transporter.sendMail({
      from: `"Borrowly Support" <${process.env.MAIL_USER}>`,
      to: email,
      subject: "Your Borrowly OTP Code",
      html: otpEmailTemplate(otp),
    });

    res.json({ message: "OTP sent successfully" });
  } catch (err) {
    console.error("Error in sendOtp:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// 2. Verify OTP
exports.verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;
    const admin = await Admin.findOne({ where: { email } });

    if (!admin || admin.reset_otp !== otp) {
      return res.status(400).json({ message: "Invalid OTP" });
    }

    const now = new Date();
    const expiry = new Date(Date.now() + 5 * 60 * 1000).toISOString();

    if (now > expiry) {
      return res.status(400).json({ message: "OTP expired" });
    }

    admin.is_otp_verified = true;
    await admin.save({ fields: ["is_otp_verified"] }); // ✅ ensure save

    res.json({ message: "OTP verified successfully" });
  } catch (err) {
    console.error("Error in verifyOtp:", err);
    res.status(500).json({ message: "Server error" });
  }
};



// 3. Reset Password
exports.resetPassword = async (req, res) => {
  try {
    const { email, newPassword } = req.body;
    const admin = await Admin.findOne({ where: { email } });

    if (!admin || !admin.is_otp_verified) {
      console.log("⚠️ is_otp_verified in DB:", admin ? admin.is_otp_verified : null);
      return res.status(400).json({ message: "OTP verification required" });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);
    admin.password_hash = hashedPassword;
    admin.reset_otp = null;
    admin.reset_otp_expires = null;
    admin.is_otp_verified = false;

    await admin.save();

    res.json({ message: "Password reset successful" });
  } catch (err) {
    console.error("Error in resetPassword:", err);
    res.status(500).json({ message: "Server error" });
  }
};




exports.verifyPasswordResetOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ message: "Email and OTP are required" });
    }
    const otpRequest = await OtpChangeRequest.findOne({
      where: {
        email,
        expires_at: { [Op.gt]: new Date() }
      },
      order: [["created_at", "DESC"]]
    });

    if (!otpRequest) {
      return res.status(404).json({ message: "No valid OTP found (may be expired or not requested)" });
    }
    const match = await bcrypt.compare(String(otp), otpRequest.otp_hash);
    if (!match) {
      return res.status(401).json({ message: "Invalid OTP" });
    }
    await otpRequest.update({ expires_at: new Date() });

    return res.status(200).json({ message: "OTP verified" });
  } catch (error) {
    console.error("verifyPasswordResetOtp error:", error);
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};


exports.createAdmin = async (req, res) => {
  try {
    const { name, email, role } = req.body;

    if (!name || !email) {
      return res.status(400).json({ message: "Name and email are required" });
    }

    const existingAdmin = await Admin.findOne({ where: { email } });
    if (existingAdmin) {
      return res.status(409).json({ message: "Admin with this email already exists" });
    }

    const plainPassword = generatePassword(12);
    const hashedPassword = await bcrypt.hash(plainPassword, 12);

    // Step 1: Create admin account
    const newAdmin = await Admin.create({
      name,
      email,
      password_hash: hashedPassword,
      role: role === "super_admin" ? "super_admin" : "admin",
      is_enabled: false, // start as disabled
    });

    // Step 2: Enable account immediately
    newAdmin.is_enabled = true;
    await newAdmin.save();

    // Send credentials email
    const htmlContent = adminAccountTemplate(name, email, plainPassword);
    await transporter.sendMail({
      from: `"Borrowly Admin Portal" <${process.env.MAIL_USER}>`,
      to: email,
      subject: "Borrowly Admin Account Credentials",
      html: htmlContent,
    });

    return res.status(201).json({
      message: "Admin account created and enabled successfully! Credentials sent via email.",
      admin: {
        id: newAdmin.id,
        name: newAdmin.name,
        email: newAdmin.email,
        role: newAdmin.role,
        is_enabled: newAdmin.is_enabled,
      },
    });

  } catch (error) {
    console.error("Create Admin Error:", error);
    return res.status(500).json({
      message: "Server error",
      error: error.message
    });
  }
};


exports.setAdminStatus = async (req, res) => {
  try {
    const { adminId } = req.params; // admin ID from URL
    const { is_enabled } = req.body; // boolean: true or false

    if (typeof is_enabled !== "boolean") {
      return res.status(400).json({ message: "is_enabled must be true or false" });
    }

    const admin = await Admin.findByPk(adminId);
    if (!admin) {
      return res.status(404).json({ message: "Admin not found" });
    }

    admin.is_enabled = is_enabled;
    await admin.save();

    res.json({
      message: `Admin account has been ${is_enabled ? "enabled" : "disabled"}.`,
      admin: {
        id: admin.id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
        is_enabled: admin.is_enabled,
      },
    });
  } catch (err) {
    console.error("Error updating admin status:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.getAllAdmins = async (req, res) => {
  try {
    const admins = await Admin.findAll({
      attributes: ["id", "name", "email", "role", "created_at", "is_enabled"],
      order: [["id", "ASC"]]
    });

    res.json({ admins });
  } catch (err) {
    console.error("Error fetching admins:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// Enhanced Loan Approval Flow
const LoanBankAssignment = require("../Model/LoanBankAssignment");
const BankDetails = require("../Model/BankDetails");
const { v4: uuidv4 } = require("uuid");

exports.assignBank = async (req, res) => {
  try {
    const { loan_id, loan_type, bank_id } = req.body;

    if (!loan_id || !loan_type || !bank_id) {
      return res.status(400).json({ message: "loan_id, loan_type, and bank_id are required" });
    }

    // Check if bank exists
    const bank = await BankDetails.findOne({ where: { bank_id } });
    if (!bank) {
      return res.status(404).json({ message: "Bank not found" });
    }

    // Check if assignment already exists
    const existingAssignment = await LoanBankAssignment.findOne({
      where: { loan_id, loan_type, bank_id }
    });

    if (existingAssignment) {
      return res.status(409).json({ message: "Bank already assigned to this loan" });
    }

    // Create assignment
    const assignment = await LoanBankAssignment.create({
      id: uuidv4(),
      loan_id,
      loan_type,
      bank_id,
      bank_status: "pending",
      is_manual_entry: false
    });

    res.status(201).json({
      message: "Bank assigned successfully",
      assignment: {
        id: assignment.id,
        bank_name: bank.bankname,
        ifsc_code: bank.ifsccode,
        branch: bank.branchname
      }
    });
  } catch (err) {
    console.error("Error assigning bank:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.approveLoan = async (req, res) => {
  try {
    const { loan_id, loan_type } = req.body;
    const { bank_id, manual_bank_details } = req.body;

    if (!loan_id || !loan_type) {
      return res.status(400).json({ message: "loan_id and loan_type are required" });
    }

    let assignment;

    // Check if using dropdown bank or manual entry
    if (bank_id) {
      // Using dropdown bank
      const bank = await BankDetails.findOne({ where: { bank_id } });
      if (!bank) {
        return res.status(404).json({ message: "Selected bank not found" });
      }

      // Find or create assignment
      assignment = await LoanBankAssignment.findOne({
        where: { loan_id, loan_type, bank_id }
      });

      if (!assignment) {
        assignment = await LoanBankAssignment.create({
          id: uuidv4(),
          loan_id,
          loan_type,
          bank_id,
          bank_status: "approved",
          is_manual_entry: false
        });
      } else {
        await assignment.update({ bank_status: "approved" });
      }
    } else if (manual_bank_details) {
      // Using manual bank entry
      const { bank_name, ifsc_code, branch, account_number } = manual_bank_details;
      
      if (!bank_name || !ifsc_code || !branch) {
        return res.status(400).json({ 
          message: "Manual bank details must include bank_name, ifsc_code, and branch" 
        });
      }

      // Create assignment with manual bank details
      assignment = await LoanBankAssignment.create({
        id: uuidv4(),
        loan_id,
        loan_type,
        bank_id: uuidv4(), // Generate dummy bank_id for manual entry
        bank_status: "approved",
        is_manual_entry: true,
        manual_bank_name: bank_name,
        manual_ifsc_code: ifsc_code,
        manual_branch: branch,
        manual_account_number: account_number || null
      });
    } else {
      return res.status(400).json({ 
        message: "Either bank_id or manual_bank_details must be provided" 
      });
    }

    res.status(200).json({
      message: "Loan approved successfully",
      assignment_id: assignment.id,
      bank_status: assignment.bank_status
    });
  } catch (err) {
    console.error("Error approving loan:", err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.rejectLoan = async (req, res) => {
  try {
    const { loan_id, loan_type, rejection_reason } = req.body;

    if (!loan_id || !loan_type || !rejection_reason) {
      return res.status(400).json({ 
        message: "loan_id, loan_type, and rejection_reason are required" 
      });
    }

    // Find existing assignment or create new one for rejection
    let assignment = await LoanBankAssignment.findOne({
      where: { loan_id, loan_type }
    });

    if (assignment) {
      await assignment.update({
        bank_status: "rejected",
        rejection_reason
      });
    } else {
      // Create new assignment for rejection
      assignment = await LoanBankAssignment.create({
        id: uuidv4(),
        loan_id,
        loan_type,
        bank_id: uuidv4(), // Dummy bank_id for rejection
        bank_status: "rejected",
        rejection_reason,
        is_manual_entry: false
      });
    }

    res.status(200).json({
      message: "Loan rejected successfully",
      assignment_id: assignment.id,
      bank_status: assignment.bank_status,
      rejection_reason: assignment.rejection_reason
    });
  } catch (err) {
    console.error("Error rejecting loan:", err);
    res.status(500).json({ message: "Server error" });
  }
};
