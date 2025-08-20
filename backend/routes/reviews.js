// routes/reviews.js
const express = require('express');
const multer = require('multer');
const csv = require('csv-parser');
const fs = require('fs');
const path = require('path');
const Review = require('../models/Review');
const sentimentAnalyzer = require('../services/sentimentAnalysis');
const auth = require('../middleware/auth');
const { uploadLimit } = require('../middleware/rateLimit');

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadDir = './uploads';
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
        const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1E9)}-${file.originalname}`;
        cb(null, uniqueName);
    }
});

const upload = multer({
    storage: storage,
    limits: {
        fileSize: 10 * 1024 * 1024 // 10MB limit
    },
    fileFilter: (req, file, cb) => {
        if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
            cb(null, true);
        } else {
            cb(new Error('Only CSV files are allowed'), false);
        }
    }
});

// Upload and process CSV file
router.post('/upload', auth, uploadLimit, upload.single('csvFile'), async (req, res) => {
    let filePath = null;
    
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No CSV file uploaded' });
        }

        filePath = req.file.path;
        console.log('Processing file:', filePath);

        const reviews = [];
        
        // Parse CSV file
        await new Promise((resolve, reject) => {
            const results = [];
            
            fs.createReadStream(filePath)
                .pipe(csv({
                    // Handle different header formats
                    mapHeaders: ({ header }) => header.toLowerCase().trim()
                }))
                .on('data', (row) => {
                    // Clean and validate row data
                    const cleanRow = {};
                    Object.keys(row).forEach(key => {
                        cleanRow[key.trim()] = row[key];
                    });
                    
                    results.push(cleanRow);
                })
                .on('end', () => resolve(results))
                .on('error', (error) => reject(error));
        }).then(results => {
            // Process the results
            results.forEach(row => {
                // Handle different possible column names
                const reviewText = row['review_text'] || row['review text'] || row['text'] || row['content'];
                const rating = row['rating'] || row['score'] || row['stars'];
                const productId = row['product_id'] || row['product id'] || row['asin'] || row['id'];
                
                if (reviewText && rating && productId) {
                    reviews.push({
                        reviewText: reviewText.trim(),
                        rating: parseInt(rating),
                        productId: productId.toString().trim(),
                        metadata: {
                            helpful: parseInt(row['helpful']) || 0,
                            verified: row['verified'] === 'true' || row['verified'] === true || false,
                            reviewDate: row['review_date'] ? new Date(row['review_date']) : new Date()
                        }
                    });
                }
            });
        });

        if (reviews.length === 0) {
            return res.status(400).json({ 
                error: 'No valid reviews found in CSV file. Please ensure your CSV has columns: review_text, rating, product_id' 
            });
        }

        console.log(`Found ${reviews.length} valid reviews`);

        // Process reviews in batches for better performance
        const batchSize = 20; // Reduced batch size for reliability
        const processedReviews = [];

        for (let i = 0; i < reviews.length; i += batchSize) {
            const batch = reviews.slice(i, i + batchSize);
            const texts = batch.map(r => r.reviewText);
            
            console.log(`Processing batch ${Math.floor(i/batchSize) + 1}/${Math.ceil(reviews.length/batchSize)}`);
            
            // Analyze sentiment for batch
            const sentimentResults = await sentimentAnalyzer.batchAnalyze(texts);
            
            // Combine with review data
            for (let j = 0; j < batch.length; j++) {
                const review = batch[j];
                const sentiment = sentimentResults[j];
                
                processedReviews.push({
                    ...review,
                    sentiment: sentiment.sentiment,
                    confidence: sentiment.confidence,
                    userId: req.user.id
                });
            }
        }

        // Save to database
        const savedReviews = await Review.insertMany(processedReviews);

        // Calculate summary
        const summary = {
            positive: savedReviews.filter(r => r.sentiment === 'positive').length,
            negative: savedReviews.filter(r => r.sentiment === 'negative').length,
            neutral: savedReviews.filter(r => r.sentiment === 'neutral').length
        };

        res.json({
            message: 'Reviews processed successfully',
            count: savedReviews.length,
            summary: summary
        });

    } catch (error) {
        console.error('Upload error:', error);
        res.status(500).json({ 
            error: 'Failed to process reviews',
            details: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    } finally {
        // Clean up uploaded file
        if (filePath && fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
        }
    }
});

// Get user's reviews with filtering
router.get('/', auth, async (req, res) => {
    try {
        const { 
            sentiment, 
            productId, 
            page = 1, 
            limit = 20,
            sortBy = 'createdAt',
            sortOrder = 'desc'
        } = req.query;

        const query = { userId: req.user.id };
        
        if (sentiment) query.sentiment = sentiment;
        if (productId) query.productId = productId;

        const options = {
            page: parseInt(page),
            limit: Math.min(parseInt(limit), 100), // Max 100 items per page
            sort: { [sortBy]: sortOrder === 'desc' ? -1 : 1 }
        };

        const reviews = await Review.find(query)
            .sort(options.sort)
            .limit(options.limit)
            .skip((options.page - 1) * options.limit)
            .exec();

        const total = await Review.countDocuments(query);

        res.json({
            reviews,
            totalPages: Math.ceil(total / options.limit),
            currentPage: options.page,
            total,
            hasMore: (options.page * options.limit) < total
        });

    } catch (error) {
        console.error('Get reviews error:', error);
        res.status(500).json({ error: 'Failed to fetch reviews' });
    }
});

// Get single review
router.get('/:id', auth, async (req, res) => {
    try {
        const review = await Review.findOne({
            _id: req.params.id,
            userId: req.user.id
        });

        if (!review) {
            return res.status(404).json({ error: 'Review not found' });
        }

        res.json(review);
    } catch (error) {
        console.error('Get review error:', error);
        res.status(500).json({ error: 'Failed to fetch review' });
    }
});

// Delete review
router.delete('/:id', auth, async (req, res) => {
    try {
        const review = await Review.findOneAndDelete({
            _id: req.params.id,
            userId: req.user.id
        });

        if (!review) {
            return res.status(404).json({ error: 'Review not found' });
        }

        res.json({ message: 'Review deleted successfully' });
    } catch (error) {
        console.error('Delete review error:', error);
        res.status(500).json({ error: 'Failed to delete review' });
    }
});

module.exports = router;