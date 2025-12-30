const Payment = require("../Model/Payment");
const { Op } = require("sequelize");

// Helper to calculate date ranges
const getDateRange = (range) => {
  const now = new Date();
  let from;

  switch (range) {
    case "today":
      from = new Date();
      from.setHours(0, 0, 0, 0);
      break;
    case "3days":
      from = new Date();
      from.setDate(from.getDate() - 3);
      break;
    case "1week":
      from = new Date();
      from.setDate(from.getDate() - 7);
      break;
    case "10days":
      from = new Date();
      from.setDate(from.getDate() - 10);
      break;
    case "1month":
      from = new Date();
      from.setMonth(from.getMonth() - 1);
      break;
    case "1year":
      from = new Date();
      from.setFullYear(from.getFullYear() - 1);
      break;
    default:
      from = null;
  }

  return from ? { [Op.between]: [from, new Date()] } : null;
};

// Analyze captured payments by loan_type
exports.analyzeCapturedPayments = async (req, res) => {
  try {
    const { range, from, to } = req.query;

    // Base filter: only captured payments
    const where = { captured: true };

    // Apply date filters
    if (range) {
      const dateRange = getDateRange(range);
      if (dateRange) where.created_at = dateRange;
    } else if (from && to) {
      where.created_at = { [Op.between]: [new Date(from), new Date(to)] };
    }

    // Group by loan_type
    const groupedData = await Payment.findAll({
      attributes: [
        "loan_type",
        [Payment.sequelize.fn("SUM", Payment.sequelize.col("amount")), "total_amount"],
        [Payment.sequelize.fn("COUNT", Payment.sequelize.col("id")), "total_applications"],
      ],
      where,
      group: ["loan_type"],
      order: [[Payment.sequelize.fn("SUM", Payment.sequelize.col("amount")), "DESC"]],
      raw: true,
    });

    // Calculate grand totals
    const totalSummary = groupedData.reduce(
      (acc, row) => {
        acc.total_amount += parseFloat(row.total_amount || 0);
        acc.total_applications += parseInt(row.total_applications || 0);
        return acc;
      },
      { total_amount: 0, total_applications: 0 }
    );

    // Total captured enquiries (all rows, ignoring loan_type grouping)
    const totalEnquiries = await Payment.count({ where });

    return res.status(200).json({
      summary: totalSummary,
      total_enquiries: totalEnquiries,
      breakdown: groupedData,
    });
  } catch (error) {
    console.error("Error analyzing captured payments:", error);
    return res.status(500).json({ message: "Internal Server Error" });
  }
};
