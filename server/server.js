const express = require("express");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const cors = require("cors");
const analyticsRoutes = require("./routes/analyticsRoutes");
const artistRoutes = require("./routes/artistRoutes");
const authRoutes = require("./routes/authRoutes");
const historyRoutes = require("./routes/historyRoutes");
const playlistRoutes = require("./routes/playlistRoutes");
const recommendationRoutes = require("./routes/recommendationRoutes");
const songRoutes = require("./routes/songRoutes");
const userRoutes = require("./routes/userRoutes");
const { assertRequiredEnv, parseAllowedOrigins } = require("./config/env");
const { errorHandler, notFound } = require("./middleware/errorHandler");

const path = require("path");

// Load server/.env regardless of the directory the process was started from.
dotenv.config({ path: path.join(__dirname, ".env") });
assertRequiredEnv();

const app = express();
const PORT = process.env.PORT || 5000;

// Restrict browser access to CLIENT_ORIGIN when set (see .env.example).
app.use(cors({ origin: parseAllowedOrigins(process.env.CLIENT_ORIGIN) }));
app.use(express.json());

// Serve uploaded files (audio, covers) as static
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use("/api/auth", authRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/artists", artistRoutes);
app.use("/api/history", historyRoutes);
app.use("/api/playlists", playlistRoutes);
app.use("/api/recommendations", recommendationRoutes);
app.use("/api/songs", songRoutes);
app.use("/api/users", userRoutes);
// Legacy short paths for uploaded media; resolved from this file so the server
// works no matter which directory it is started from.
app.use("/songs", express.static(path.join(__dirname, "uploads", "audio")));
app.use("/covers", express.static(path.join(__dirname, "uploads", "covers")));

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// Must be registered after every route.
app.use("/api", notFound);
app.use(errorHandler);

// Connect to MongoDB before accepting requests. Previously the server listened
// even when the connection failed, so every request hung on Mongoose's
// command buffer and then failed with a confusing timeout.
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB connected");
    app.listen(PORT, () => {
      console.log(`RhythmicTunes server running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error("MongoDB connection error:", error.message);
    console.error("Check MONGO_URI in server/.env and that MongoDB is running (docs/SETUP.md).");
    process.exit(1);
  });
