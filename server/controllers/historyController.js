const mongoose = require("mongoose");
require("../models/Artist");
const ListeningHistory = require("../models/ListeningHistory");
const Song = require("../models/Song");
const { sendServerError } = require("../utils/http");
const { parsePagination } = require("../utils/validation");

// Default and maximum number of history entries returned per request.
const DEFAULT_HISTORY_LIMIT = 50;
const MAX_HISTORY_LIMIT = 200;

const logSongPlay = async (req, res) => {
  try {
    const { songId } = req.body;

    if (!songId || !mongoose.isValidObjectId(songId)) {
      return res.status(400).json({ message: "Valid songId is required." });
    }

    const song = await Song.findById(songId);

    if (!song) {
      return res.status(404).json({ message: "Song not found." });
    }

    const historyEntry = await ListeningHistory.create({
      userId: req.user._id,
      songId,
    });

    await historyEntry.populate({
      path: "songId",
      select: "title artistId coverUrl duration fileUrl genre",
      populate: {
        path: "artistId",
        select: "name",
      },
    });

    return res.status(201).json(historyEntry);
  } catch (error) {
    return sendServerError(res, "Failed to log song play.", error);
  }
};

const getListeningHistory = async (req, res) => {
  try {
    const { limit } = parsePagination(req.query, {
      defaultLimit: DEFAULT_HISTORY_LIMIT,
      maxLimit: MAX_HISTORY_LIMIT,
    });

    const history = await ListeningHistory.find({ userId: req.user._id })
      .populate({
        path: "songId",
        select: "title artistId coverUrl duration fileUrl genre",
        populate: {
          path: "artistId",
          select: "name",
        },
      })
      .sort({ playedAt: -1 })
      .limit(limit);

    return res.json(history);
  } catch (error) {
    return sendServerError(res, "Failed to fetch listening history.", error);
  }
};

const clearListeningHistory = async (req, res) => {
  try {
    const result = await ListeningHistory.deleteMany({ userId: req.user._id });

    return res.json({
      message: "Listening history cleared.",
      deletedCount: result.deletedCount,
    });
  } catch (error) {
    return sendServerError(res, "Failed to clear listening history.", error);
  }
};

module.exports = {
  clearListeningHistory,
  getListeningHistory,
  logSongPlay,
};
