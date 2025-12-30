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
