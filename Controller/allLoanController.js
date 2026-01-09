const PersonalLoan = require('../Model/PersonalLoan');
const HomeLoan = require('../Model/HomeLoan');
const BusinessLoan = require('../Model/BusinessLoan');
const GoldLoan = require('../Model/GoldLoan');
const EducationLoan = require('../Model/EducationLoan');
const VehicleLoan = require('../Model/VehicleLoan');
const InsuranceLoan = require('../Model/InsuranceLoan');
const LoanBankAssignment = require("../Model/LoanBankAssignment");
const BankDetails = require("../Model/BankDetails");
const sequelize = require("../config/db");
const Payment = require("../Model/Payment");
const { updateLoanStatus: triggerCommission } = require('./referralController');
const tableMappings = {
  personal_loans: PersonalLoan,
  home_loans: HomeLoan,
  business_loans: BusinessLoan,
  gold_loans: GoldLoan,
  education_loans: EducationLoan,
  vehicle_loans: VehicleLoan,
  insurance_loans: InsuranceLoan,
};
const getLoansByTable = async (req, res) => {
  try {
    const { table, page = 1, limit = 10 } = req.query;

    if (!table) {
      return res
        .status(400)
        .json({ success: false, message: "Table name is required" });
    }

    const pageNumber = parseInt(page);
    const pageSize = parseInt(limit);
    const offset = (pageNumber - 1) * pageSize;

    // ✅ Loan field map
    const loanFieldMap = {
      personal_loans: {
        id: "id",
        fullname: "fullname",
        mobile: "mobile",
        desiredloanamount: "desiredloanamount",
        businessdesiredloanamount: "businessdesiredloanamount",
        createdAt: "created_at",
      },
      business_loans: {
        id: "id",
        fullname: "fullname",
        mobile: "mobile",
        amount: "desiredloanamount",
        createdAt: "created_at",
      },
      home_loans: {
        id: "id",
        fullname: "fullname",
        mobile: "mobile",
        amount: "desiredloanamount",
        createdAt: "created_at",
      },
      vehicle_loans: {
        id: "id",
        fullname: "fullname",
        mobile: "mobile",
        desiredloanamount: "desiredloanamount",
        loanamountrequired: "loanamountrequired",
        createdAt: "createdat",
      },
      education_loans: {
        id: "id",
        fullname: "studentfullname",
        mobile: "mobile",
        amount: "totalloanrequired",
        createdAt: "createdat",
      },
      gold_loans: {
        id: "id",
        fullname: "full_name",
        mobile: "mobile",
        amount: "loan_amount",
        createdAt: "created_at",
      },
      insurance_loans: {
        id: "id",
        fullname: "fullname",
        mobile: "mobile",
        amount: "desiredloanamount",
        createdAt: "created_at",
      },
    };

    const fields = loanFieldMap[table];
    if (!fields) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid loan type" });
    }

    // ✅ Check if table has `payment_status` column
    const columnCheckQuery = `
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = :table AND column_name = 'payment_status';
    `;

    const hasPaymentStatus = await sequelize.query(columnCheckQuery, {
      replacements: { table },
      type: sequelize.QueryTypes.SELECT,
    });

    const paymentFilter =
      hasPaymentStatus.length > 0 ? "WHERE payment_status = 'completed'" : "";

    // ✅ Build SQL dynamically
    let query;
    if (table === "personal_loans") {
      query = `
        SELECT ${fields.id} AS id,
               ${fields.fullname} AS fullname,
               ${fields.mobile} AS mobile,
               COALESCE(NULLIF(${fields.desiredloanamount}, ''), ${fields.businessdesiredloanamount}) AS amount,
               ${fields.createdAt} AS created_at,
               status
        FROM ${table}
        ${paymentFilter}
        ORDER BY ${fields.createdAt} DESC
        LIMIT :limit OFFSET :offset
      `;
    } else if (table === "vehicle_loans") {
      query = `
        SELECT ${fields.id} AS id,
               ${fields.fullname} AS fullname,
               ${fields.mobile} AS mobile,
               COALESCE(NULLIF(${fields.desiredloanamount}, ''), ${fields.loanamountrequired}) AS amount,
               ${fields.createdAt} AS created_at,
               status
        FROM ${table}
        ${paymentFilter}
        ORDER BY ${fields.createdAt} DESC
        LIMIT :limit OFFSET :offset
      `;
    } else {
      query = `
        SELECT ${fields.id} AS id,
               ${fields.fullname} AS fullname,
               ${fields.mobile} AS mobile,
               ${fields.amount} AS amount,
               ${fields.createdAt} AS created_at,
               status
        FROM ${table}
        ${paymentFilter}
        ORDER BY ${fields.createdAt} DESC
        LIMIT :limit OFFSET :offset
      `;
    }

    // ✅ Fetch paginated data
    const data = await sequelize.query(query, {
      replacements: { limit: pageSize, offset },
      type: sequelize.QueryTypes.SELECT,
    });

    // ✅ Count query (respect payment_status filter if available)
    const countQuery = `
      SELECT COUNT(*) AS total 
      FROM ${table} 
      ${paymentFilter}
    `;
    const [{ total }] = await sequelize.query(countQuery, {
      type: sequelize.QueryTypes.SELECT,
    });

    if (!data.length) {
      return res.json({
        success: true,
        message: `No ${
          hasPaymentStatus.length > 0 ? "completed payments" : "records"
        } found in ${table.replace("_", " ")}`,
        data: [],
        total: 0,
        page: pageNumber,
        limit: pageSize,
        totalPages: 0,
      });
    }

    // ✅ Send response
    return res.json({
      success: true,
      data,
      total: total || 0,
      page: pageNumber,
      limit: pageSize,
      totalPages: Math.ceil(total / pageSize),
    });
  } catch (err) {
    console.error("Error fetching data:", err);
    return res
      .status(500)
      .json({ success: false, message: "Server error", error: err.message });
  }
};


const getLoanById = async (req, res) => {
  try {
    const { table, id } = req.params;

    if (!table || !id) {
      return res.status(400).json({ success: false, message: "Table name and ID are required" });
    }

    const model = tableMappings[table];
    if (!model) {
      return res.status(400).json({ success: false, message: "Invalid table name" });
    }

    const loan = await model.findByPk(id);
    if (!loan) {
      return res.status(404).json({ success: false, message: "Loan not found" });
    }

    return res.json({ success: true, data: loan });
  } catch (err) {
    console.error("Error fetching loan by ID:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

// Update loan status (for any loan type)
const updateLoanStatus = async (req, res) => {
  try {
    const { table, id } = req.params;
    const { status, reason } = req.body;

    if (!table || !id || !status) {
      return res
        .status(400)
        .json({ success: false, message: "Table, ID, and status are required" });
    }

    const model = tableMappings[table];
    if (!model) {
      return res.status(400).json({ success: false, message: "Invalid table name" });
    }

    const loan = await model.findByPk(id);
    if (!loan) {
      return res.status(404).json({ success: false, message: "Loan not found" });
    }

    // Update loan status
    loan.status = status;
    if (reason) loan.reason = reason;
    await loan.save();

    // If status is 'disbursed', trigger commission calculation (exclude insurance loans)
    const referralCode = loan.referralcode || loan.guide_code;
    if (status === 'disbursed' && referralCode && table !== 'insurance_loans') {
      try {
        // Get loan amount from the loan data with proper parsing for each type
        let loanAmount = 0;
        
        if (table === 'personal_loans') {
          const amountStr = loan.desiredloanamount || loan.businessdesiredloanamount || '0';
          loanAmount = parseAmountString(amountStr);
        } else if (table === 'business_loans') {
          const amountStr = loan.desiredloanamount || '0';
          loanAmount = parseAmountString(amountStr);
        } else if (table === 'vehicle_loans') {
          const amountStr = loan.desiredloanamount || loan.loanamountrequired || '0';
          loanAmount = parseAmountString(amountStr);
        } else if (table === 'education_loans') {
          const amountStr = loan.totalloanrequired || '0';
          loanAmount = parseAmountString(amountStr);
        } else if (table === 'gold_loans') {
          const amountStr = loan.loan_amount || '0';
          loanAmount = parseAmountString(amountStr);
        } else if (table === 'home_loans') {
          const amountStr = loan.desiredloanamount || '0';
          loanAmount = parseAmountString(amountStr);
        } else {
          loanAmount = parseFloat(loan.desiredloanamount || 0);
        }
        
        // Helper function to parse amount strings
        function parseAmountString(amountStr) {
          if (typeof amountStr === 'string') {
            const str = amountStr.toLowerCase();
            
            // Handle "Below ₹X Lacs" format
            if (str.includes('below') && str.includes('lac')) {
              const match = str.match(/below\s*₹?(\d+)\s*lacs?/i);
              if (match) {
                return parseInt(match[1]) * 100000 * 0.75; // Use 75% of the limit
              }
            }
            
            // Handle "₹X Lacs - ₹Y Lacs" format
            if (str.includes('₹') && str.includes('lac')) {
              const match = str.match(/₹(\d+)\s*lacs?\s*-\s*₹(\d+)\s*lacs?/i);
              if (match) {
                const minAmount = parseInt(match[1]) * 100000;
                const maxAmount = parseInt(match[2]) * 100000;
                return (minAmount + maxAmount) / 2;
              }
            }
            
            // Handle "X-Y Lakh" format
            if (str.includes('lakh')) {
              const match = str.match(/(\d+)(?:-(\d+))?\s*lakh/i);
              if (match) {
                const minAmount = parseInt(match[1]) * 100000;
                const maxAmount = match[2] ? parseInt(match[2]) * 100000 : minAmount;
                return (minAmount + maxAmount) / 2;
              }
            }
            
            // Handle "X-Y Crore" format
            if (str.includes('crore')) {
              const match = str.match(/(\d+)(?:-(\d+))?\s*crore/i);
              if (match) {
                const minAmount = parseInt(match[1]) * 10000000;
                const maxAmount = match[2] ? parseInt(match[2]) * 10000000 : minAmount;
                return (minAmount + maxAmount) / 2;
              }
            }
          }
          return parseFloat(amountStr) || 0;
        }

        // Only process if loan amount is valid
        if (loanAmount > 0) {
          // Trigger commission calculation via existing referral system
          const commissionReq = {
            body: {
              loan_id: id,
              status: 'disbursed',
              loan_amount: loanAmount
            }
          };
          
          const commissionRes = {
            status: (code) => ({ json: (data) => console.log(`Commission response ${code}:`, data) }),
            json: (data) => console.log('Commission result:', data)
          };

          await triggerCommission(commissionReq, commissionRes);
          console.log(`✅ Commission calculated for loan ${id}: ₹${loanAmount} (Referral: ${referralCode})`);
        } else {
          console.log(`⚠️ Invalid loan amount for commission: ${loanAmount}`);
        }
      } catch (commissionError) {
        console.error('❌ Commission calculation error:', commissionError);
        // Don't fail the main request if commission fails
      }
    } else if (status === 'disbursed' && !referralCode) {
      console.log(`ℹ️ Loan ${id} disbursed without referral - no commission calculated`);
    } else if (status === 'disbursed' && table === 'insurance_loans') {
      console.log(`ℹ️ Insurance loan ${id} disbursed - no commission for insurance loans`);
    }

    return res.json({ success: true, message: "Status updated successfully", data: loan });
  } catch (err) {
    console.error("Error updating loan status:", err);
    return res.status(500).json({ success: false, message: "Failed to update loan status" });
  }
};
const assignLoanToBank = async (req, res) => {
  try {
    const { table, id } = req.params; 
    const { bankIds } = req.body;   

    if (!table || !id || !bankIds || !Array.isArray(bankIds)) {
      return res.status(400).json({
        success: false,
        message: "Table, loan ID, and bankIds (array) are required",
      });
    }

    const model = tableMappings[table];
    if (!model) {
      return res.status(400).json({ success: false, message: "Invalid loan type" });
    }

    const loan = await model.findByPk(id);
    if (!loan) {
      return res.status(404).json({ success: false, message: "Loan not found" });
    }

    // ✅ Check existing assignments for this loan
    const existingAssignments = await LoanBankAssignment.findAll({
      where: { loan_id: id, loan_type: table },
    });

    const alreadyAssignedBankIds = existingAssignments.map(a => a.bank_id);

    // ✅ Filter out already assigned banks
    const newBankIds = bankIds.filter(bankId => !alreadyAssignedBankIds.includes(bankId));

    if (newBankIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: "This loan is already assigned to all selected banks",
      });
    }

    // ✅ Fetch bank details (bankname + ifsccode)
    const banks = await BankDetails.findAll({
      where: { bank_id: newBankIds },
      attributes: ["bank_id", "bankname", "ifsccode"],
    });

    if (banks.length === 0) {
      return res.status(404).json({ success: false, message: "No bank details found" });
    }

    // ✅ Create assignments with bankname & ifsccode
    const assignments = banks.map(b => ({
      loan_id: id,
      loan_type: table,
      bank_id: b.bank_id,
      bank_name: b.bankname,
      ifsc_code: b.ifsccode,
      bank_status: "pending", // default
    }));

    await LoanBankAssignment.bulkCreate(assignments);

    res.json({
      success: true,
      message: `${assignments.length} new bank(s) assigned successfully`,
      assignedBanks: assignments.map(a => ({
        bank_id: a.bank_id,
        bank_name: a.bank_name,
        ifsc_code: a.ifsc_code,
        bank_status: a.bank_status,
      })),
      skipped: alreadyAssignedBankIds.length > 0 ? alreadyAssignedBankIds : [],
    });
  } catch (error) {
    console.error("Error assigning loan:", error);
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

const assignManualBankToLoan = async (req, res) => {
  try {
    const { table, id } = req.params;
    const { manualBankDetails } = req.body;

    if (!table || !id || !manualBankDetails) {
      return res.status(400).json({
        success: false,
        message: "Table, loan ID, and manualBankDetails are required",
      });
    }

    const { bank_name, ifsc_code, branch, account_number } = manualBankDetails;

    if (!bank_name || !ifsc_code || !branch) {
      return res.status(400).json({
        success: false,
        message: "Bank name, IFSC code, and branch are required",
      });
    }

    const model = tableMappings[table];
    if (!model) {
      return res.status(400).json({ success: false, message: "Invalid loan type" });
    }

    const loan = await model.findByPk(id);
    if (!loan) {
      return res.status(404).json({ success: false, message: "Loan not found" });
    }

    // Create manual bank assignment
    const assignment = await LoanBankAssignment.create({
      loan_id: id,
      loan_type: table,
      bank_id: null, // No bank_id for manual entries
      bank_status: "pending",
      is_manual_entry: true,
      manual_bank_name: bank_name,
      manual_ifsc_code: ifsc_code,
      manual_branch: branch,
      manual_account_number: account_number || null,
    });

    res.json({
      success: true,
      message: "Manual bank details assigned successfully",
      assignment: {
        id: assignment.id,
        bank_name: assignment.manual_bank_name,
        ifsc_code: assignment.manual_ifsc_code,
        branch: assignment.manual_branch,
        account_number: assignment.manual_account_number,
        bank_status: assignment.bank_status,
        is_manual_entry: assignment.is_manual_entry,
      },
    });
  } catch (error) {
    console.error("Error assigning manual bank:", error);
    res.status(500).json({ success: false, message: "Server error", error: error.message });
  }
};

const getBankDashboardStats = async (req, res) => {
  try {
    const { bank_id } = req.params; 

    const whereCondition = {};
    if (bank_id) whereCondition.bank_id = bank_id;

    const assignments = await LoanBankAssignment.findAll({
      where: whereCondition,
      attributes: ["loan_type", "bank_status"],
    });

    if (assignments.length === 0) {
      return res.status(200).json({
        success: true,
        message: "No loan assignments found",
        total_loans: 0,
        loan_type_summary: [],
        status_summary: {
          pending: 0,
          approved: 0,
          rejected: 0,
        },
      });
    }

    // 🔹 Initialize counters
    const statusCounts = { pending: 0, approved: 0, rejected: 0 };
    const typeCounts = {};

    // 🔹 Loop through assignments and count
    assignments.forEach((a) => {
      // Count statuses
      if (statusCounts[a.bank_status] !== undefined) {
        statusCounts[a.bank_status]++;
      }

      // Count loan types
      if (!typeCounts[a.loan_type]) {
        typeCounts[a.loan_type] = { total: 0, pending: 0, approved: 0, rejected: 0 };
      }
      typeCounts[a.loan_type].total++;
      typeCounts[a.loan_type][a.bank_status]++;
    });

    // 🔹 Convert typeCounts to array for frontend
    const loanTypeSummary = Object.entries(typeCounts).map(([type, counts]) => ({
      loan_type: type,
      total: counts.total,
      pending: counts.pending,
      approved: counts.approved,
      rejected: counts.rejected,
    }));

    res.status(200).json({
      success: true,
      message: "Dashboard statistics fetched successfully",
      total_loans: assignments.length,
      status_summary: statusCounts,
      loan_type_summary: loanTypeSummary,
    });
  } catch (error) {
    console.error("Error fetching dashboard stats:", error);
    res.status(500).json({
      success: false,
      message: "Server error while fetching dashboard stats",
      error: error.message,
    });
  }
};


const getAllLoansByMobile = async (req, res) => {
  try {
    const { mobile } = req.params;

    if (!mobile) {
      return res.status(400).json({ success: false, message: "Mobile number is required" });
    }

    const allLoans = [];

    // Field mappings for each loan type
    const fieldMappings = {
      personal_loans: { name: 'fullname', amount: ['desiredloanamount', 'businessdesiredloanamount'], createdAt: 'created_at' },
      home_loans: { name: 'fullname', amount: 'desiredloanamount', createdAt: 'created_at' },
      business_loans: { name: 'fullname', amount: 'desiredloanamount', createdAt: 'created_at' },
      gold_loans: { name: 'full_name', amount: 'loan_amount', createdAt: 'created_at' },
      education_loans: { name: 'studentfullname', amount: 'totalloanrequired', createdAt: 'createdat' },
      vehicle_loans: { name: 'fullname', amount: ['desiredloanamount', 'loanamountrequired'], createdAt: 'createdat' },
      insurance_loans: { name: 'fullname', amount: 'desiredloanamount', createdAt: 'created_at' }
    };

    // Fetch from all loan types
    for (const [tableName, model] of Object.entries(tableMappings)) {
      const loans = await model.findAll({
        where: { mobile }
      });

      const mapping = fieldMappings[tableName];

      // Extract only required fields
      loans.forEach(loan => {
        const loanData = loan.toJSON();
        
        // Get amount (handle multiple possible fields)
        let amount = '';
        if (Array.isArray(mapping.amount)) {
          amount = mapping.amount.map(field => loanData[field]).find(val => val) || '';
        } else {
          amount = loanData[mapping.amount] || '';
        }

        allLoans.push({
          id: loanData.id,
          name: loanData[mapping.name] || '',
          mobile: loanData.mobile,
          amount: amount,
          status: loanData.status,
          loan_type: tableName,
          created_at: loanData[mapping.createdAt]
        });
      });
    }

    if (allLoans.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No loans found for this mobile number"
      });
    }

    return res.json({
      success: true,
      message: "Loans fetched successfully",
      total: allLoans.length,
      data: allLoans
    });
  } catch (err) {
    console.error("Error fetching loans by mobile:", err);
    return res.status(500).json({ success: false, message: "Server error", error: err.message });
  }
};

const getLoanByIdAndType = async (req, res) => {
  try {
    const { id, loan_type } = req.params;

    if (!id || !loan_type) {
      return res.status(400).json({ success: false, message: "ID and loan_type are required" });
    }

    const model = tableMappings[loan_type];
    if (!model) {
      return res.status(400).json({ success: false, message: "Invalid loan type" });
    }

    const loan = await model.findByPk(id);
    if (!loan) {
      return res.status(404).json({ success: false, message: "Loan not found" });
    }

    return res.json({
      success: true,
      message: "Loan fetched successfully",
      data: { ...loan.toJSON(), loan_type }
    });
  } catch (err) {
    console.error("Error fetching loan by ID:", err);
    return res.status(500).json({ success: false, message: "Server error", error: err.message });
  }
};

module.exports = {
  getLoansByTable,
  getLoanById,
  updateLoanStatus,
  assignLoanToBank,
  assignManualBankToLoan,
  getBankDashboardStats,
  getAllLoansByMobile,
  getLoanByIdAndType
};
