function careerTemplate(applicantName, jobRole, status) {
    const statusColors = {
        selected: "#16A34A",
        pending: "#F59E0B",
        rejected: "#E53E3E",

    };

    const color = statusColors[status.toLowerCase()] || "#374151";

    return `
  <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden;">
    
    <!-- Header -->
    <div style="background-color: #1E6592; padding: 20px; text-align: center;">
      <h2 style="color: white; margin: 0; font-size: 24px;">Borrowly</h2>
    </div>

    <!-- Body -->
    <div style="padding: 20px; color: #1F2937; line-height: 1.5;">
      <p>Dear ${applicantName},</p>
      <p>Thank you for applying for the <strong>${jobRole}</strong> position at Borrowly.</p>

      <p>Your application  has been  
        <strong style="color: ${color}; text-transform: uppercase;">${status}</strong>
      </p>

      ${status.toLowerCase() === "selected"
            ? "<p>Congratulations! You have been selected. Our HR team will contact you with the next steps shortly.</p>"
            : status.toLowerCase() === "rejected"
                ? "<p>We appreciate your interest in Borrowly. Unfortunately, your application was not successful this time. We encourage you to apply for future openings that match your skills.</p>"
                : ""
        }

      <p>Thank you for your time and effort in applying to Borrowly.</p>
    </div>

    <!-- Footer -->
    <div style="background-color: #f3f4f6; padding: 15px; text-align: center; font-size: 12px; color: #6B7280;">
      <p>© ${new Date().getFullYear()} Borrowly. All rights reserved.</p>
    </div>
  </div>
  `;
}

module.exports = careerTemplate;
