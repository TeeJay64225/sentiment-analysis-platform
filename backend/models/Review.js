// models/Review.js
const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
    productId: {
        type: String,
        required: true,
        index: true,
        trim: true
    },
    reviewText: {
        type: String,
        required: true,
        maxlength: 5000,
        trim: true
    },
    rating: {
        type: Number,
        min: 1,
        max: 5,
        required: true
    },
    sentiment: {
        type: String,
        enum: ['positive', 'negative', 'neutral'],
        required: true
    },
    confidence: {
        type: Number,
        min: 0,
        max: 1,
        required: true
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    metadata: {
        helpful: {
            type: Number,
            default: 0
        },
        verified: {
            type: Boolean,
            default: false
        },
        reviewDate: {
            type: Date,
            default: Date.now
        }
    },
    processedAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

// Compound indexes for efficient queries
reviewSchema.index({ userId: 1, sentiment: 1 });
reviewSchema.index({ productId: 1, sentiment: 1 });
reviewSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Review', reviewSchema);