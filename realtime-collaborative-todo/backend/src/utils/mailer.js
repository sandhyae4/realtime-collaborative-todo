const nodemailer = require("nodemailer");
const env = require("../config/env");
const logger = require("./logger");

const transporter = nodemailer.createTransport({
  host: env.EMAIL_HOST,
  port: env.EMAIL_PORT,
  secure: env.EMAIL_PORT === 465,
  auth: { user: env.EMAIL_USER, pass: env.EMAIL_PASS },
});

const sendEmail = async ({ to, subject, html }) => {
  try {
    const info = await transporter.sendMail({
      from: `"TodoBoard" <${env.EMAIL_FROM}>`,
      to, subject, html,
    });
    logger.info({ messageId: info.messageId, to }, "Email sent");
    return info;
  } catch (err) {
    logger.error({ err, to }, "Email send failed");
    throw err;
  }
};

const sendVerificationEmail = (user, token) => {
  const url = `${env.CLIENT_URL}/verify-email?token=${token}`;
  return sendEmail({
    to: user.email,
    subject: "Verify your TodoBoard email",
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#e0f7fa;padding:32px;border-radius:12px;">
        <h2 style="color:#0277bd;">Welcome, ${user.name}!</h2>
        <p>Click below to verify your email. Link expires in 24 hours.</p>
        <a href="${url}" style="display:inline-block;padding:12px 28px;background:#0288d1;color:#fff;border-radius:8px;text-decoration:none;font-weight:bold;">Verify Email</a>
        <p style="color:#555;font-size:13px;margin-top:20px;">Or copy: ${url}</p>
      </div>`,
  });
};

const sendPasswordResetEmail = (user, token) => {
  const url = `${env.CLIENT_URL}/reset-password?token=${token}`;
  return sendEmail({
    to: user.email,
    subject: "TodoBoard – Password Reset",
    html: `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#e0f7fa;padding:32px;border-radius:12px;">
        <h2 style="color:#0277bd;">Reset Your Password</h2>
        <p>Hi ${user.name}, this link expires in <strong>1 hour</strong>.</p>
        <a href="${url}" style="display:inline-block;padding:12px 28px;background:#e53935;color:#fff;border-radius:8px;text-decoration:none;font-weight:bold;">Reset Password</a>
        <p style="color:#555;font-size:13px;margin-top:20px;">Or copy: ${url}</p>
      </div>`,
  });
};

module.exports = { sendEmail, sendVerificationEmail, sendPasswordResetEmail };
