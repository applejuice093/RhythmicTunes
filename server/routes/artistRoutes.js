const express = require("express");
const {
  createArtist,
  getAllArtists,
  getArtistById,
  toggleFollowArtist,
} = require("../controllers/artistController");
const { adminOnly, optionalAuth, protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/", getAllArtists);
router.get("/:id", optionalAuth, getArtistById);
// Creating artists is part of catalog management, like POST /api/songs.
router.post("/", protect, adminOnly, createArtist);
router.post("/:id/follow", protect, toggleFollowArtist);

module.exports = router;
