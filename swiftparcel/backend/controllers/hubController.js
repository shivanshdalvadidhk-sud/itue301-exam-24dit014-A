const Hub = require('../models/Hub');
const cache = require('../utils/cache');

const HUBS_CACHE_KEY = 'hubs:all';

/**
 * GET /api/v1/hubs
 * Public endpoint returning all hubs, cached under 'hubs:all' for 60 seconds.
 */
const getHubs = async (req, res, next) => {
  try {
    const cachedHubs = cache.get(HUBS_CACHE_KEY);
    if (cachedHubs) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        data: cachedHubs,
      });
    }

    const hubs = await Hub.find().sort({ name: 1 }).lean();
    cache.set(HUBS_CACHE_KEY, hubs);
    res.set('X-Cache', 'MISS');

    return res.status(200).json({
      success: true,
      data: hubs,
    });
  } catch (err) {
    return next(err);
  }
};

/**
 * PATCH /api/v1/hubs/:id
 * Agent-only endpoint to toggle hub operational status and invalidate cache.
 */
const toggleHubOperational = async (req, res, next) => {
  try {
    const hub = await Hub.findById(req.params.id);
    if (!hub) {
      return res.status(404).json({
        success: false,
        message: 'Hub not found',
      });
    }

    hub.isOperational = !hub.isOperational;
    await hub.save();
    cache.del(HUBS_CACHE_KEY);

    return res.status(200).json({
      success: true,
      data: hub,
    });
  } catch (err) {
    return next(err);
  }
};

module.exports = { getHubs, toggleHubOperational };
