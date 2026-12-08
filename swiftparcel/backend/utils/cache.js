const NodeCache = require('node-cache');

// Shared cache instance with 60-second TTL for hub listings
const cache = new NodeCache({ stdTTL: 60, checkperiod: 60 });

module.exports = cache;
