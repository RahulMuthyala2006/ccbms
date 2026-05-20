const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require("path");
const connectDB = require("./config/db");

dotenv.config();
connectDB();

const app = express();

// --- MIDDLEWARE ---
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// --- SERVING STATIC FILES ---
app.use(express.static(path.join(__dirname, "../public")));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// --- API ROUTES ---
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/complaints", require("./routes/complaintRoutes"));
app.use("/api/admin", require("./routes/adminRoutes"));

// --- FRONTEND PAGE ROUTES ---
const servePage = (pageName) => (req, res) => {
  res.sendFile(path.join(__dirname, "../public", "pages", `${pageName}.html`));
};

// Home/Landing
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "../public", "index.html"));
});

// Student Authentication & Recovery
app.get("/login", servePage("login"));
app.get("/register", servePage("register"));
app.get("/forgot-password", servePage("forgot-password"));
app.get("/reset-password", servePage("reset-password"));

// Student Features
app.get("/dashboard", servePage("dashboard"));
app.get("/complaint", servePage("complaint"));

// Admin Section
app.get("/admin-login", servePage("admin-login"));
app.get("/admin-dashboard", servePage("admin-dashboard"));

// --- 404 CATCH-ALL ---
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "../public", "index.html"));
});

// --- SERVER START ---
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`\n🚀 CCBMS System Active`);
  console.log(`🔗 Local Link: http://localhost:${PORT}`);
  console.log(`📂 Folder: ${__dirname}\n`);
});