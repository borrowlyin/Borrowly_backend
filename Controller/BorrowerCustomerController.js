// controllers/authController.js
const BorrowerCustomerDetails = require("../Model/BorrowerCustomerDetails");
const bcrypt = require("bcrypt");
const { Op, fn, col, where: sequelizeWhere } = require("sequelize");
const { Sequelize } = require("sequelize");
const jwt = require("jsonwebtoken"); 

exports.CreateRegistration = async (req, res) => {
  try {
    const { email, name, password, phone } = req.body || {};

    if (!email || !name || !password) {
      return res.status(400).json({ error: "email, name and password are required." });
    }

    const normalizePhone = (p) => {
      if (!p) return null;
      const digits = String(p).replace(/\D/g, "");
      return digits.length ? digits : null;
    };
    const normalizedPhone = normalizePhone(phone);

    const existingEmail = await BorrowerCustomerDetails.findOne({
      where: { emailid: { [Op.iLike]: email } }
    });
    if (existingEmail) {
      return res.status(409).json({ error: "Email already registered." });
    }

    if (normalizedPhone) {
      const phoneExists = await BorrowerCustomerDetails.findOne({
        where: sequelizeWhere(
          fn(
            "regexp_replace",
            fn("COALESCE", col("phonenumber"), ""),
            "\\D",
            "",
            "g"
          ),
          normalizedPhone
        )
      });

      if (phoneExists) {
        return res.status(409).json({ error: "Phone number already registered." });
      }
    }

    const SALT_ROUNDS = 10;
    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    const payload = { Fullname: name, EmailID: email, Password: hashedPassword };
    const modelAttrs = BorrowerCustomerDetails.rawAttributes || BorrowerCustomerDetails.modelRawAttributes || {};
    const attrKeyMap = Object.keys(modelAttrs).reduce((acc, k) => {
      acc[k.toLowerCase()] = k;
      return acc;
    }, {});

    if (normalizedPhone) {
      const matchedAttr = attrKeyMap["phonenumber"] || attrKeyMap["phone"] || attrKeyMap["mobile"];
      if (matchedAttr) payload[matchedAttr] = normalizedPhone;
      else console.warn("CreateRegistration: no phone column found; phone will not be stored.");
    }

    const created = await BorrowerCustomerDetails.create(payload);
    const createdPlain = created.get({ plain: true });

    return res.status(201).json({
      message: "Registration successful",
      customer_id: createdPlain.customer_id || createdPlain.Customer_ID || null,
      fullname: createdPlain.fullname || createdPlain.Fullname,
      email: createdPlain.emailid || createdPlain.EmailID,
      phonenumber: createdPlain.phonenumber || createdPlain.Phonenumber || null
    });
  } catch (error) {
    if (error && error.name === "SequelizeUniqueConstraintError") {
      const constraint = error?.parent?.constraint || "";
      if (constraint && constraint.toLowerCase().includes("phonenumber")) {
        return res.status(409).json({ error: "Phone number already registered." });
      }
      return res.status(409).json({ error: "Unique constraint violation." });
    }
    return res.status(500).json({ error: "Internal server error" });
  }
};



exports.CheckAvailability = async (req, res) => {
  try {
    const { email, phone } = req.body || {};

    if (!email && !phone) {
      return res.status(400).json({ error: "Provide email or phone to check." });
    }

    const normalizePhone = (p) => {
      if (!p) return null;
      const digits = String(p).replace(/\D/g, "");
      return digits.length ? digits : null;
    };
    const normalizedPhone = normalizePhone(phone);

    const checks = [];

    if (email) {
      checks.push(
        BorrowerCustomerDetails.findOne({
          where: { emailid: { [Op.iLike]: email } }
        }).then(r => ({ type: "email", found: !!r }))
      );
    }

    if (normalizedPhone) {
      checks.push(
        BorrowerCustomerDetails.findOne({
          where: sequelizeWhere(
            fn("regexp_replace", fn("COALESCE", col("phonenumber"), ""), "\\D", "", "g"),
            normalizedPhone
          )
        }).then(r => ({ type: "phone", found: !!r }))
      );
    }

    const results = await Promise.all(checks);
    const response = {
      emailExists: false,
      phoneExists: false
    };

    for (const r of results) {
      if (r.type === "email") response.emailExists = r.found;
      if (r.type === "phone") response.phoneExists = r.found;
    }

    return res.status(200).json(response);
  } catch (error) {
    console.error("CheckAvailability error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};


/**
 * Helper: normalize phone to digits-only or null
 */
const normalizePhone = (p) => {
  if (!p) return null;
  const digits = String(p).replace(/\D/g, "");
  return digits.length ? digits : null;
};

/**
 * Helper: find user by identifier (email or 10-digit phone)
 * Returns the model instance or null.
 */
const findByIdentifier = async (identifier) => {
  if (!identifier) return null;
  const maybePhone = normalizePhone(identifier);
  if (maybePhone && maybePhone.length === 10) {
    // find by phone after stripping non-digits from DB column
    return BorrowerCustomerDetails.findOne({
      where: sequelizeWhere(
        fn("regexp_replace", fn("COALESCE", col("phonenumber"), ""), "\\D", "", "g"),
        maybePhone
      )
    });
  } else {
    // email (case-insensitive)
    return BorrowerCustomerDetails.findOne({
      where: { emailid: { [Op.iLike]: identifier } }
    });
  }
};


exports.forgotResetPassword = async (req, res) => {
  try {
    const { identifier, password } = req.body || {};
    if (!identifier || !password) {
      return res.status(400).json({ error: "identifier and password are required." });
    }

    const user = await findByIdentifier(identifier);
    if (!user) {
      return res.status(404).json({ error: "User not found." });
    }

    const SALT_ROUNDS = 10;
    const newHash = await bcrypt.hash(password, SALT_ROUNDS);
    const modelAttrs = BorrowerCustomerDetails.rawAttributes || BorrowerCustomerDetails.modelRawAttributes || {};
    const attrKeyMap = Object.keys(modelAttrs).reduce((acc, k) => { acc[k.toLowerCase()] = k; return acc; }, {});
    const passwordField = attrKeyMap["password"] || attrKeyMap["passwd"] || attrKeyMap["pwd"] || "Password";

    user.set(passwordField, newHash);
    await user.save();

    return res.status(200).json({ message: "Password reset successful." });
  } catch (error) {
    console.error("forgotResetPassword error:", error);
    return res.status(500).json({ error: "Internal server error." });
  }
};


exports.LoginWithPhone = async (req, res) => {
  try {
    const { phone, password } = req.body || {};

    if (!phone || !password) {
      return res.status(400).json({ error: "Phone and password are required." });
    }

    const normalizePhone = (p) => {
      const digits = String(p).replace(/\D/g, "");
      return digits.length ? digits : null;
    };
    const normalizedPhone = normalizePhone(phone);

    if (!normalizedPhone) {
      return res.status(400).json({ error: "Invalid phone number format." });
    }

    const borrower = await BorrowerCustomerDetails.findOne({
      where: sequelizeWhere(
        fn(
          "regexp_replace",
          fn("COALESCE", col("phonenumber"), ""),
          "\\D",
          "",
          "g"
        ),
        normalizedPhone
      ),
    });

    if (!borrower) {
      return res.status(404).json({ error: "Account not found. Please register first." });
    }

    const passwordMatch = await bcrypt.compare(password, borrower.Password || borrower.password);
    if (!passwordMatch) {
      return res.status(401).json({ error: "Incorrect password." });
    }

    const token = jwt.sign(
      {
        id: borrower.Customer_ID || borrower.customer_id,
        phone: borrower.Phonenumber || borrower.phonenumber,
        email: borrower.EmailID || borrower.emailid,
      },
      process.env.JWT_SECRET || "your_jwt_secret",
      { expiresIn: "7d" }
    );

    return res.status(200).json({
      message: "Login successful",
      token, 
      Customer: {
        Customer_ID: borrower.Customer_ID,
        Fullname: borrower.Fullname,
        Dateofbirth: borrower.Dateofbirth,
        EmailID: borrower.EmailID,
        Pancard: borrower.Pancard,
        Address: borrower.Address,
        Pincode: borrower.Pincode,
        Employment_type: borrower.Employment_type,
        Employment_details: borrower.Employment_details,
        Phonenumber: borrower.Phonenumber,
      },
    });
    
  } catch (error) {
    console.error("LoginWithPhone error:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};


exports.completecustomerregistartion = async (req, res) => {
  try {
    const {
      customerphone,
      dateofbirth,
      pancard,
      address,
      pincode,
      employment_type,
      employment_details
    } = req.body;

    if (!customerphone) {
      return res.status(400).json({ error: "customerphone is required." });
    }

    const customer = await BorrowerCustomerDetails.findOne({
      where: { Phonenumber: customerphone }
    });

    if (!customer) {
      return res.status(404).json({ error: "Customer not found." });
    }

    // Check if PAN card already exists for another customer
    if (pancard !== undefined && pancard !== customer.Pancard) {
      const existingPan = await BorrowerCustomerDetails.findOne({
        where: { 
          Pancard: pancard,
          Customer_ID: { [Op.ne]: customer.Customer_ID }
        }
      });
      
      if (existingPan) {
        return res.status(409).json({ error: "PAN card already registered with another account." });
      }
    }

    // update only provided fields
    if (dateofbirth !== undefined) customer.Dateofbirth = dateofbirth;
    if (pancard !== undefined) customer.Pancard = pancard;
    if (address !== undefined) customer.Address = address;
    if (pincode !== undefined) customer.Pincode = pincode;
    if (employment_type !== undefined) customer.Employment_type = employment_type;
    if (employment_details !== undefined) {
      customer.Employment_details = JSON.stringify(employment_details);
    }
    customer.Updated_at = new Date();

    await customer.save();

    return res.status(200).json({
      message: "Customer details updated successfully.",
      updatedCustomer: {
        customer_id: customer.Customer_ID,
        fullname: customer.Fullname,
        dateofbirth: customer.Dateofbirth,
        pancard: customer.Pancard,
        address: customer.Address,
        pincode: customer.Pincode,
        employment_type: customer.Employment_type,
        employment_details: JSON.parse(customer.Employment_details || "{}"),
        phonenumber: customer.Phonenumber
      }
    });
  } catch (error) {
    console.error("Unable to update customer registration:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};


exports.GetCustomerDetails = async (req, res) => {
  try {
    const { phonenumber } = req.query;

    if (!phonenumber) {
      return res.status(400).json({ ok: false, message: "Phone number is required" });
    }

    const customer = await BorrowerCustomerDetails.findOne({
      where: { phonenumber },
      attributes: {
        exclude: ["password"] 
      }
    });

    if (!customer) {
      return res.status(404).json({ ok: false, message: "Customer not found" });
    }

    return res.json({ ok: true, data: customer });
  } catch (error) {
    console.error("Error fetching customer details:", error);
    return res.status(500).json({ ok: false, message: "Internal server error" });
  }
};