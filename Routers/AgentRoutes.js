const express = require("express");
const router = express.Router();
const AgentController = require("../Controller/AgentController");

router.get("/upload-kyc-docs", AgentController.AgentKycDocUpload);
router.post("/AgentRegister", AgentController.AgentRegisteration);
router.get("/AgentExists", AgentController.AgentExists);
router.get("/referral-codes/:guide_code", AgentController.referraledAgents);

router.get('/admin/agents/newlist', AgentController.listNewAgentsShort);
router.get('/admin/agents/:id', AgentController.getAgentDetails);
router.put("/admin/agents/:id/approval", AgentController.updateAgentApproval);

router.post("/AgentLogin", AgentController.AgentLogin);
router.get("/otp-change-request", AgentController.passwordResetReqest);

router.post("/verify-otp", AgentController.verifyPasswordResetOtp);
router.post("/reset-password-with-otp", AgentController.resetPasswordWithOtp);
router.delete("/delete/:id", AgentController.deleteAgentWithRegretMail);
module.exports = router;
