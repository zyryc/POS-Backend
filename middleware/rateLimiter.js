const rateLimit = require('express-rate-limit');
const { RedisStore } = require('rate-limit-redis');
const redis = require('../config/redis');
const { RATE_LIMIT_WINDOW, RATE_LIMIT_MAX } = require('../config/constants');

// Helper to adapt ioredis to what rate-limit-redis expects
const sendCommand = async (...args) => {
  // ioredis expects command name in lowercase and args as array
  const [command, ...rest] = args;
  return redis.call(command, ...rest);
};

// General API limiter
const limiter = rateLimit({
  store: new RedisStore({
    sendCommand,
    prefix: 'rl:',
  }),
  windowMs: RATE_LIMIT_WINDOW * 60 * 1000, // minutes to ms
  max: RATE_LIMIT_MAX,
  message: {
    success: false,
    message: 'Too many requests, please try again later',
  },
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    const whitelist = (process.env.RATE_LIMIT_WHITELIST || '').split(',');
    return whitelist.includes(req.ip);
  },
});

// Stricter limiter for authentication routes
const authLimiter = rateLimit({
  store: new RedisStore({
    sendCommand,
    prefix: 'rl:auth:',
  }),
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  message: {
    success: false,
    message: 'Too many login attempts, please try again after 15 minutes',
  },
});

module.exports = { limiter, authLimiter };
