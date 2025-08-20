// middleware/rateLimit.js
const { RateLimiterMemory } = require('rate-limiter-flexible');

// Rate limiter for file uploads
const uploadLimiter = new RateLimiterMemory({
    keyGenerator: (req) => req.ip,
    points: 5, // 5 uploads
    duration: 300, // per 5 minutes
});

// Rate limiter for API requests
const apiLimiter = new RateLimiterMemory({
    keyGenerator: (req) => req.ip,
    points: 100, // 100 requests
    duration: 60, // per minute
});

const uploadLimit = async (req, res, next) => {
    try {
        await uploadLimiter.consume(req.ip);
        next();
    } catch (rejRes) {
        res.status(429).json({
            error: 'Too many upload attempts',
            retryAfter: Math.round(rejRes.msBeforeNext) || 1,
        });
    }
};

const apiLimit = async (req, res, next) => {
    try {
        await apiLimiter.consume(req.ip);
        next();
    } catch (rejRes) {
        res.status(429).json({
            error: 'Too many requests',
            retryAfter: Math.round(rejRes.msBeforeNext) || 1,
        });
    }
};

module.exports = {
    uploadLimit,
    apiLimit
};