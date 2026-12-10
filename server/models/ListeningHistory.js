const mongoose = require("mongoose");

const listeningHistorySchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  songId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Song",
    required: true,
  },
  playedAt: {
    type: Date,
    default: Date.now,
  },
});

// History pages, analytics and recommendations all filter by user and sort
// by most recent play; per-song cleanup on delete filters by songId.
listeningHistorySchema.index({ userId: 1, playedAt: -1 });
listeningHistorySchema.index({ songId: 1 });

module.exports = mongoose.model("ListeningHistory", listeningHistorySchema);
