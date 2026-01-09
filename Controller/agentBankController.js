const AgentBankDetail = require("../Model/AgentBankDetail");
const AgentRegistration = require("../Model/Agent");
const { passbookSignedUploadUrl, passbookSignedDownloadUrl } = require("../utils/GCP/passbookurlgeneration");
const crypto = require("crypto");

// Get signed URL for passbook upload
const getPassbookUploadUrl = async (req, res) => {
  try {
    const email = req.agent?.email;
    if (!email) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const agent = await AgentRegistration.findOne({ where: { email } });
    if (!agent) {
      return res.status(404).json({ error: "Agent not found" });
    }

    const { uploadUrl, publicUrl, filename } = await passbookSignedUploadUrl(agent.id);

    res.json({
      uploadUrl,
      publicUrl,
      filename,
    });
  } catch (error) {
    console.error("getPassbookUploadUrl error:", error);
    res.status(500).json({ error: error.message });
  }
};

// Submit bank details
const submitBankDetails = async (req, res) => {
  try {
    const email = req.agent?.email;
    if (!email) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const agent = await AgentRegistration.findOne({ where: { email } });
    if (!agent) {
      return res.status(404).json({ error: "Agent not found" });
    }

    const {
      account_holder_name,
      account_number,
      ifsc_code,
      bank_name,
      account_type,
      passbook_url,
      notes,
    } = req.body;

    // Validate required fields
    if (!account_holder_name || !account_number || !ifsc_code || !bank_name || !passbook_url) {
      return res.status(400).json({ error: "All fields are required" });
    }

    // Check if bank details already exist
    const existing = await AgentBankDetail.findOne({ where: { agent_id: agent.id } });

    if (existing) {
      // Update existing
      await existing.update({
        account_holder_name,
        account_number,
        ifsc_code,
        bank_name,
        account_type: account_type || 'savings',
        passbook_url,
        notes,
        verified: false, // Reset verification on update
        updated_at: new Date(),
      });

      return res.json({
        success: true,
        message: "Bank details updated successfully",
        bankDetails: existing,
      });
    } else {
      // Create new
      const bankDetails = await AgentBankDetail.create({
        agent_id: agent.id,
        account_holder_name,
        account_number,
        ifsc_code,
        bank_name,
        account_type: account_type || 'savings',
        passbook_url,
        notes,
        verified: false,
        created_at: new Date(),
        updated_at: new Date(),
      });

      return res.status(201).json({
        success: true,
        message: "Bank details submitted successfully",
        bankDetails,
      });
    }
  } catch (error) {
    console.error("submitBankDetails error:", error);
    res.status(500).json({ error: error.message });
  }
};

// Get agent's bank details
const getBankDetails = async (req, res) => {
  try {
    const email = req.agent?.email;
    if (!email) {
      return res.status(401).json({ error: "Authentication required" });
    }

    const agent = await AgentRegistration.findOne({ where: { email } });
    if (!agent) {
      return res.status(404).json({ error: "Agent not found" });
    }

    const bankDetails = await AgentBankDetail.findOne({
      where: { agent_id: agent.id },
    });

    if (!bankDetails) {
      return res.status(404).json({ error: "Bank details not found" });
    }

    res.json({ bankDetails });
  } catch (error) {
    console.error("getBankDetails error:", error);
    res.status(500).json({ error: error.message });
  }
};

// Admin: Get all bank details
const getAllBankDetails = async (req, res) => {
  try {
    const { verified, limit = 50, offset = 0 } = req.query;

    const where = {};
    if (verified !== undefined) {
      where.verified = verified === 'true';
    }

    const { count, rows } = await AgentBankDetail.findAndCountAll({
      where,
      include: [
        {
          model: AgentRegistration,
          as: 'agent',
          attributes: ['id', 'full_name', 'email', 'guide_code', 'phone'],
        },
      ],
      order: [['created_at', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    // Generate signed URLs for passbook viewing
    const bankDetailsWithSignedUrls = await Promise.all(
      rows.map(async (detail) => {
        const detailJson = detail.toJSON();
        if (detailJson.passbook_url) {
          try {
            detailJson.passbook_signed_url = await passbookSignedDownloadUrl(detailJson.passbook_url);
          } catch (err) {
            console.error('Error generating signed URL:', err);
            detailJson.passbook_signed_url = null;
          }
        }
        return detailJson;
      })
    );

    res.json({
      bankDetails: bankDetailsWithSignedUrls,
      pagination: {
        total: count,
        limit: parseInt(limit),
        offset: parseInt(offset),
      },
    });
  } catch (error) {
    console.error("getAllBankDetails error:", error);
    res.status(500).json({ error: error.message });
  }
};

// Admin: Verify bank details
const verifyBankDetails = async (req, res) => {
  try {
    const { id } = req.params;
    const { verified, notes } = req.body;

    const bankDetails = await AgentBankDetail.findByPk(id);
    if (!bankDetails) {
      return res.status(404).json({ error: "Bank details not found" });
    }

    await bankDetails.update({
      verified,
      verified_at: verified ? new Date() : null,
      notes: notes || bankDetails.notes,
      updated_at: new Date(),
    });

    res.json({
      success: true,
      message: `Bank details ${verified ? 'verified' : 'rejected'} successfully`,
      bankDetails,
    });
  } catch (error) {
    console.error("verifyBankDetails error:", error);
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  getPassbookUploadUrl,
  submitBankDetails,
  getBankDetails,
  getAllBankDetails,
  verifyBankDetails,
};
