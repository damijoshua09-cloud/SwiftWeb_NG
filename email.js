/**
 * Real email delivery via Nodemailer.
 *
 * By default this is wired for Gmail using an "App Password" (NOT your
 * normal Gmail password — see README.md for how to generate one). If you
 * outgrow Gmail's sending limits later, you can swap this for a
 * transactional provider (Resend, SendGrid, Mailgun, Postmark) by changing
 * only this file — nothing in the controllers needs to change.
 */

const nodemailer = require("nodemailer");

const requiredVars = ["EMAIL_USER", "EMAIL_PASSWORD", "ADMIN_EMAIL"];
const missing = requiredVars.filter((v) => !process.env[v]);
if (missing.length) {
  // eslint-disable-next-line no-console
  console.error(
    `FATAL: Missing required email env vars: ${missing.join(", ")}. Copy .env.example to .env and fill it in.`
  );
  process.exit(1);
}

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD,
  },
});

// Verify the SMTP connection/credentials once at startup so a bad
// EMAIL_PASSWORD fails fast instead of silently dropping enquiries later.
transporter.verify((err) => {
  if (err) {
    // eslint-disable-next-line no-console
    console.error("Email transport failed to verify:", err.message);
  } else {
    // eslint-disable-next-line no-console
    console.log("Email transport ready (Gmail SMTP).");
  }
});

/**
 * Send the "new enquiry" notification to the SwiftWeb NG admin inbox.
 */
async function sendInquiryNotification(inquiry) {
  const { name, email, phone, service, message, id } = inquiry;

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;">
      <h2 style="color:#3B5BFF;margin-bottom:4px;">New Project Enquiry</h2>
      <p style="color:#55566B;margin-top:0;">Received via the SwiftWeb NG website contact form.</p>
      <table style="width:100%;border-collapse:collapse;margin-top:16px;">
        <tr><td style="padding:8px 0;font-weight:bold;width:120px;">Enquiry #</td><td style="padding:8px 0;">${id}</td></tr>
        <tr><td style="padding:8px 0;font-weight:bold;">Name</td><td style="padding:8px 0;">${escapeHtml(name)}</td></tr>
        <tr><td style="padding:8px 0;font-weight:bold;">Email</td><td style="padding:8px 0;">${escapeHtml(email)}</td></tr>
        <tr><td style="padding:8px 0;font-weight:bold;">Phone</td><td style="padding:8px 0;">${escapeHtml(phone || "Not provided")}</td></tr>
        <tr><td style="padding:8px 0;font-weight:bold;">Service</td><td style="padding:8px 0;">${escapeHtml(service)}</td></tr>
      </table>
      <p style="font-weight:bold;margin-top:16px;margin-bottom:4px;">Message</p>
      <p style="white-space:pre-wrap;background:#F7F8FB;padding:12px;border-radius:8px;color:#12121A;">${escapeHtml(message)}</p>
      <p style="color:#8A8BA0;font-size:12px;margin-top:24px;">Log in to the admin dashboard to respond and update this enquiry's status.</p>
    </div>
  `;

  await transporter.sendMail({
    from: `"SwiftWeb NG Website" <${process.env.EMAIL_USER}>`,
    to: process.env.ADMIN_EMAIL,
    replyTo: email,
    subject: `New Enquiry: ${service} — ${name}`,
    html,
  });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

module.exports = { sendInquiryNotification };
