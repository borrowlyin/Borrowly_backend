function adminAccountTemplate(fullname, email, password) {
  return `
  <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 600px; margin: auto; border: 1px solid #e5e7eb; border-radius: 10px; overflow: hidden; background-color: #ffffff;">
    
    <!-- Header -->
    <div style="background: linear-gradient(90deg, #0d6efd, #2563eb); padding: 20px; text-align: center;">
      <h2 style="color: white; margin: 0; font-size: 24px;">Borrowly Admin Portal</h2>
    </div>

    <!-- Body -->
    <div style="padding: 24px; color: #1f2937; line-height: 1.6;">
      <p>Dear <strong>${fullname}</strong>,</p>

      <p>Welcome to <strong>Borrowly</strong>! Your admin account has been successfully created.</p>

      <div style="background-color: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px; margin: 20px 0;">
        <p style="margin: 0 0 8px 0; color: #374151;">Here are your login credentials:</p>
        <p style="margin: 4px 0;"><strong>Email:</strong> <span style="color: #2563eb;">${email}</span></p>
        <p style="margin: 4px 0;"><strong>Temporary Password:</strong> <span style="color: #16a34a;">${password}</span></p>
      </div>

      <p>
        Please use these credentials to log in to the admin portal.  
        For security reasons, <strong>change your password</strong> after your first login.
      </p>

      <p style="margin-top: 24px;">If you did not request this account or believe it was created in error, please contact our support team immediately.</p>

      <p style="margin-top: 16px;">Best regards,<br/><strong>The Borrowly Team</strong></p>
    </div>

    <!-- Footer -->
    <div style="background-color: #f3f4f6; padding: 15px; text-align: center; font-size: 12px; color: #6b7280;">
      <p>© ${new Date().getFullYear()} Borrowly. All rights reserved.</p>
      <p style="margin-top: 5px;">This is an automated email — please do not reply directly.</p>
    </div>
  </div>
  `;
}

module.exports = adminAccountTemplate;
