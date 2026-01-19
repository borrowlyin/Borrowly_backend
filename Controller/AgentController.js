const crypto = require("crypto");
const { Op } = require("sequelize");
const sequelize = require("../config/db");
const { generateSignedUploadUrl } = require("../utils/GCP/UploadURLgeneration");
const AgentRegistration = require("../Model/Agent");
const AgentSubscription = require("../Model/AgentSubscription");
const TrainingSeason = require("../Model/TrainingSeason");
const TrainingVideo = require("../Model/TrainingVideo");
const AgentVideoProgress = require("../Model/AgentVideoProgress");
const {
  generateGuideCode,
  detectIdType,
} = require("../utils/Helder/agentHelpers");
const { transferAgentFiles } = require("../utils/GCP/UploadURLgeneration");
const OtpChangeRequest = require("../Model/OtpRequestModel");
const OtpMailTemplate = require("../utils/MailTemplets/OtpMailtemplete");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const agentApprovalTemplate = require("../utils/MailTemplets/agentApprovalTemplate");

const transporter = require("../config/mailer");
const OtpMailtemplete = require("../utils/MailTemplets/OtpMailtemplete");

// Helper function to calculate course completion
const calculateCourseCompletion = async (agentId, subscriptionPlan) => {
  if (!subscriptionPlan) {
    return {
      subscription_plan: null,
      package_type: null,
      total_required_videos: 0,
      completed_videos: 0,
      progress: 0,
      isCourseCompleted: false,
    };
  }

  const packageType = subscriptionPlan.toLowerCase();

  try {
    const [totalResult] = await sequelize.query(`
      SELECT COUNT(*) as count 
      FROM training_videos
      WHERE package_type = :packageType
    `, {
      replacements: { packageType },
      type: sequelize.QueryTypes.SELECT,
    });

    const totalRequiredVideos = parseInt(totalResult.count);

    const [completedResult] = await sequelize.query(`
      SELECT COUNT(*) as count 
      FROM agent_video_progress avp 
      JOIN training_videos tv ON avp.video_id = tv.id 
      WHERE avp.agent_id = :agentId 
      AND avp.completed = true 
      AND tv.package_type = :packageType
    `, {
      replacements: { agentId, packageType },
      type: sequelize.QueryTypes.SELECT,
    });

    const completedVideos = parseInt(completedResult.count);
    const progress = totalRequiredVideos > 0 ? Math.floor((completedVideos / totalRequiredVideos) * 100) : 0;
    const isCourseCompleted = totalRequiredVideos > 0 && completedVideos === totalRequiredVideos;

    return {
      subscription_plan: subscriptionPlan,
      package_type: packageType,
      total_required_videos: totalRequiredVideos,
      completed_videos: completedVideos,
      progress,
      isCourseCompleted,
    };
  } catch (error) {
    console.error("Error calculating course completion:", error);
    return {
      subscription_plan: subscriptionPlan,
      package_type: packageType,
      total_required_videos: 0,
      completed_videos: 0,
      progress: 0,
      isCourseCompleted: false,
    };
  }
};

exports.AgentKycDocUpload = async (req, res) => {
  try {
    const randomUserId = crypto.randomUUID();
    const documents = ["pan", "aadhaar", "selfie"];

    const signedUrls = {};
    for (const doc of documents) {
      const { uploadUrl, publicUrl, objectName } =
        await generateSignedUploadUrl(`${randomUserId}/${doc}`, "bin");
      signedUrls[doc] = { uploadUrl, publicUrl, objectName, fileExt: "bin" };
    }

    res.status(200).json({ generatedUserId: randomUserId, signedUrls });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

exports.AgentExists = async (req, res) => {
  try {
    const { email, mobile } = req.query;
    if (!email && !mobile) {
      return res.status(400).json({ message: "Email or mobile is required" });
    }

    let whereClause;
    if (email && mobile) {
      whereClause = {
        [Op.or]: [
          { email: String(email).trim() },
          { phone: String(mobile).trim() },
        ],
      };
    } else if (email) {
      whereClause = { email: String(email).trim() };
    } else {
      whereClause = { phone: String(mobile).trim() };
    }

    const agent = await AgentRegistration.findOne({ where: whereClause });

    if (agent) {
      return res
        .status(200)
        .json({ exists: true, message: "Agent already exists" });
    } else {
      return res
        .status(200)
        .json({ exists: false, message: "Agent does not exist" });
    }
  } catch (err) {
    return res
      .status(500)
      .json({ message: "Server error", error: err.message });
  }
};

exports.AgentRegisteration = async (req, res) => {
  try {
    const {
      fullName,
      email,
      mobile,
      password,
      professionType,
      GovtID,
      doorNo,
      state,
      City,
      pincode,
      generatedUserId,
      Referred,
      AadharURL,
      PanURL,
      ProfileURL,
    } = req.body;

    if (!fullName || !mobile || !email || !password) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const guide_code = generateGuideCode(fullName, mobile);
    const id_type = detectIdType(GovtID);
    const documents = { generatedUserId };
    const approval = false;

    const agent = await AgentRegistration.create({
      full_name: fullName,
      phone: mobile,
      email,
      password: hashedPassword,
      professional_type: professionType || null,
      id_type,
      id_number: GovtID || null,
      door_no: doorNo || null,
      state: state || null,
      city: City || null,
      pin_code: pincode || null,
      documents,
      guide_code,
      referral_code: Referred || null,
      referred_by: Referred || null,
      created_at: new Date(),
      modified_at: new Date(),
      approval,
      AadharURL,
      PanURL,
      ProfileURL,
    });

    return res.status(201).json({
      message: "Agent registered successfully",
      agent: {
        id: agent.id,
        guide_code: agent.guide_code,
        created_at: agent.created_at,
      },
    });
  } catch (err) {
    console.error("AgentRegisteration error:", err);
    return res
      .status(500)
      .json({ message: "Server error", error: err.message });
  }
};

exports.AgentLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Email and password are required" });
    }

    const agent = await AgentRegistration.findOne({ where: { email } });
    if (!agent) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    if (!agent.approval) {
      return res.status(403).json({
        message: "Your account is awaiting approval. Please contact support.",
      });
    }

    const isPasswordValid = await bcrypt.compare(password, agent.password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    // Use subscription_plan from agent table instead of separate subscription table
    const isSubscribed = !!agent.subscription_plan;
    console.log("Agent subscription plan:", agent.subscription_plan);
    console.log("isSubscribed:", isSubscribed);

    // Calculate course completion based on subscription plan from agent table
    const courseCompletion = await calculateCourseCompletion(
      agent.id,
      agent.subscription_plan || null
    );
    console.log("Course completion:", courseCompletion);

    const token = jwt.sign(
      {
        id: agent.id,
        guide_code: agent.guide_code,
        email: agent.email,
      },
      process.env.JWT_SECRET,
      { expiresIn: "24h" }
    );

    const safeAgent = {
      guide_code: agent.guide_code,
      full_name: agent.full_name,
      phone: agent.phone,
      email: agent.email,
      approval: agent.approval,
      isSubscribed,
      subscription_plan: agent.subscription_plan,
      dashboard_unlocked: agent.dashboard_unlocked,
      ...courseCompletion,
      token,
    };
    console.log(safeAgent);

    return res.status(200).json({
      message: "Login successful",
      agent: safeAgent,
    });
  } catch (error) {
    console.error("AgentLogin error:", error);
    return res
      .status(500)
      .json({ message: "Server error", error: error.message });
  }
};

const OTP_LENGTH = 6;
const OTP_TTL_MINUTES = 10;
const BCRYPT_ROUNDS = 10;

exports.passwordResetReqest = async (req, res) => {
  try {
    const { email } = req.query;
    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    const agent = await AgentRegistration.findOne({ where: { email } });
    const username = agent?.full_name;
    if (!agent) {
      return res.status(404).json({ message: "Agent not found" });
    }
    const rawOtp = String(
      Math.floor(Math.random() * Math.pow(10, OTP_LENGTH))
    ).padStart(OTP_LENGTH, "0");

    const otpHash = await bcrypt.hash(rawOtp, BCRYPT_ROUNDS);

    await OtpChangeRequest.update(
      { created_at: new Date() },
      {
        where: {
          email,
          expires_at: { [Op.gt]: new Date() },
        },
      }
    );

    const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);

    transporter.sendMail({
      from: `"Borrowly Support (No-Reply)" <no-reply@borrowly.in>`,
      to: email,
      subject: "Your Borrowly OTP Code",
      html: OtpMailtemplete(username, rawOtp),
    });

    await OtpChangeRequest.create({
      email,
      otp_hash: otpHash,
      expires_at: expiresAt,
      created_at: new Date(),
    });

    return res.status(200).json({
      message: "OTP generated and stored. Send it to the user via email/SMS.",
    });
  } catch (error) {
    console.error("passwordReset error:", error);
    return res
      .status(500)
      .json({ message: "Server error", error: error.message });
  }
};

exports.verifyPasswordResetOtp = async (req, res) => {
  try {
    const { email, otp } = req.body; // use body for POST
    if (!email || !otp) {
      return res.status(400).json({ message: "Email and OTP are required" });
    }

    const otpRequest = await OtpChangeRequest.findOne({
      where: {
        email,
        expires_at: { [Op.gt]: new Date() },
      },
      order: [["created_at", "DESC"]],
    });

    if (!otpRequest) {
      return res
        .status(404)
        .json({
          message: "No valid OTP found (may be expired or not requested)",
        });
    }

    const match = await bcrypt.compare(String(otp), otpRequest.otp_hash);
    if (!match) {
      return res.status(401).json({ message: "Invalid OTP" });
    }

    return res.status(200).json({ message: "OTP verified" });
  } catch (error) {
    console.error("verifyPasswordResetOtp error:", error);
    return res
      .status(500)
      .json({ message: "Server error", error: error.message });
  }
};

exports.resetPasswordWithOtp = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;
    if (!email || !otp || !newPassword) {
      return res
        .status(400)
        .json({ message: "Email, OTP and newPassword are required" });
    }

    const otpRequest = await OtpChangeRequest.findOne({
      where: {
        email,
        expires_at: { [Op.gt]: new Date() },
      },
      order: [["created_at", "DESC"]],
    });

    if (!otpRequest) {
      return res
        .status(404)
        .json({
          message: "No valid OTP found (may be expired or not requested)",
        });
    }

    const match = await bcrypt.compare(String(otp), otpRequest.otp_hash);
    if (!match) {
      return res.status(401).json({ message: "Invalid OTP" });
    }

    const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
    const [updatedCount] = await AgentRegistration.update(
      { password: passwordHash },
      { where: { email } }
    );

    if (!updatedCount) {
      return res
        .status(404)
        .json({ message: "Agent not found to update password" });
    }

    await otpRequest.update({ expires_at: new Date() });
    return res.status(200).json({ message: "Password reset successful" });
  } catch (error) {
    console.error("resetPasswordWithOtp error:", error);
    return res
      .status(500)
      .json({ message: "Server error", error: error.message });
  }
};

exports.referraledAgents = async (req, res) => {
  try {
    const { guide_code } = req.params;

    if (!guide_code) {
      return res.status(400).json({ message: "guide_code is required" });
    }

    const referrer = await AgentRegistration.findOne({
      where: { guide_code },
      attributes: ["id", "full_name", "email"],
    });

    if (!referrer) {
      return res
        .status(404)
        .json({ message: "Invalid guide_code — referrer not found" });
    }

    const agents = await AgentRegistration.findAll({
      where: { referred_by: guide_code },
      attributes: ["full_name", "email", "phone", "created_at"],
      order: [["created_at", "DESC"]],
    });

    return res.status(200).json({
      referrer: {
        name: referrer.full_name,
      },
    });
  } catch (error) {
    return res.status(500).json({
      message: "Server error",
      error: error.message,
    });
  }
};

exports.listNewAgentsShort = async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.max(parseInt(req.query.limit, 10) || 10, 1);
    const offset = (page - 1) * limit;

    // Prepare filter
    let where = {};
    if (req.query.approval === "true") {
      where.approval = true; // only approved
    } else if (req.query.approval === "false") {
      where.approval = false; // only pending
    }
    // else fetch all (no approval filter)

    const attributes = [
      "id",
      "full_name",
      "phone",
      "email",
      "professional_type",
      "state",
      "created_at",
      "approval",
    ];

    const { count, rows } = await AgentRegistration.findAndCountAll({
      where,
      attributes,
      order: [["created_at", "DESC"]],
      limit,
      offset,
    });

    const agents = rows.map((r) => r.toJSON());
    const totalPages = Math.ceil(count / limit);

    return res.status(200).json({
      meta: {
        totalItems: count,
        totalPages,
        currentPage: page,
        limit,
      },
      agents,
    });
  } catch (err) {
    console.error("listNewAgentsShort error:", err);
    return res
      .status(500)
      .json({ message: "Server error", error: err.message });
  }
};

exports.getAgentDetails = async (req, res) => {
  try {
    const id = req.params.id;

    if (!id) {
      return res.status(400).json({ message: "Agent id is required" });
    }

    const attributes = [
      "id",
      "full_name",
      "phone",
      "email",
      "professional_type",
      "id_type",
      "id_number",
      "door_no",
      "state",
      "city",
      "pin_code",
      "documents",
      "guide_code",
      "referred_by",
      "created_at",
      "modified_at",
      "approval",
      "AadharURL",
      "PanURL",
      "ProfileURL",
    ];

    const agent = await AgentRegistration.findByPk(id, { attributes });

    if (!agent) {
      return res.status(404).json({ message: "Agent not found" });
    }

    const result = agent.toJSON();
    result.password_present = !!agent.password;

    return res.status(200).json({ agent: result });
  } catch (err) {
    console.error("getAgentDetails error:", err);
    return res
      .status(500)
      .json({ message: "Server error", error: err.message });
  }
};

// Update Agent Approval Status (Boolean)
// Update Agent Approval Status (Boolean)
exports.updateAgentApproval = async (req, res) => {
  try {
    const id = req.params.id;
    const { approval } = req.body;

    if (!id) return res.status(400).json({ message: "Agent ID is required" });
    if (typeof approval !== "boolean")
      return res.status(400).json({ message: "Approval must be a boolean" });

    const agent = await AgentRegistration.findByPk(id);
    if (!agent) return res.status(404).json({ message: "Agent not found" });

    // Update approval status in DB
    agent.approval = approval;
    agent.modified_at = new Date();
    await agent.save();

    // Prepare email options (hardcoded sender)
    const mailOptions = {
      from: `"Borrowly Support (No-Reply)" <no-reply@borrowly.in>`,
      to: agent.email,
      subject: approval
        ? "Your Borrowly Agent Application is Approved!"
        : "Update on Your Borrowly Agent Application",
      html: agentApprovalTemplate(
        agent.full_name,
        approval ? "approved" : "rejected"
      ),
      replyTo: "support@borrowly.in", // optional
    };

    // Send email safely and log info
    try {
      const info = await transporter.sendMail(mailOptions);
      console.log("Email sent:", info);
    } catch (emailErr) {
      console.error("Email sending error:", emailErr);
    }

    return res.status(200).json({
      message: `Agent approval status updated to ${
        approval ? "approved" : "not approved"
      }`,
      agent: {
        id: agent.id,
        full_name: agent.full_name,
        email: agent.email,
        approval: agent.approval,
        modified_at: agent.modified_at,
      },
    });
  } catch (err) {
    console.error("updateAgentApproval error:", err);
    return res
      .status(500)
      .json({ message: "Server error", error: err.message });
  }
};

exports.deleteAgentWithRegretMail = async (req, res) => {
  try {
    const id = req.params.id;

    if (!id) {
      return res.status(400).json({ message: "Agent ID is required" });
    }

    // Fetch agent details
    const agent = await AgentRegistration.findByPk(id);

    if (!agent) {
      return res.status(404).json({ message: "Agent not found" });
    }

    // Generate regret (rejection) email HTML using your template
    const regretMailHtml = agentApprovalTemplate(agent.full_name, "rejected");

    // Send rejection mail before deleting
    await transporter.sendMail({
      from: `"Borrowly Support (No-Reply)" <no-reply@borrowly.in>`,
      to: agent.email,
      subject: "Update on Your Borrowly Agent Application",
      html: regretMailHtml,
    });

    // Delete agent from the database
    await AgentRegistration.destroy({ where: { id } });

    return res.status(200).json({
      message: `Agent ${agent.full_name} deleted successfully and regret mail sent.`,
    });
  } catch (err) {
    console.error("deleteAgentWithRegretMail error:", err);
    return res.status(500).json({
      message: "Server error while deleting agent",
      error: err.message,
    });
  }
};

exports.completeVideo = async (req, res) => {
  try {
    const { id } = req.body;

    if (!id) {
      return res.status(400).json({ message: "Progress ID is required" });
    }

    const result = await sequelize.query(`
      WITH updated_progress AS (
        UPDATE agent_video_progress 
        SET 
          completed = true,
          completed_at = NOW(),
          watched_seconds = (SELECT duration_seconds FROM training_videos WHERE id = agent_video_progress.video_id)
        WHERE id = :id
        RETURNING *
      ),
      package_completion AS (
        SELECT 
          COUNT(*) as total_videos,
          COUNT(CASE WHEN avp.completed = true THEN 1 END) as completed_videos
        FROM training_videos tv
        LEFT JOIN agent_video_progress avp ON tv.id = avp.video_id AND avp.agent_id = (SELECT agent_id FROM updated_progress)
        WHERE tv.package_type = (SELECT package_type FROM training_videos WHERE id = (SELECT video_id FROM updated_progress))
      )
      SELECT 
        up.*,
        CASE WHEN pc.total_videos = pc.completed_videos THEN true ELSE false END as is_completed_all_episodes
      FROM updated_progress up, package_completion pc;
    `, {
      replacements: { id },
      type: sequelize.QueryTypes.SELECT
    });

    if (!result.length) {
      return res.status(404).json({ message: "Progress record not found" });
    }

    return res.status(200).json({
      message: "Video marked as completed",
      progress: result[0],
      isCompletedAllEpisodes: result[0].is_completed_all_episodes
    });
  } catch (error) {
    console.error("completeVideo error:", error);
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};

exports.startVideoProgress = async (req, res) => {
  try {
    const { guide_code, video_id } = req.body;

    if (!guide_code || !video_id) {
      return res.status(400).json({ message: "Guide code and Video ID are required" });
    }

    const result = await sequelize.query(`
      INSERT INTO agent_video_progress (agent_id, video_id, watched_seconds, completed, created_at)
      SELECT ar.id, :videoId, 0, false, NOW()
      FROM agent_registration ar
      WHERE ar.guide_code = :guideCode
      ON CONFLICT (agent_id, video_id) DO NOTHING
      RETURNING *;
    `, {
      replacements: { guideCode: guide_code, videoId: video_id },
      type: sequelize.QueryTypes.SELECT
    });

    return res.status(200).json({
      message: "Video progress started",
      progress: result[0] || { message: "Progress already exists" }
    });
  } catch (error) {
    console.error("startVideoProgress error:", error);
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};

exports.markVideoCompleted = async (req, res) => {
  try {
    const { guide_code, video_id, watched_seconds } = req.body;

    if (!guide_code || !video_id || watched_seconds === undefined) {
      return res
        .status(400)
        .json({ message: "Guide code, Video ID, and watched_seconds are required" });
    }

    const result = await sequelize.query(`
      WITH agent_video AS (
        SELECT 
          ar.id as agent_id,
          ar.subscription_plan,
          tv.duration_seconds,
          tv.package_type,
          :watchedSeconds as watched_seconds,
          CASE WHEN :watchedSeconds >= tv.duration_seconds THEN true ELSE false END as completed
        FROM agent_registration ar
        CROSS JOIN training_videos tv
        WHERE ar.guide_code = :guideCode AND tv.id = :videoId
      )
      INSERT INTO agent_video_progress (agent_id, video_id, watched_seconds, completed, completed_at, created_at)
      SELECT 
        agent_id, 
        :videoId, 
        watched_seconds, 
        completed,
        CASE WHEN completed THEN NOW() ELSE NULL END,
        NOW()
      FROM agent_video
      ON CONFLICT (agent_id, video_id) 
      DO UPDATE SET 
        watched_seconds = EXCLUDED.watched_seconds,
        completed = EXCLUDED.completed,
        completed_at = CASE WHEN EXCLUDED.completed THEN NOW() ELSE agent_video_progress.completed_at END
      RETURNING *, (SELECT duration_seconds FROM agent_video) as duration_seconds, (SELECT agent_id FROM agent_video) as agent_id;
    `, {
      replacements: { 
        guideCode: guide_code, 
        videoId: video_id, 
        watchedSeconds: watched_seconds 
      },
      type: sequelize.QueryTypes.SELECT
    });

    if (!result.length) {
      return res.status(404).json({ message: "Agent or video not found" });
    }

    const progress = result[0];
    const isCompleted = progress.completed;
    const watchedPercentage = Math.floor((watched_seconds / progress.duration_seconds) * 100);

    // Check if agent completed all videos in their package
    if (isCompleted) {
      const agent = await AgentRegistration.findOne({ where: { guide_code } });
      if (agent && agent.subscription_plan) {
        const packageType = agent.subscription_plan.toLowerCase();
        
        const [packageCheck] = await sequelize.query(`
          SELECT 
            COUNT(tv.id) as total_videos,
            COUNT(CASE WHEN avp.completed = true THEN 1 END) as completed_videos
          FROM training_videos tv
          LEFT JOIN agent_video_progress avp ON tv.id = avp.video_id AND avp.agent_id = :agentId
          WHERE tv.package_type = :packageType
        `, {
          replacements: { agentId: agent.id, packageType },
          type: sequelize.QueryTypes.SELECT
        });

        if (packageCheck.total_videos > 0 && packageCheck.completed_videos === packageCheck.total_videos) {
          await AgentRegistration.update(
            { dashboard_unlocked: true },
            { where: { id: agent.id } }
          );
        }
      }
    }

    return res.status(200).json({
      message: isCompleted ? "Video marked as completed" : "Video progress updated",
      progress: {
        id: progress.id,
        agent_id: progress.agent_id,
        video_id: progress.video_id,
        watched_seconds: progress.watched_seconds,
        completed: progress.completed,
        completed_at: progress.completed_at,
        created_at: progress.created_at,
        isCompleted,
        watchedPercentage
      }
    });
  } catch (error) {
    console.error("markVideoCompleted error:", error);
    return res
      .status(500)
      .json({ message: "Server error", error: error.message });
  }
};

exports.getAgentProfile = async (req, res) => {
  try {
    const { agent_id } = req.params;

    const agent = await AgentRegistration.findByPk(agent_id);
    if (!agent) {
      return res.status(404).json({ message: "Agent not found" });
    }

    const courseCompletion = await calculateCourseCompletion(
      agent.id,
      agent.subscription_plan || null
    );

    return res.status(200).json({
      message: "Agent profile retrieved successfully",
      agent: {
        guide_code: agent.guide_code,
        full_name: agent.full_name,
        email: agent.email,
        isSubscribed: !!agent.subscription_plan,
        subscription_plan: agent.subscription_plan,
        dashboard_unlocked: agent.dashboard_unlocked,
        ...courseCompletion,
      },
    });
  } catch (error) {
    console.error("getAgentProfile error:", error);
    return res
      .status(500)
      .json({ message: "Server error", error: error.message });
  }
};



exports.getTrainingPackages = async (req, res) => {
  try {
    const { guide_code } = req.params;
    console.log('\n=== GET TRAINING PACKAGES ===');
    console.log('Guide Code:', guide_code);
    
    const agent = await AgentRegistration.findOne({ where: { guide_code } });
    if (!agent) {
      console.log('❌ Agent not found');
      return res.status(404).json({ message: "Agent not found" });
    }
    console.log('✅ Agent found:', agent.full_name);

    const subscription = await AgentSubscription.findOne({
      where: { 
        agent_id: agent.id,
        payment_status: 'SUCCESS'
      }
    });

    const userPackage = agent.subscription_plan?.toLowerCase() || null;
    console.log('User Package:', userPackage);
    
    const getAccessiblePackages = (userPlan) => {
      if (!userPlan) return [];
      switch (userPlan) {
        case 'basic': return ['basic'];
        case 'standard': return ['basic', 'standard'];
        case 'premium': return ['basic', 'standard', 'premium'];
        default: return [];
      }
    };
    
    const accessiblePackages = getAccessiblePackages(userPackage);
    console.log('Accessible Packages:', accessiblePackages);
    
    // Single optimized query to get all package data
    const packageData = await sequelize.query(`
      SELECT 
        tp.package_type,
        tp.name,
        tp.description,
        tp.duration,
        tp.total_lessons,
        tp.banner_url,
        COUNT(CASE WHEN tv.package_type = tp.package_type THEN tv.id END) as total_videos,
        COUNT(CASE WHEN tv.package_type = tp.package_type AND avp.completed = true THEN 1 END) as watched_videos,
        COALESCE(SUM(CASE WHEN tv.package_type = tp.package_type THEN tv.duration_seconds END), 0) as total_duration_seconds,
        COALESCE(SUM(CASE WHEN tv.package_type = tp.package_type AND avp.watched_seconds > 0 THEN avp.watched_seconds END), 0) as total_watched_seconds
      FROM training_packages tp
      LEFT JOIN training_videos tv ON tp.package_type = tv.package_type
      LEFT JOIN agent_video_progress avp ON tv.id = avp.video_id AND avp.agent_id = :agentId
      GROUP BY tp.package_type, tp.name, tp.description, tp.duration, tp.total_lessons, tp.banner_url
      ORDER BY 
        CASE tp.package_type 
          WHEN 'basic' THEN 1 
          WHEN 'standard' THEN 2 
          WHEN 'premium' THEN 3 
        END
    `, {
      replacements: { agentId: agent.id },
      type: sequelize.QueryTypes.SELECT
    });

    const data = {};
    
    for (const pkg of packageData) {
      const isEnrolled = accessiblePackages.includes(pkg.package_type);
      const totalVideos = parseInt(pkg.total_videos);
      const totalWatched = isEnrolled ? parseInt(pkg.watched_videos) : 0;
      const totalDurationSeconds = parseInt(pkg.total_duration_seconds);
      const totalWatchedSeconds = isEnrolled ? parseInt(pkg.total_watched_seconds) : 0;
      const progress = totalDurationSeconds > 0 ? Math.floor((totalWatchedSeconds / totalDurationSeconds) * 100) : 0;
      
      data[pkg.package_type] = {
        isEnrolled,
        isCompleted: isEnrolled && totalVideos > 0 && totalWatched === totalVideos,
        id: pkg.package_type,
        name: pkg.name,
        description: pkg.description,
        duration: pkg.duration,
        totalLessons: pkg.total_lessons,
        bannerUrl: pkg.banner_url,
        totalVideos,
        totalWatched,
        progress
      };
    }

    console.log('✅ Response sent\n');
    return res.status(200).json({ data });
  } catch (error) {
    console.error("❌ getTrainingPackages error:", error);
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};

exports.getPackageVideos = async (req, res) => {
  try {
    const { guide_code, package_type } = req.params;
    
    const agent = await AgentRegistration.findOne({ where: { guide_code } });
    if (!agent) {
      return res.status(404).json({ message: "Agent not found" });
    }

    // Get subscription and video data in parallel
    const [videoData] = await Promise.all([
      sequelize.query(`
        SELECT 
          tv.id,
          tv.title,
          tv.video_url,
          tv.banner_url,
          tv.duration_seconds,
          tp.name as package_name,
          tp.description as package_description
        FROM training_videos tv
        JOIN training_packages tp ON tv.package_type = tp.package_type
        WHERE tv.package_type = :packageType
        ORDER BY tv.video_order
      `, {
        replacements: { packageType: package_type },
        type: sequelize.QueryTypes.SELECT
      })
    ]);

    const userPackage = agent.subscription_plan?.toLowerCase() || null;
    const getAccessiblePackages = (userPlan) => {
      if (!userPlan) return [];
      switch (userPlan) {
        case 'basic': return ['basic'];
        case 'standard': return ['basic', 'standard'];
        case 'premium': return ['basic', 'standard', 'premium'];
        default: return [];
      }
    };
    
    const accessiblePackages = getAccessiblePackages(userPackage);
    const isEnrolled = accessiblePackages.includes(package_type);
    
    // Get progress data only if enrolled
    let progressData = [];
    if (isEnrolled && videoData.length > 0) {
      progressData = await sequelize.query(`
        SELECT video_id, completed, watched_seconds
        FROM agent_video_progress 
        WHERE agent_id = :agentId AND video_id IN (:videoIds)
      `, {
        replacements: { 
          agentId: agent.id, 
          videoIds: videoData.map(v => v.id)
        },
        type: sequelize.QueryTypes.SELECT
      });
    }
    
    const progressMap = {};
    progressData.forEach(p => {
      progressMap[p.video_id] = p;
    });
    
    const formatTime = (seconds) => {
      if (!seconds) return "00:00";
      const mins = Math.floor(seconds / 60);
      const secs = seconds % 60;
      return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };
    
    const videos = videoData.map(v => {
      const progress = progressMap[v.id] || { completed: false, watched_seconds: 0 };
      const videoProgress = v.duration_seconds > 0 ? Math.floor((progress.watched_seconds / v.duration_seconds) * 100) : 0;
      return {
        id: v.id,
        title: v.title,
        videoUrl: isEnrolled ? v.video_url : null,
        bannerUrl: v.banner_url,
        durationSeconds: v.duration_seconds,
        duration: formatTime(v.duration_seconds),
        watchedSeconds: isEnrolled ? progress.watched_seconds : 0,
        watchedTime: isEnrolled ? formatTime(progress.watched_seconds) : "00:00",
        progress: isEnrolled ? videoProgress : 0,
        isWatched: isEnrolled ? progress.completed : false
      };
    });

    const totalDurationSeconds = videoData.reduce((sum, v) => sum + (v.duration_seconds || 0), 0);
    const totalWatchedSeconds = isEnrolled ? Object.values(progressMap).reduce((sum, p) => sum + (p.watched_seconds || 0), 0) : 0;
    const overallProgress = totalDurationSeconds > 0 ? Math.floor((totalWatchedSeconds / totalDurationSeconds) * 100) : 0;

    return res.status(200).json({ 
      name: videoData[0]?.package_name || '',
      description: videoData[0]?.package_description || '',
      videos,
      overall: {
        totalDurationSeconds,
        totalDuration: formatTime(totalDurationSeconds),
        totalWatchedSeconds,
        totalWatchedTime: formatTime(totalWatchedSeconds),
        progress: overallProgress,
        completedVideos: videos.filter(v => v.isWatched).length,
        totalVideos: videos.length
      }
    });
  } catch (error) {
    console.error("getPackageVideos error:", error);
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};
