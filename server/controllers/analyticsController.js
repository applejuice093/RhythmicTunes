const {
  getGlobalTrends,
  getTopGenres,
  getUserActivity,
} = require("../services/analyticsService");
const { sendServerError } = require("../utils/http");

const getMyActivity = async (req, res) => {
  try {
    const activity = await getUserActivity(req.user._id);
    return res.json(activity);
  } catch (error) {
    // req.user._id comes from `protect`, so it is always a valid id here.
    return sendServerError(res, "Failed to fetch user activity.", error);
  }
};

const getMyTopGenres = async (req, res) => {
  try {
    const genres = await getTopGenres(req.user._id);
    return res.json(genres);
  } catch (error) {
    // req.user._id comes from `protect`, so it is always a valid id here.
    return sendServerError(res, "Failed to fetch top genres.", error);
  }
};

const getTrends = async (req, res) => {
  try {
    const trends = await getGlobalTrends();
    return res.json(trends);
  } catch (error) {
    return sendServerError(res, "Failed to fetch global trends.", error);
  }
};

module.exports = {
  getMyActivity,
  getMyTopGenres,
  getTrends,
};
