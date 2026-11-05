const mongoose = require("mongoose");
const Artist = require("../models/Artist");
const ListeningHistory = require("../models/ListeningHistory");
const Playlist = require("../models/Playlist");
const Song = require("../models/Song");
const User = require("../models/User");
const { searchSpotifyTracks } = require("../services/spotifyService");
const { attachSongsToPlayCounts } = require("../utils/recommendationEngine");
const { getSearchQuery, isSafeMediaUrl } = require("../utils/validation");

// Upper bound on local search results so a one-letter query can't return the
// whole catalog in one response.
const MAX_SEARCH_RESULTS = 50;

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const getAllSongs = async (req, res) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
    const skip = (page - 1) * limit;

    const [songs, total] = await Promise.all([
      Song.find()
        .populate("artistId", "name")
        .sort({ releaseDate: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Song.countDocuments(),
    ]);

    return res.json({
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      songs,
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch songs.", error: error.message });
  }
};

const getSongById = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid song ID." });
    }

    const song = await Song.findById(req.params.id).populate("artistId", "name");

    if (!song) {
      return res.status(404).json({ message: "Song not found." });
    }

    return res.json(song);
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch song.", error: error.message });
  }
};

const searchSongs = async (req, res) => {
  try {
    const query = getSearchQuery(req.query.q);

    if (!query) {
      return res.status(400).json({ message: "Search query is required." });
    }

    const searchRegex = new RegExp(escapeRegex(query), "i");
    const songs = await Song.find({
      $or: [{ title: searchRegex }, { genre: searchRegex }],
    })
      .populate("artistId", "name")
      .sort({ releaseDate: -1, createdAt: -1 })
      .limit(MAX_SEARCH_RESULTS);

    return res.json(songs);
  } catch (error) {
    return res.status(500).json({ message: "Failed to search songs.", error: error.message });
  }
};

const externalSearchSongs = async (req, res) => {
  try {
    const query = getSearchQuery(req.query.q);
    if (!query) {
      return res.status(400).json({ message: "Search query is required." });
    }
    const results = await searchSpotifyTracks(query);
    return res.json(results);
  } catch (error) {
    // The failure is upstream (iTunes), not in this server: 504 on timeout,
    // 502 for any other upstream problem.
    const timedOut = error.name === "TimeoutError" || error.name === "AbortError";
    return res.status(timedOut ? 504 : 502).json({
      message: timedOut ? "External search timed out." : "External search failed.",
    });
  }
};

const createSong = async (req, res) => {
  try {
    const { title, artistId, album, genre, duration, releaseDate, fileUrl, coverUrl } = req.body;

    if (!title || !artistId || duration === undefined || duration === null || !fileUrl) {
      return res.status(400).json({
        message: "Title, artistId, duration, and fileUrl are required.",
      });
    }

    if (!mongoose.isValidObjectId(artistId)) {
      return res.status(400).json({ message: "Invalid artist ID." });
    }

    if (!isSafeMediaUrl(fileUrl)) {
      return res.status(400).json({ message: "fileUrl must be an http(s) URL or an /uploads path." });
    }

    if (coverUrl && !isSafeMediaUrl(coverUrl)) {
      return res.status(400).json({ message: "coverUrl must be an http(s) URL or an /uploads path." });
    }

    const artist = await Artist.findById(artistId);

    if (!artist) {
      return res.status(404).json({ message: "Artist not found." });
    }

    const durationInSeconds = Number(duration);

    if (Number.isNaN(durationInSeconds) || durationInSeconds < 0) {
      return res.status(400).json({ message: "Duration must be a non-negative number." });
    }

    let parsedReleaseDate;
    if (releaseDate) {
      parsedReleaseDate = new Date(releaseDate);

      if (Number.isNaN(parsedReleaseDate.getTime())) {
        return res.status(400).json({ message: "Release date must be a valid date." });
      }
    }

    const song = await Song.create({
      title,
      artistId,
      album,
      genre,
      duration: durationInSeconds,
      ...(parsedReleaseDate ? { releaseDate: parsedReleaseDate } : {}),
      fileUrl,
      coverUrl,
    });

    await song.populate("artistId", "name");

    return res.status(201).json(song);
  } catch (error) {
    return res.status(500).json({ message: "Failed to create song.", error: error.message });
  }
};

const getTrendingSongs = async (req, res) => {
  try {
    const playCounts = await ListeningHistory.aggregate([
      {
        $group: {
          _id: "$songId",
          playCount: { $sum: 1 },
        },
      },
      { $sort: { playCount: -1 } },
      { $limit: 10 },
    ]);

    const songIds = playCounts.map((item) => item._id).filter(Boolean);
    const songs = await Song.find({ _id: { $in: songIds } }).populate("artistId", "name");
    const trendingSongs = attachSongsToPlayCounts(playCounts, songs);

    return res.json(trendingSongs);
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch trending songs.", error: error.message });
  }
};

const likeSong = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid song ID." });
    }

    const song = await Song.findById(req.params.id).select("_id");

    if (!song) {
      return res.status(404).json({ message: "Song not found." });
    }

    await User.findByIdAndUpdate(req.user._id, {
      $addToSet: { likedSongs: song._id },
    });

    return res.json({
      liked: true,
      songId: song._id,
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to like song.", error: error.message });
  }
};

const unlikeSong = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid song ID." });
    }

    const song = await Song.findById(req.params.id).select("_id");

    if (!song) {
      return res.status(404).json({ message: "Song not found." });
    }

    await User.findByIdAndUpdate(req.user._id, {
      $pull: { likedSongs: song._id },
    });

    return res.json({
      liked: false,
      songId: song._id,
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to unlike song.", error: error.message });
  }
};

const getLikedSongs = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .select("likedSongs")
      .populate({
        path: "likedSongs",
        populate: {
          path: "artistId",
          select: "name",
        },
      });

    return res.json(user?.likedSongs || []);
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch liked songs.", error: error.message });
  }
};

const deleteSong = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid song ID." });
    }

    const song = await Song.findById(req.params.id);
    if (!song) {
      return res.status(404).json({ message: "Song not found." });
    }

    // Remove dangling references so playlists, liked songs and history don't
    // keep pointing at a song that no longer exists.
    await Promise.all([
      Song.deleteOne({ _id: song._id }),
      Playlist.updateMany({ songs: song._id }, { $pull: { songs: song._id } }),
      User.updateMany({ likedSongs: song._id }, { $pull: { likedSongs: song._id } }),
      ListeningHistory.deleteMany({ songId: song._id }),
    ]);

    return res.json({ message: "Song deleted successfully." });
  } catch (error) {
    return res.status(500).json({ message: "Failed to delete song.", error: error.message });
  }
};

module.exports = {
  createSong,
  deleteSong,
  externalSearchSongs,
  getAllSongs,
  getLikedSongs,
  getSongById,
  getTrendingSongs,
  likeSong,
  searchSongs,
  unlikeSong,
};
