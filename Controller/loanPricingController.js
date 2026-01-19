const LoanPricingListing = require("../Model/LoanPricingListing");

// Get all loan pricing
exports.getAllLoanPricing = async (req, res) => {
  try {
    const pricing = await LoanPricingListing.findAll();
    res.json(pricing);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch pricing" });
  }
};

// Get loan pricing by ID
exports.getLoanPricingById = async (req, res) => {
  try {
    const pricing = await LoanPricingListing.findByPk(req.params.id);
    if (!pricing) return res.status(404).json({ error: "Pricing not found" });
    res.json(pricing);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to fetch pricing" });
  }
};

// Update loan pricing
exports.updateLoanPricing = async (req, res) => {
  try {
    const { loan_id, name, mrp, referral, gst, base_price } = req.body;
    const pricing = await LoanPricingListing.findByPk(req.params.id);

    if (!pricing) return res.status(404).json({ error: "Pricing not found" });

    await pricing.update({
      loan_id,
      name,
      mrp,
      referral,
      gst,
      base_price,
    });

    res.json(pricing);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Failed to update pricing" });
  }
};