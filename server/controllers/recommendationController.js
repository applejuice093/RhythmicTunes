const {
  historyBasedRecommendations,
  playlistBasedRecommendations,
  trendBasedRecommendations,
} = require("../utils/recommendationEngine");
const { sendServerError } = require("../utils/http");

const getHistoryRecommendations = async (req, res) => {
  try {
    const recommendations = await historyBasedRecommendations(req.user._id);
    return res.json(recommendations);
  } catch (error) {
    return sendServerError(res, "Failed to fetch history-based recommendations.", error);
  }
};

const getTrendingRecommendations = async (req, res) => {
  try {
    const recommendations = await trendBasedRecommendations();
    return res.json(recommendations);
  } catch (error) {
    return sendServerError(res, "Failed to fetch trending recommendations.", error);
  }
};

const getPlaylistRecommendations = async (req, res) => {
  try {
    const recommendations = await playlistBasedRecommendations(req.user._id);
    return res.json(recommendations);
  } catch (error) {
    return sendServerError(res, "Failed to fetch playlist-based recommendations.", error);
  }
};

module.exports = {
  getHistoryRecommendations,
  getPlaylistRecommendations,
  getTrendingRecommendations,
};
