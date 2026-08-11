const multer = require("multer");

/**
 * Centralized error handler — every route's try/catch calls next(err),
 * which lands here. Keeps error responses consistent and keeps internal
 * error details out of what's sent to the client.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // eslint-disable-next-line no-console
  console.error(err);

  if (err instanceof multer.MulterError || err.message === "Only JPG, PNG, WEBP, or GIF images are allowed.") {
    return res.status(400).json({ success: false, message: err.message });
  }

  if (err.type === "entity.too.large") {
    return res.status(413).json({ success: false, message: "Request body too large." });
  }

  const status = err.status || 500;
  const message = status === 500 ? "Something went wrong on our end. Please try again." : err.message;

  res.status(status).json({ success: false, message });
}

function notFoundHandler(req, res) {
  res.status(404).json({ success: false, message: "Route not found." });
}

module.exports = { errorHandler, notFoundHandler };
