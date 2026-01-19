const LoanBankAssignment = require("../Model/LoanBankAssignment");
const sequelize = require("../config/db");
const BankDetails = require("../Model/BankDetails");

exports.getAssignedLoansForBank = async (req, res) => {
  try {
    const { bank_id, loan_type } = req.params;
    const { page = 1, limit = 50 } = req.query;

    if (!bank_id || !loan_type) {
      return res.status(400).json({
        success: false,
        message: "Bank ID and loan type are required",
      });
    }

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

    const fields = loanFieldMap[loan_type];
    if (!fields) {
      return res.status(400).json({
        success: false,
        message: "Invalid loan type",
      });
    }

    // ✅ Fetch assigned loans
    const assignments = await LoanBankAssignment.findAll({
      where: { bank_id, loan_type },
      offset: (page - 1) * limit,
      limit: parseInt(limit),
      order: [["assigned_at", "DESC"]],
    });

    if (!assignments.length) {
      return res.status(200).json({
        success: true,
        data: [],
        page: parseInt(page),
        limit: parseInt(limit),
        total: 0,
      });
    }

    const results = [];

    for (const record of assignments) {
      let query;

      // ✅ Personal loans: pick desiredloanamount or businessdesiredloanamount
      if (loan_type === "personal_loans") {
        query = `
          SELECT ${fields.id} AS id,
                 ${fields.fullname} AS fullname,
                 ${fields.mobile} AS mobile,
                 COALESCE(NULLIF(${fields.desiredloanamount}, ''), ${fields.businessdesiredloanamount}) AS amount,
                 ${fields.createdAt} AS created_at
          FROM ${record.loan_type}
          WHERE id = :loan_id
        `;
      }
      else if (loan_type === "vehicle_loans") {
        query = `
          SELECT ${fields.id} AS id,
                 ${fields.fullname} AS fullname,
                 ${fields.mobile} AS mobile,
                 COALESCE(NULLIF(${fields.desiredloanamount}, ''), ${fields.loanamountrequired}) AS amount,
                 ${fields.createdAt} AS created_at
          FROM ${record.loan_type}
          WHERE id = :loan_id
        `;
      }
      // ✅ All other loan types
      else {
        query = `
          SELECT ${fields.id} AS id,
                 ${fields.fullname} AS fullname,
                 ${fields.mobile} AS mobile,
                 ${fields.amount} AS amount,
                 ${fields.createdAt} AS created_at
          FROM ${record.loan_type}
          WHERE id = :loan_id
        `;
      }

      const [loanDetails] = await sequelize.query(query, {
        replacements: { loan_id: record.loan_id },
        type: sequelize.QueryTypes.SELECT,
      });

      if (loanDetails) {
        results.push({
          id: loanDetails.id,
          fullname: loanDetails.fullname,
          mobile: loanDetails.mobile,
          amount: loanDetails.amount,
          created_at: loanDetails.created_at,
          loan_type: record.loan_type,
          bank_status: record.bank_status,
          assignment_id: record.id,
        });
      }
    }

    const total = await LoanBankAssignment.count({
      where: { bank_id, loan_type },
    });

    res.status(200).json({
      success: true,
      message: "Assigned loans fetched successfully",
      data: results,
      page: parseInt(page),
      limit: parseInt(limit),
      total,
    });
  } catch (err) {
    console.error("Error fetching assigned loans:", err);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: err.message,
    });
  }
};


exports.getLoanStatuses = async (req, res) => {
  try {
    const { loan_id, loan_type } = req.params;

    if (!loan_id || !loan_type) {
      return res.status(400).json({
        success: false,
        message: "loan_id and loan_type are required",
      });
    }

    // Fetch all assignments for the given loan
    const assignments = await LoanBankAssignment.findAll({
      where: { loan_id, loan_type },
    });

    if (!assignments.length) {
      return res.status(200).json({
        success: true,
        message: "No banks assigned for this loan",
        data: [],
      });
    }

    const results = [];

    for (const record of assignments) {
      let bankDetails = null;
      
      if (record.is_manual_entry) {
        // Manual bank entry
        bankDetails = {
          bankname: record.manual_bank_name,
          ifsccode: record.manual_ifsc_code,
          branchname: record.manual_branch,
        };
      } else {
        // Fetch bank details from BankDetails table
        bankDetails = await BankDetails.findOne({
          where: { bank_id: record.bank_id },
          attributes: ["bankname", "ifsccode", "branchname"],
        });
      }

      results.push({
        assignment_id: record.id,
        loan_id: record.loan_id,
        loan_type: record.loan_type,
        bank_id: record.bank_id,
        bank_name: bankDetails?.bankname || "N/A",
        ifsccode: bankDetails?.ifsccode || "N/A",
        branchname: bankDetails?.branchname || "N/A",
        bank_status: record.bank_status,
        rejection_reason: record.rejection_reason || "N/A",
        assigned_at: record.assigned_at,
        is_manual_entry: record.is_manual_entry,
        manual_bank_name: record.manual_bank_name,
        manual_ifsc_code: record.manual_ifsc_code,
        manual_branch: record.manual_branch,
      });
    }

    res.status(200).json({
      success: true,
      message: "Loan statuses fetched successfully",
      data: results,
    });
  } catch (err) {
    console.error("Error fetching loan statuses:", err);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: err.message,
    });
  }
};


exports.updateLoanStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { bank_status, rejection_reason } = req.body;

    // Validate input
    if (!["pending", "approved", "rejected"].includes(bank_status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status value (must be 'pending', 'approved', or 'rejected')",
      });
    }
    if (bank_status === "rejected" && !rejection_reason) {
      return res.status(400).json({
        success: false,
        message: "Rejection reason is required when loan status is 'rejected'",
      });
    }

    const assignment = await LoanBankAssignment.findByPk(id);

    if (!assignment) {
      return res.status(404).json({
        success: false,
        message: "Loan assignment not found",
      });
    }

    await assignment.update({
      bank_status,
      rejection_reason: bank_status === "rejected" ? rejection_reason : null,
    });

    res.status(200).json({
      success: true,
      message: `Loan assignment (ID: ${id}) updated to '${bank_status}' successfully`,
    });

  } catch (err) {
    console.error("Error updating loan status:", err);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: err.message,
    });
  }
};
exports.getBankDashboardStats = async (req, res) => {
  try {
    const { bank_id } = req.params;

    if (!bank_id) {
      return res.status(400).json({
        success: false,
        message: "Bank ID is required",
      });
    }

    // ✅ All supported loan types
    const loanTypes = [
      "personal_loans",
      "business_loans",
      "home_loans",
      "vehicle_loans",
      "education_loans",
      "gold_loans",
      "insurance_loans",
    ];

    const stats = {};
    let totalSummary = { total: 0, pending: 0, approved: 0, rejected: 0 };

    for (const type of loanTypes) {
      const total = await LoanBankAssignment.count({
        where: { bank_id, loan_type: type },
      });

      const pending = await LoanBankAssignment.count({
        where: { bank_id, loan_type: type, bank_status: "pending" },
      });

      const approved = await LoanBankAssignment.count({
        where: { bank_id, loan_type: type, bank_status: "approved" },
      });

      const rejected = await LoanBankAssignment.count({
        where: { bank_id, loan_type: type, bank_status: "rejected" },
      });

      stats[type] = { total, pending, approved, rejected };

      // 🧮 Add to combined totals
      totalSummary.total += total;
      totalSummary.pending += pending;
      totalSummary.approved += approved;
      totalSummary.rejected += rejected;
    }

    res.status(200).json({
      success: true,
      message: "Bank dashboard statistics fetched successfully",
      data: {
        per_loan_type: stats,
        overall_summary: totalSummary,
      },
    });
  } catch (err) {
    console.error("Error fetching bank dashboard stats:", err);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: err.message,
    });
  }
};