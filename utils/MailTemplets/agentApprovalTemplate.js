function agentApprovalTemplate(agentName, status) {
  const statusColors = {
    approved: "#16A34A", // green
    rejected: "#E53E3E", // red
  };

  const color = statusColors[status.toLowerCase()] || "#374151";

  // Dynamic message based on status
  let messageBody = "";
  if (status.toLowerCase() === "approved") {
    messageBody = `
      <p>We’re pleased to inform you that your application has been <strong style="color: ${color};">approved</strong>.</p>
      <p>Welcome to the <strong>Borrowly Agent Network</strong> — we’re excited to have you on board!</p>
      <p>Our team will reach out shortly with next steps and onboarding details.</p>
    `;
  } else if (status.toLowerCase() === "rejected") {
    messageBody = `
      <p>Thank you for your interest in joining the Borrowly Agent Network.</p>
      <p>After careful review, we regret to inform you that your application was <strong style="color: ${color};">not selected</strong> at this time.</p>
      <p>We truly appreciate your effort and encourage you to apply again in the future.</p>
    `;
  }

  return `
  <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
    
    <!-- Header -->
    <div style="background-color: #1E6592; padding: 20px; text-align: center;">
      <h2 style="color: white; margin: 0; font-size: 24px;">Borrowly</h2>
    </div>

    <!-- Body -->
    <div style="padding: 20px; color: #1F2937; line-height: 1.5;">
      <p>Dear ${agentName || "Agent"},</p>
      ${messageBody}
      <p>Best regards,<br/><strong>The Borrowly Team</strong></p>
    </div>

    <!-- Footer -->
    <div style="background-color: #f3f4f6; padding: 15px; text-align: center; font-size: 12px; color: #6B7280;">
      <p>© ${new Date().getFullYear()} Borrowly. All rights reserved.</p>
    </div>
  </div>
  `;
}

module.exports = agentApprovalTemplate;
