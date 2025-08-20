// routes/analytics.js
const express = require('express');
const mongoose = require('mongoose');
const Review = require('../models/Review');
const auth = require('../middleware/auth');

const router = express.Router();

// Basic stats (free tier)
router.get('/stats', auth, async (req, res) => {
    try {
        const userId = req.user.id;
        
        // Basic aggregation
        const stats = await Review.aggregate([
            { $match: { userId: new mongoose.Types.ObjectId(userId) } },
            {
                $group: {
                    _id: null,
                    totalReviews: { $sum: 1 },
                    positiveCount: {
                        $sum: { $cond: [{ $eq: ['$sentiment', 'positive'] }, 1, 0] }
                    },
                    negativeCount: {
                        $sum: { $cond: [{ $eq: ['$sentiment', 'negative'] }, 1, 0] }
                    },
                    neutralCount: {
                        $sum: { $cond: [{ $eq: ['$sentiment', 'neutral'] }, 1, 0] }
                    },
                    avgConfidence: { $avg: '$confidence' },
                    avgRating: { $avg: '$rating' }
                }
            }
        ]);

        // Top products
        const topProducts = await Review.aggregate([
            { $match: { userId: new mongoose.Types.ObjectId(userId) } },
            {
                $group: {
                    _id: '$productId',
                    count: { $sum: 1 },
                    avgConfidence: { $avg: '$confidence' },
                    avgRating: { $avg: '$rating' },
                    positiveCount: {
                        $sum: { $cond: [{ $eq: ['$sentiment', 'positive'] }, 1, 0] }
                    },
                    negativeCount: {
                        $sum: { $cond: [{ $eq: ['$sentiment', 'negative'] }, 1, 0] }
                    }
                }
            },
            { $sort: { count: -1 } },
            { $limit: 10 }
        ]);

        const result = stats[0] || {
            totalReviews: 0,
            positiveCount: 0,
            negativeCount: 0,
            neutralCount: 0,
            avgConfidence: 0,
            avgRating: 0
        };

        res.json({
            totalReviews: result.totalReviews,
            sentimentBreakdown: {
                positive: result.positiveCount,
                negative: result.negativeCount,
                neutral: result.neutralCount
            },
            topProducts: topProducts.map(product => ({
                _id: product._id,
                count: product.count,
                avgConfidence: product.avgConfidence,
                avgRating: product.avgRating,
                sentimentRatio: product.count > 0 ? (product.positiveCount / product.count) : 0
            })),
            avgConfidence: result.avgConfidence,
            avgRating: result.avgRating
        });

    } catch (error) {
        console.error('Stats error:', error);
        res.status(500).json({ error: 'Failed to fetch statistics' });
    }
});

// Get recent activity
router.get('/recent', auth, async (req, res) => {
    try {
        const recentReviews = await Review.find({ userId: req.user.id })
            .sort({ createdAt: -1 })
            .limit(10)
            .select('productId reviewText sentiment confidence rating createdAt');

        res.json(recentReviews);
    } catch (error) {
        console.error('Recent activity error:', error);
        res.status(500).json({ error: 'Failed to fetch recent activity' });
    }
});

// Simple sentiment trends (last 7 days)
router.get('/trends', auth, async (req, res) => {
    try {
        const userId = req.user.id;
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

        const trends = await Review.aggregate([
            {
                $match: {
                    userId: new mongoose.Types.ObjectId(userId),
                    createdAt: { $gte: sevenDaysAgo }
                }
            },
            {
                $group: {
                    _id: {
                        date: {
                            $dateToString: {
                                format: '%Y-%m-%d',
                                date: '$createdAt'
                            }
                        },
                        sentiment: '$sentiment'
                    },
                    count: { $sum: 1 }
                }
            },
            {
                $group: {
                    _id: '$_id.date',
                    sentiments: {
                        $push: {
                            sentiment: '$_id.sentiment',
                            count: '$count'
                        }
                    }
                }
            },
            { $sort: { _id: 1 } }
        ]);

        // Transform data for frontend
        const trendsData = trends.map(day => {
            const result = {
                date: day._id,
                positive: 0,
                negative: 0,
                neutral: 0
            };
            
            day.sentiments.forEach(s => {
                result[s.sentiment] = s.count;
            });
            
            return result;
        });

        res.json(trendsData);

    } catch (error) {
        console.error('Trends error:', error);
        res.status(500).json({ error: 'Failed to fetch trends' });
    }
});

module.exports = router;