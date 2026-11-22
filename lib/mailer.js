import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD,
  },
});

const HEADER = `
    <div style="background: #0b1220; padding: 30px; text-align: center; border-bottom: 3px solid #2563eb;">
      <h1 style="color: #ffffff; margin: 0; font-size: 28px; letter-spacing: 1px;">BRISK YIELD</h1>
      <p style="color: #94a3b8; margin: 6px 0 0; font-size: 14px;">Trading &amp; Investment</p>
      <p style="color: #64748b; margin: 4px 0 0; font-size: 12px; font-style: italic;">Where Markets Meet Opportunity</p>
    </div>
`;

const FOOTER = `
    <div style="background: #0b1220; padding: 20px 30px; text-align: center; border-top: 1px solid #1e293b;">
      <p style="color: #64748b; font-size: 12px; margin: 0;">
        © 2026 Brisk Yield Trading &amp; Investment. All rights reserved.
      </p>
      <p style="color: #64748b; font-size: 11px; margin: 6px 0 0;">
        This is an automated message. Please do not reply.
      </p>
    </div>
`;

const CODE_BOX = (otpCode) => `
      <div style="text-align: center; margin: 30px 0;">
        <div style="display: inline-block; background: #1e293b; border: 1px solid #2563eb; border-radius: 8px; padding: 20px 40px;">
          <span style="color: #ffffff; font-size: 36px; font-weight: bold; letter-spacing: 8px;">${otpCode}</span>
        </div>
      </div>
`;

export async function sendOtpEmail(toEmail, fullName, otpCode) {
  const html = `
  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0f172a; padding: 0;">
    ${HEADER}
    <div style="padding: 40px 30px; background: #0f172a;">
      <h2 style="color: #ffffff; font-size: 20px; margin-top: 0;">Verify Your Email</h2>
      <p style="color: #cbd5e1; font-size: 15px; line-height: 1.6;">
        Hello ${fullName},
      </p>
      <p style="color: #cbd5e1; font-size: 15px; line-height: 1.6;">
        Thank you for signing up with Brisk Yield Trading &amp; Investment. Use the code below to complete your registration:
      </p>
      ${CODE_BOX(otpCode)}
      <p style="color: #94a3b8; font-size: 13px; line-height: 1.6;">
        This code expires in <strong style="color: #ffffff;">10 minutes</strong>. If you did not request this, you can safely ignore this email.
      </p>
    </div>
    ${FOOTER}
  </div>
  `;

  await transporter.sendMail({
    from: '"Brisk Yield Trading & Investment" <' + process.env.GMAIL_USER + '>',
    to: toEmail,
    subject: 'Your Brisk Yield verification code',
    html,
  });
}

export async function sendPasswordResetEmail(toEmail, fullName, otpCode) {
  const html = `
  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0f172a; padding: 0;">
    ${HEADER}
    <div style="padding: 40px 30px; background: #0f172a;">
      <h2 style="color: #ffffff; font-size: 20px; margin-top: 0;">Reset Your Password</h2>
      <p style="color: #cbd5e1; font-size: 15px; line-height: 1.6;">
        Hello ${fullName},
      </p>
      <p style="color: #cbd5e1; font-size: 15px; line-height: 1.6;">
        We received a request to reset the password for your Brisk Yield Trading &amp; Investment account. Use the code below to set a new password:
      </p>
      ${CODE_BOX(otpCode)}
      <p style="color: #94a3b8; font-size: 13px; line-height: 1.6;">
        This code expires in <strong style="color: #ffffff;">10 minutes</strong>.
      </p>
      <p style="color: #f87171; font-size: 13px; line-height: 1.6; margin-top: 16px;">
        If you did not request a password reset, please ignore this email — your password will not be changed.
      </p>
    </div>
    ${FOOTER}
  </div>
  `;

  await transporter.sendMail({
    from: '"Brisk Yield Trading & Investment" <' + process.env.GMAIL_USER + '>',
    to: toEmail,
    subject: 'Reset your Brisk Yield password',
    html,
  });
}