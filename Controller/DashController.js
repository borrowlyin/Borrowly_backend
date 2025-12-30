const PersonalLoan = require('../Model/PersonalLoan');
const HomeLoan = require('../Model/HomeLoan');
const BusinessLoan = require('../Model/BusinessLoan');
const GoldLoan = require('../Model/GoldLoan');
const EducationLoan = require('../Model/EducationLoan');
const VehicleLoan = require('../Model/VehicleLoan');
const InsuranceLoan = require('../Model/InsuranceLoan');
const ContactUs = require("../Model/ContactUs");

const tableMappings = {
  personal_loans: PersonalLoan,
  home_loans: HomeLoan,
  business_loans: BusinessLoan,
  gold_loans: GoldLoan,
  education_loans: EducationLoan,
  vehicle_loans: VehicleLoan,
  insurance_loans: InsuranceLoan,
};

const getDashboardData = async (req, res) => {
  try {
    const statusTypes = ["pending", "approved", "rejected", "cancelled"];
    let totalApplicants = 0;
    const overallStatusCounts = {
      pending: 0,
      approved: 0,
      rejected: 0,
      cancelled: 0,
    };

    const loans = {};

    // ✅ Loop through each loan table
    for (const [tableName, model] of Object.entries(tableMappings)) {
      let total = 0;
      let statusCounts = {};

      // ✅ Check if model has "payment_status" field
      const hasPaymentStatus = model.rawAttributes.hasOwnProperty("payment_status");

      if (hasPaymentStatus) {
        // Only count completed payments
        total = await model.count({ where: { payment_status: "completed" } });

        for (const status of statusTypes) {
          const count = await model.count({ where: { status, payment_status: "completed" } });
          statusCounts[status] = count;
          overallStatusCounts[status] += count;
        }
      } else {
        // No payment_status → count all
        total = await model.count();

        for (const status of statusTypes) {
          const count = await model.count({ where: { status } });
          statusCounts[status] = count;
          overallStatusCounts[status] += count;
        }
      }

      totalApplicants += total;

      loans[tableName] = {
        totalApplicants: total,
        statusCounts,
        filteredByPaymentStatus: hasPaymentStatus, // 👀 for clarity
      };
    }

    // ✅ Total contacted users
    const totalContactedCandidates = await ContactUs.count();

    return res.json({
      success: true,
      totalApplicants,
      overallStatusCounts,
      loans,
      totalContactedCandidates,
    });
  } catch (err) {
    console.error("Error fetching dashboard data:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

module.exports = {
  getDashboardData,
};
