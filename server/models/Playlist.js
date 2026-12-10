const mongoose = require("mongoose");

const playlistSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    playlistName: {
      type: String,
      required: true,
      trim: true,
      // Keep in sync with MAX_PLAYLIST_NAME_LENGTH in utils/validation.js
      maxlength: 100,
    },
    songs: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Song",
      },
    ],
    isPublic: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: {
      createdAt: true,
      updatedAt: false,
    },
  }
);

// "My playlists" lists a user's playlists newest first.
playlistSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model("Playlist", playlistSchema);
