require("dotenv").config();

const path = require("path");
const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const cookieParser = require("cookie-parser");

const contactRoutes = require("./routes/contactRoutes");
const authRoutes = require("./routes/authRoutes");
const adminInquiryRoutes = require("./routes/adminInquiryRoutes");
const portfolioRoutes = require("./routes/portfolioRoutes");
const { errorHandler, notFoundHandler } = require("./middleware/errorHandler");

// Fail fast if critical secrets are missing.
["SESSION_SECRET", "DATABASE_URL"].forEach((key) => {
  if (!process.env[key]) {
    console.error(`FATAL: ${key} is not set. Copy .env.example to .env and fill it in.`);
    process.exit(1);
  }
});

const app = express();
const PORT = process.env.PORT || 5000;

// Trust the first proxy hop (needed on Render/Railway/Heroku-style hosts
// so req.ip and rate limiting see the real visitor IP, not the proxy's).
app.set("trust proxy", 1);

// ---------------------------------------------------------
// Security headers
// ---------------------------------------------------------
app.use(helmet());

// ---------------------------------------------------------
// CORS — only the configured frontend origin(s) may call this API.
// Set FRONTEND_URL in .env, comma-separated for multiple origins
// (e.g. your custom domain + a Netlify/Vercel preview URL).
// ---------------------------------------------------------
const allowedOrigins = (process.env.FRONTEND_URL || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: function (origin, callback) {
      // Allow server-to-server / same-origin requests with no Origin header
      // (curl, health checks, the admin panel if served from this backend).
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true, // required so the admin cookie is sent/received
  })
);

// ---------------------------------------------------------
// Body / cookie parsing
// ---------------------------------------------------------
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cookieParser());

// ---------------------------------------------------------
// Static file serving
// ---------------------------------------------------------
// Uploaded portfolio images
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// The admin dashboard (separate mini-app, does not touch the main site's
// files or design). Visit e.g. https://your-backend.com/admin
app.use("/admin", express.static(path.join(__dirname, "..", "frontend", "admin")));

// ---------------------------------------------------------
// API routes
// ---------------------------------------------------------
app.get("/api/health", (req, res) => res.json({ success: true, status: "ok" }));

app.use("/api/contact", contactRoutes);
app.use("/api/admin", authRoutes); // /api/admin/login, /logout, /me
app.use("/api/admin/inquiries", adminInquiryRoutes);
app.use("/api/portfolio", portfolioRoutes); // /api/portfolio, /api/portfolio/admin/*

// ---------------------------------------------------------
// 404 + error handling (must be last)
// ---------------------------------------------------------
app.use("/api", notFoundHandler);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`SwiftWeb NG backend running on port ${PORT}`);
});
