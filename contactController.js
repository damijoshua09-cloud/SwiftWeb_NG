const { query } = require("../config/db");
const { sendInquiryNotification } = require("../config/email");

/**
 * POST /api/contact
 * Public endpoint. Validated by contactValidationRules + handleValidation
 * (see middleware/validators.js) before this ever runs.
 */
async function submitInquiry(req, res, next) {
  try {
    const { name, email, phone, service, message } = req.body;
    const ipAddress = req.ip;

    const result = await query(
      `INSERT INTO inquiries (name, email, phone, service, message, ip_address)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, name, email, phone, service, message, status, created_at`,
      [name, email, phone || null, service, message, ipAddress]
    );

    const inquiry = result.rows[0];

    // Send the email notification. If email delivery fails, the enquiry is
    // still safely stored in the database — we log the error but don't
    // fail the request, since the visitor's submission itself succeeded.
    try {
      await sendInquiryNotification(inquiry);
    } catch (emailErr) {
      // eslint-disable-next-line no-console
      console.error("Failed to send inquiry notification email:", emailErr.message);
    }

    res.status(201).json({
      success: true,
      message: "Thanks! Your message has been received — we'll be in touch within 24 hours.",
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { submitInquiry };
