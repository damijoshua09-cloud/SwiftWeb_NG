const { body, validationResult } = require("express-validator");

/** Runs after the `body(...)` chains below and turns errors into a 400 response. */
function handleValidation(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Please check the form and try again.",
      errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
    });
  }
  next();
}

const contactValidationRules = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Name is required.")
    .isLength({ min: 2, max: 150 })
    .withMessage("Name must be between 2 and 150 characters.")
    .matches(/^[a-zA-Z\u00C0-\u024F\s'.-]+$/)
    .withMessage("Name contains invalid characters."),

  body("email")
    .trim()
    .notEmpty()
    .withMessage("Email is required.")
    .isEmail()
    .withMessage("Please enter a valid email address.")
    .normalizeEmail(),

  body("phone")
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 30 })
    .withMessage("Phone number looks too long.")
    .matches(/^[0-9+\-\s()]*$/)
    .withMessage("Phone number contains invalid characters."),

  body("service")
    .trim()
    .notEmpty()
    .withMessage("Please select a service.")
    .isLength({ max: 100 }),

  body("message")
    .trim()
    .notEmpty()
    .withMessage("Project details are required.")
    .isLength({ min: 10, max: 5000 })
    .withMessage("Message must be between 10 and 5000 characters."),

  // Honeypot field: real users never fill this in (it's hidden via CSS on
  // the frontend). If it has a value, the submission is almost certainly a
  // bot — reject it silently as a validation failure.
  body("website").custom((value) => {
    if (value) throw new Error("Spam detected.");
    return true;
  }),
];

const loginValidationRules = [
  body("email").trim().notEmpty().isEmail().withMessage("Enter a valid email."),
  body("password").notEmpty().withMessage("Password is required."),
];

const portfolioValidationRules = [
  body("title").trim().notEmpty().withMessage("Title is required.").isLength({ max: 150 }),
  body("category")
    .trim()
    .notEmpty()
    .withMessage("Category is required.")
    .isIn(["branding", "design", "dev"])
    .withMessage("Category must be branding, design, or dev."),
  body("description").trim().notEmpty().withMessage("Description is required.").isLength({ max: 2000 }),
  body("technologies").optional({ checkFalsy: true }).trim().isLength({ max: 255 }),
  body("featured").optional().isBoolean().toBoolean(),
];

module.exports = {
  handleValidation,
  contactValidationRules,
  loginValidationRules,
  portfolioValidationRules,
};
