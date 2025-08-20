# Complete Sentiment Analysis Platform for Product Reviews

## Table of Contents
1. [Project Overview](#project-overview)
2. [Project Structure](#project-structure)
3. [Setup and Installation](#setup-and-installation)
4. [Backend Implementation](#backend-implementation)
5. [Frontend Implementation](#frontend-implementation)
6. [Database Schema](#database-schema)
7. [Dataset Usage](#dataset-usage)
8. [How It All Works Together](#how-it-all-works-together)
9. [Running the Application](#running-the-application)

## Project Overview

This platform analyzes customer reviews to determine sentiment (positive, negative, neutral) and provides insights through an interactive dashboard. It includes:

- **AI-powered sentiment analysis** using Hugging Face Transformers
- **Interactive React dashboard** for viewing insights
- **Payment integration** with Paystack for premium features
- **MongoDB database** for storing reviews and analytics
- **RESTful API** built with Node.js and Express

### Key Features:
- Upload and analyze review datasets
- Real-time sentiment classification
- Visual analytics dashboard
- Premium analytics behind paywall
- Export functionality for insights

## Project Structure

```
sentiment-analysis-platform/
├── backend/
│   ├── models/
│   │   ├── Review.js
│   │   ├── User.js
│   │   └── Payment.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── reviews.js
│   │   ├── analytics.js
│   │   └── payment.js
│   ├── middleware/
│   │   ├── auth.js
│   │   └── premium.js
│   ├── services/
│   │   ├── sentimentAnalysis.js
│   │   └── dataProcessor.js
│   ├── utils/
│   │   └── database.js
│   ├── uploads/
│   ├── server.js
│   ├── package.json
│   └── .env
├── frontend/
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── components/
│   │   │   ├── Dashboard.js
│   │   │   ├── UploadReviews.js
│   │   │   ├── Analytics.js
│   │   │   ├── PremiumGate.js
│   │   │   └── Navigation.js
│   │   ├── services/
│   │   │   ├── api.js
│   │   │   └── paystack.js
│   │   ├── utils/
│   │   │   └── charts.js
│   │   ├── App.js
│   │   ├── index.js
│   │   └── App.css
│   ├── package.json
│   └── .env
├── python-ml/
│   ├── sentiment_analyzer.py
│   ├── model_trainer.py
│   ├── requirements.txt
│   └── dataset_processor.py
├── docs/
│   └── API.md
└── README.md
```

## Setup and Installation

### Prerequisites
- Node.js (v16+)
- Python (3.8+)
- MongoDB
- Git

### Step 1: Clone and Setup
```bash
git clone <your-repo>
cd sentiment-analysis-platform
```

### Step 2: Backend Setup
```bash
cd backend
npm init -y
npm install express mongoose cors dotenv bcryptjs jsonwebtoken multer csv-parser axios helmet morgan rate-limiter-flexible
npm install --save-dev nodemon
```

### Step 3: Frontend Setup
```bash
cd ../frontend
npx create-react-app .
npm install axios recharts react-router-dom lucide-react
```

### Step 4: Python ML Setup
```bash
cd ../python-ml
pip install transformers torch pandas numpy scikit-learn flask requests python-dotenv
```

### Step 5: Environment Variables

**Backend (.env):**
```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://localhost:27017/sentiment-analysis
JWT_SECRET=your-super-secret-jwt-key
PAYSTACK_SECRET_KEY=your-paystack-secret-key
PAYSTACK_PUBLIC_KEY=your-paystack-public-key
PYTHON_ML_API=http://localhost:5001
```

**Frontend (.env):**
```env
REACT_APP_API_URL=http://localhost:5000
REACT_APP_PAYSTACK_PUBLIC_KEY=your-paystack-public-key
```

## Backend Implementation

### 1. Server Setup (server.js)

```javascript
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const reviewRoutes = require('./routes/reviews');
const analyticsRoutes = require('./routes/analytics');
const paymentRoutes = require('./routes/payment');

const app = express();

// Security middleware
app.use(helmet());
app.use(cors({
    origin: process.env.NODE_ENV === 'production' 
        ? 'your-production-domain' 
        : 'http://localhost:3000',
    credentials: true
}));

// Logging
app.use(morgan('combined'));

// Body parsing
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/payment', paymentRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ 
        error: 'Something went wrong!',
        details: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
});

// Database connection
mongoose.connect(process.env.MONGODB_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
})
.then(() => console.log('MongoDB connected successfully'))
.catch(err => console.error('MongoDB connection error:', err));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
```

**Why this structure?**
- **Security**: Helmet adds security headers, CORS handles cross-origin requests
- **Middleware**: Morgan logs requests, express.json() parses JSON bodies
- **Error handling**: Centralized error handling for better debugging
- **Database**: Mongoose provides MongoDB object modeling

### 2. Database Models

**models/Review.js:**
```javascript
const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
    productId: {
        type: String,
        required: true,
        index: true
    },
    reviewText: {
        type: String,
        required: true,
        maxlength: 5000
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
        required: true
    },
    metadata: {
        helpful: Number,
        verified: Boolean,
        reviewDate: Date
    },
    processedAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true,
    index: { userId: 1, productId: 1 }
});

// Compound indexes for efficient queries
reviewSchema.index({ userId: 1, sentiment: 1 });
reviewSchema.index({ productId: 1, sentiment: 1 });

module.exports = mongoose.model('Review', reviewSchema);
```

**models/User.js:**
```javascript
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
    password: {
        type: String,
        required: true,
        minlength: 6
    },
    isPremium: {
        type: Boolean,
        default: false
    },
    premiumExpiresAt: {
        type: Date
    },
    apiUsage: {
        reviewsProcessed: {
            type: Number,
            default: 0
        },
        lastReset: {
            type: Date,
            default: Date.now
        }
    }
}, {
    timestamps: true
});

// Hash password before saving
userSchema.pre('save', async function(next) {
    if (!this.isModified('password')) return next();
    this.password = await bcrypt.hash(this.password, 12);
    next();
});

// Compare password method
userSchema.methods.comparePassword = async function(candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
};

// Check if premium is active
userSchema.methods.isPremiumActive = function() {
    return this.isPremium && (!this.premiumExpiresAt || this.premiumExpiresAt > new Date());
};

module.exports = mongoose.model('User', userSchema);
```

**Why these models?**
- **Review**: Stores processed reviews with sentiment analysis results
- **User**: Handles authentication and premium status tracking
- **Indexes**: Optimize database queries for common operations
- **Validation**: Ensures data integrity with mongoose validators

### 3. Sentiment Analysis Service

**services/sentimentAnalysis.js:**
```javascript
const axios = require('axios');

class SentimentAnalyzer {
    constructor() {
        this.pythonApiUrl = process.env.PYTHON_ML_API || 'http://localhost:5001';
    }

    async analyzeSentiment(text) {
        try {
            const response = await axios.post(`${this.pythonApiUrl}/analyze`, {
                text: text
            }, {
                timeout: 30000 // 30 second timeout
            });

            return {
                sentiment: response.data.sentiment,
                confidence: response.data.confidence,
                scores: response.data.scores
            };
        } catch (error) {
            console.error('Sentiment analysis error:', error.message);
            
            // Fallback to simple rule-based analysis if ML service is down
            return this.fallbackAnalysis(text);
        }
    }

    async batchAnalyze(reviews) {
        try {
            const response = await axios.post(`${this.pythonApiUrl}/batch-analyze`, {
                reviews: reviews
            }, {
                timeout: 120000 // 2 minute timeout for batch processing
            });

            return response.data.results;
        } catch (error) {
            console.error('Batch analysis error:', error.message);
            
            // Process individually as fallback
            const results = [];
            for (const review of reviews) {
                results.push(await this.analyzeSentiment(review));
            }
            return results;
        }
    }

    fallbackAnalysis(text) {
        // Simple rule-based sentiment analysis as backup
        const positiveWords = ['good', 'great', 'excellent', 'amazing', 'love', 'perfect', 'best'];
        const negativeWords = ['bad', 'terrible', 'awful', 'hate', 'worst', 'horrible', 'disappointing'];
        
        const lowercaseText = text.toLowerCase();
        let positiveScore = 0;
        let negativeScore = 0;

        positiveWords.forEach(word => {
            if (lowercaseText.includes(word)) positiveScore++;
        });

        negativeWords.forEach(word => {
            if (lowercaseText.includes(word)) negativeScore++;
        });

        if (positiveScore > negativeScore) {
            return { sentiment: 'positive', confidence: 0.6, scores: { positive: 0.6, negative: 0.2, neutral: 0.2 } };
        } else if (negativeScore > positiveScore) {
            return { sentiment: 'negative', confidence: 0.6, scores: { positive: 0.2, negative: 0.6, neutral: 0.2 } };
        } else {
            return { sentiment: 'neutral', confidence: 0.5, scores: { positive: 0.3, negative: 0.3, neutral: 0.4 } };
        }
    }
}

module.exports = new SentimentAnalyzer();
```

**How it works:**
- **Primary**: Uses Python ML service with Hugging Face transformers
- **Fallback**: Simple rule-based analysis if ML service fails
- **Batch processing**: Handles multiple reviews efficiently
- **Error handling**: Graceful degradation when services are unavailable

### 4. Review Processing Routes

**routes/reviews.js:**
```javascript
const express = require('express');
const multer = require('multer');
const csv = require('csv-parser');
const fs = require('fs');
const path = require('path');
const Review = require('../models/Review');
const sentimentAnalyzer = require('../services/sentimentAnalysis');
const auth = require('../middleware/auth');
const rateLimit = require('../middleware/rateLimit');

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
        cb(null, `${Date.now()}-${file.originalname}`);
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
router.post('/upload', auth, rateLimit.uploadLimit, upload.single('csvFile'), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No CSV file uploaded' });
        }

        const reviews = [];
        const filePath = req.file.path;

        // Parse CSV file
        await new Promise((resolve, reject) => {
            fs.createReadStream(filePath)
                .pipe(csv())
                .on('data', (row) => {
                    // Expecting columns: review_text, rating, product_id
                    if (row.review_text && row.rating && row.product_id) {
                        reviews.push({
                            reviewText: row.review_text.trim(),
                            rating: parseInt(row.rating),
                            productId: row.product_id.trim(),
                            metadata: {
                                helpful: parseInt(row.helpful) || 0,
                                verified: row.verified === 'true',
                                reviewDate: row.review_date ? new Date(row.review_date) : new Date()
                            }
                        });
                    }
                })
                .on('end', resolve)
                .on('error', reject);
        });

        // Clean up uploaded file
        fs.unlinkSync(filePath);

        if (reviews.length === 0) {
            return res.status(400).json({ error: 'No valid reviews found in CSV file' });
        }

        // Process reviews in batches for better performance
        const batchSize = 50;
        const processedReviews = [];

        for (let i = 0; i < reviews.length; i += batchSize) {
            const batch = reviews.slice(i, i + batchSize);
            const texts = batch.map(r => r.reviewText);
            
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

        res.json({
            message: 'Reviews processed successfully',
            count: savedReviews.length,
            summary: {
                positive: savedReviews.filter(r => r.sentiment === 'positive').length,
                negative: savedReviews.filter(r => r.sentiment === 'negative').length,
                neutral: savedReviews.filter(r => r.sentiment === 'neutral').length
            }
        });

    } catch (error) {
        console.error('Upload error:', error);
        res.status(500).json({ error: 'Failed to process reviews' });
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
            limit: parseInt(limit),
            sort: { [sortBy]: sortOrder === 'desc' ? -1 : 1 }
        };

        const reviews = await Review.find(query)
            .sort(options.sort)
            .limit(options.limit * 1)
            .skip((options.page - 1) * options.limit)
            .exec();

        const total = await Review.countDocuments(query);

        res.json({
            reviews,
            totalPages: Math.ceil(total / options.limit),
            currentPage: options.page,
            total
        });

    } catch (error) {
        console.error('Get reviews error:', error);
        res.status(500).json({ error: 'Failed to fetch reviews' });
    }
});

module.exports = router;
```

**How CSV processing works:**
1. **File Upload**: Multer handles file upload and validation
2. **CSV Parsing**: csv-parser streams and processes CSV data
3. **Batch Processing**: Reviews processed in batches for efficiency
4. **Sentiment Analysis**: Each batch sent to ML service
5. **Database Storage**: Processed reviews saved to MongoDB

## Frontend Implementation

### 1. Main App Component

**src/App.js:**
```javascript
import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Navigation from './components/Navigation';
import Dashboard from './components/Dashboard';
import UploadReviews from './components/UploadReviews';
import Analytics from './components/Analytics';
import Login from './components/Login';
import Register from './components/Register';
import api from './services/api';
import './App.css';

function App() {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Check if user is logged in on app start
        const token = localStorage.getItem('token');
        if (token) {
            api.setAuthToken(token);
            fetchUser();
        } else {
            setLoading(false);
        }
    }, []);

    const fetchUser = async () => {
        try {
            const response = await api.get('/auth/me');
            setUser(response.data.user);
        } catch (error) {
            localStorage.removeItem('token');
            api.setAuthToken(null);
        }
        setLoading(false);
    };

    const login = async (email, password) => {
        try {
            const response = await api.post('/auth/login', { email, password });
            const { token, user } = response.data;
            
            localStorage.setItem('token', token);
            api.setAuthToken(token);
            setUser(user);
            
            return { success: true };
        } catch (error) {
            return { 
                success: false, 
                error: error.response?.data?.error || 'Login failed' 
            };
        }
    };

    const logout = () => {
        localStorage.removeItem('token');
        api.setAuthToken(null);
        setUser(null);
    };

    if (loading) {
        return (
            <div className="loading-screen">
                <div className="loading-spinner"></div>
                <p>Loading...</p>
            </div>
        );
    }

    return (
        <Router>
            <div className="App">
                {user && <Navigation user={user} onLogout={logout} />}
                
                <main className="main-content">
                    <Routes>
                        {!user ? (
                            <>
                                <Route path="/login" element={<Login onLogin={login} />} />
                                <Route path="/register" element={<Register onLogin={login} />} />
                                <Route path="*" element={<Navigate to="/login" />} />
                            </>
                        ) : (
                            <>
                                <Route path="/" element={<Dashboard user={user} />} />
                                <Route path="/upload" element={<UploadReviews />} />
                                <Route path="/analytics" element={<Analytics user={user} />} />
                                <Route path="*" element={<Navigate to="/" />} />
                            </>
                        )}
                    </Routes>
                </main>
            </div>
        </Router>
    );
}

export default App;
```

### 2. Dashboard Component

**src/components/Dashboard.js:**
```javascript
import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { TrendingUp, MessageSquare, ThumbsUp, ThumbsDown } from 'lucide-react';
import api from '../services/api';

const Dashboard = ({ user }) => {
    const [stats, setStats] = useState(null);
    const [recentReviews, setRecentReviews] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchDashboardData();
    }, []);

    const fetchDashboardData = async () => {
        try {
            const [statsResponse, reviewsResponse] = await Promise.all([
                api.get('/analytics/stats'),
                api.get('/reviews?limit=5&sortBy=createdAt&sortOrder=desc')
            ]);

            setStats(statsResponse.data);
            setRecentReviews(reviewsResponse.data.reviews);
        } catch (error) {
            console.error('Failed to fetch dashboard data:', error);
        }
        setLoading(false);
    };

    if (loading) {
        return <div className="loading">Loading dashboard...</div>;
    }

    const sentimentData = [
        { name: 'Positive', value: stats?.sentimentBreakdown?.positive || 0, color: '#22C55E' },
        { name: 'Negative', value: stats?.sentimentBreakdown?.negative || 0, color: '#EF4444' },
        { name: 'Neutral', value: stats?.sentimentBreakdown?.neutral || 0, color: '#6B7280' }
    ];

    const productData = stats?.topProducts?.map(product => ({
        name: product._id,
        reviews: product.count,
        avgSentiment: product.avgConfidence
    })) || [];

    return (
        <div className="dashboard">
            <div className="dashboard-header">
                <h1>Sentiment Analysis Dashboard</h1>
                <p>Welcome back, {user.email}!</p>
            </div>

            {/* Stats Cards */}
            <div className="stats-grid">
                <div className="stat-card">
                    <div className="stat-icon">
                        <MessageSquare />
                    </div>
                    <div className="stat-content">
                        <h3>{stats?.totalReviews || 0}</h3>
                        <p>Total Reviews</p>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon positive">
                        <ThumbsUp />
                    </div>
                    <div className="stat-content">
                        <h3>{stats?.sentimentBreakdown?.positive || 0}</h3>
                        <p>Positive Reviews</p>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon negative">
                        <ThumbsDown />
                    </div>
                    <div className="stat-content">
                        <h3>{stats?.sentimentBreakdown?.negative || 0}</h3>
                        <p>Negative Reviews</p>
                    </div>
                </div>

                <div className="stat-card">
                    <div className="stat-icon">
                        <TrendingUp />
                    </div>
                    <div className="stat-content">
                        <h3>{((stats?.sentimentBreakdown?.positive / stats?.totalReviews) * 100 || 0).toFixed(1)}%</h3>
                        <p>Satisfaction Rate</p>
                    </div>
                </div>
            </div>

            {/* Charts */}
            <div className="charts-grid">
                <div className="chart-container">
                    <h3>Sentiment Distribution</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <PieChart>
                            <Pie
                                data={sentimentData}
                                cx="50%"
                                cy="50%"
                                outerRadius={80}
                                dataKey="value"
                                label={({ name, value }) => `${name}: ${value}`}
                            >
                                {sentimentData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                ))}
                            </Pie>
                            <Tooltip />
                        </PieChart>
                    </ResponsiveContainer>
                </div>

                <div className="chart-container">
                    <h3>Top Products by Review Count</h3>
                    <ResponsiveContainer width="100%" height={300}>
                        <BarChart data={productData.slice(0, 5)}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="name" />
                            <YAxis />
                            <Tooltip />
                            <Bar dataKey="reviews" fill="#3B82F6" />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Recent Reviews */}
            <div className="recent-reviews">
                <h3>Recent Reviews</h3>
                <div className="reviews-list">
                    {recentReviews.map(review => (
                        <div key={review._id} className="review-item">
                            <div className="review-header">
                                <span className={`sentiment-badge ${review.sentiment}`}>
                                    {review.sentiment}
                                </span>
                                <span className="confidence">
                                    {(review.confidence * 100).toFixed(1)}% confidence
                                </span>
                            </div>
                            <p className="review-text">
                                {review.reviewText.length > 150 
                                    ? review.reviewText.substring(0, 150) + '...'
                                    : review.reviewText
                                }
                            </p>
                            <div className="review-meta">
                                <span>Product: {review.productId}</span>
                                <span>Rating: {review.rating}/5</span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
```

**Why this dashboard design?**
- **Overview**: Key metrics at a glance with stat cards
- **Visualizations**: Charts show sentiment distribution and top products
- **Recent Activity**: Latest reviews for quick monitoring
- **Responsive**: Charts adapt to different screen sizes

## Python ML Implementation

### sentiment_analyzer.py
```python
from transformers import pipeline
from flask import Flask, request, jsonify
import logging
import os
from datetime import datetime

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = Flask(__name__)

class SentimentAnalyzer:
    def __init__(self):
        """Initialize the sentiment analysis pipeline using Hugging Face transformers"""
        try:
            # Use a pre-trained model specifically for sentiment analysis
            self.sentiment_pipeline = pipeline(
                "sentiment-analysis",
                model="cardiffnlp/twitter-roberta-base-sentiment-latest",
                return_all_scores=True
            )
            logger.info("Sentiment analysis model loaded successfully")
        except Exception as e:
            logger.error(f"Error loading model: {e}")
            # Fallback to a simpler model
            self.sentiment_pipeline = pipeline(
                "sentiment-analysis",
                model="distilbert-base-uncased-finetuned-sst-2-english",
                return_all_scores=True
            )

    def analyze_sentiment(self, text):
        """
        Analyze sentiment of a single text
        Returns: dict with sentiment, confidence, and detailed scores
        """
        try:
            # Clean and preprocess text
            cleaned_text = self._preprocess_text(text)
            
            # Get predictions
            results = self.sentiment_pipeline(cleaned_text)[0]
            
            # Convert to our format
            sentiment_scores = {}
            max_score = 0
            predicted_sentiment = ""
            
            for result in results:
                label = result['label'].lower()
                score = result['score']
                
                # Map model labels to our sentiment categories
                if label in ['positive', 'pos']:
                    sentiment_scores['positive'] = score
                elif label in ['negative', 'neg']:
                    sentiment_scores['negative'] = score
                else:
                    sentiment_scores['neutral'] = score
                
                if score > max_score:
                    max_score = score
                    predicted_sentiment = self._map_sentiment(label)
            
            # Ensure all sentiment categories are present
            if 'positive' not in sentiment_scores:
                sentiment_scores['positive'] = 0.0
            if 'negative' not in sentiment_scores:
                sentiment_scores['negative'] = 0.0
            if 'neutral' not in sentiment_scores:
                sentiment_scores['neutral'] = 0.0
            
            return {
                'sentiment': predicted_sentiment,
                'confidence': max_score,
                'scores': sentiment_scores,
                'processed_at': datetime.now().isoformat()
            }
            
        except Exception as e:
            logger.error(f"Error analyzing sentiment: {e}")
            return {
                'sentiment': 'neutral',
                'confidence': 0.5,
                'scores': {'positive': 0.33, 'negative': 0.33, 'neutral': 0.34},
                'error': str(e)
            }
    
    def _preprocess_text(self, text):
        """Clean and preprocess text for analysis"""
        if not text:
            return ""
        
        # Remove excessive whitespace and normalize
        cleaned = ' '.join(text.split())
        
        # Truncate if too long (model limitations)
        max_length = 512
        if len(cleaned) > max_length:
            cleaned = cleaned[:max_length]
        
        return cleaned
    
    def _map_sentiment(self, label):
        """Map model labels to our sentiment categories"""
        label = label.lower()
        if label in ['positive', 'pos', 'label_2']:
            return 'positive'
        elif label in ['negative', 'neg', 'label_0']:
            return 'negative'
        else:
            return 'neutral'

# Initialize analyzer
analyzer = SentimentAnalyzer()

@app.route('/analyze', methods=['POST'])
def analyze_single():
    """Analyze sentiment for a single text"""
    try:
        data = request.get_json()
        text = data.get('text', '')
        
        if not text:
            return jsonify({'error': 'No text provided'}), 400
        
        result = analyzer.analyze_sentiment(text)
        return jsonify(result)
        
    except Exception as e:
        logger.error(f"Error in analyze endpoint: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/batch-analyze', methods=['POST'])
def analyze_batch():
    """Analyze sentiment for multiple texts"""
    try:
        data = request.get_json()
        reviews = data.get('reviews', [])
        
        if not reviews:
            return jsonify({'error': 'No reviews provided'}), 400
        
        results = []
        for review in reviews:
            result = analyzer.analyze_sentiment(review)
            results.append(result)
        
        return jsonify({'results': results})
        
    except Exception as e:
        logger.error(f"Error in batch analyze endpoint: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'healthy',
        'model_loaded': analyzer.sentiment_pipeline is not None,
        'timestamp': datetime.now().isoformat()
    })

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5001, debug=False)
```

**How the ML service works:**
- **Hugging Face Transformers**: Uses pre-trained models for accurate sentiment analysis
- **Preprocessing**: Cleans text and handles edge cases
- **Batch Processing**: Efficiently handles multiple reviews
- **Error Handling**: Graceful fallback when models fail
- **REST API**: Flask provides endpoints for the Node.js backend

### 3. Upload Component with Progress Tracking

**src/components/UploadReviews.js:**
```javascript
import React, { useState } from 'react';
import { Upload, FileText, AlertCircle, CheckCircle } from 'lucide-react';
import api from '../services/api';

const UploadReviews = () => {
    const [file, setFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [progress, setProgress] = useState(0);
    const [result, setResult] = useState(null);
    const [error, setError] = useState('');

    const handleFileSelect = (event) => {
        const selectedFile = event.target.files[0];
        if (selectedFile) {
            if (selectedFile.type === 'text/csv' || selectedFile.name.endsWith('.csv')) {
                setFile(selectedFile);
                setError('');
                setResult(null);
            } else {
                setError('Please select a CSV file');
                setFile(null);
            }
        }
    };

    const handleUpload = async () => {
        if (!file) {
            setError('Please select a file first');
            return;
        }

        setUploading(true);
        setProgress(0);
        setError('');

        const formData = new FormData();
        formData.append('csvFile', file);

        try {
            // Simulate progress for better UX
            const progressInterval = setInterval(() => {
                setProgress(prev => {
                    if (prev >= 90) {
                        clearInterval(progressInterval);
                        return prev;
                    }
                    return prev + 10;
                });
            }, 500);

            const response = await api.post('/reviews/upload', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            });

            clearInterval(progressInterval);
            setProgress(100);
            setResult(response.data);
            setFile(null);

        } catch (error) {
            setError(error.response?.data?.error || 'Upload failed');
            setProgress(0);
        }

        setUploading(false);
    };

    const downloadSample = () => {
        // Create sample CSV content
        const sampleData = `review_text,rating,product_id,helpful,verified,review_date
"This product is amazing! Great quality and fast shipping.",5,PROD001,15,true,2024-01-15
"Terrible quality, broke after one day. Very disappointed.",1,PROD002,3,true,2024-01-14
"Decent product for the price. Nothing special but works fine.",3,PROD001,8,false,2024-01-13
"Love this! Exactly what I was looking for. Highly recommend.",5,PROD003,22,true,2024-01-12
"Poor customer service and late delivery. Product is okay.",2,PROD002,5,true,2024-01-11`;

        const blob = new Blob([sampleData], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'sample_reviews.csv';
        a.click();
        window.URL.revokeObjectURL(url);
    };

    return (
        <div className="upload-container">
            <div className="upload-header">
                <h2>Upload Product Reviews</h2>
                <p>Upload a CSV file containing product reviews for sentiment analysis</p>
            </div>

            {/* File Format Info */}
            <div className="format-info">
                <h3>Required CSV Format:</h3>
                <div className="format-example">
                    <p><strong>Required columns:</strong></p>
                    <ul>
                        <li><code>review_text</code> - The review content</li>
                        <li><code>rating</code> - Numeric rating (1-5)</li>
                        <li><code>product_id</code> - Product identifier</li>
                    </ul>
                    <p><strong>Optional columns:</strong></p>
                    <ul>
                        <li><code>helpful</code> - Number of helpful votes</li>
                        <li><code>verified</code> - Whether purchase is verified (true/false)</li>
                        <li><code>review_date</code> - Date of review (YYYY-MM-DD)</li>
                    </ul>
                </div>
                <button onClick={downloadSample} className="download-sample-btn">
                    <FileText size={16} />
                    Download Sample CSV
                </button>
            </div>

            {/* Upload Area */}
            <div className="upload-area">
                <div className={`file-drop-zone ${file ? 'has-file' : ''}`}>
                    <input
                        type="file"
                        accept=".csv"
                        onChange={handleFileSelect}
                        id="file-input"
                        style={{ display: 'none' }}
                    />
                    <label htmlFor="file-input" className="file-input-label">
                        <Upload size={48} />
                        {file ? (
                            <div className="file-info">
                                <p><strong>{file.name}</strong></p>
                                <p>{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                            </div>
                        ) : (
                            <div>
                                <p>Click to select CSV file or drag and drop</p>
                                <p className="file-hint">Maximum file size: 10MB</p>
                            </div>
                        )}
                    </label>
                </div>

                {file && !uploading && (
                    <button onClick={handleUpload} className="upload-btn">
                        Start Analysis
                    </button>
                )}
            </div>

            {/* Progress Bar */}
            {uploading && (
                <div className="progress-container">
                    <div className="progress-bar">
                        <div 
                            className="progress-fill" 
                            style={{ width: `${progress}%` }}
                        ></div>
                    </div>
                    <p>Processing reviews... {progress}%</p>
                </div>
            )}

            {/* Error Display */}
            {error && (
                <div className="error-message">
                    <AlertCircle size={20} />
                    <span>{error}</span>
                </div>
            )}

            {/* Success Result */}
            {result && (
                <div className="success-message">
                    <CheckCircle size={20} />
                    <div className="result-details">
                        <h3>Analysis Complete!</h3>
                        <p>Processed {result.count} reviews successfully</p>
                        <div className="sentiment-summary">
                            <div className="sentiment-item positive">
                                <span className="label">Positive:</span>
                                <span className="count">{result.summary.positive}</span>
                            </div>
                            <div className="sentiment-item negative">
                                <span className="label">Negative:</span>
                                <span className="count">{result.summary.negative}</span>
                            </div>
                            <div className="sentiment-item neutral">
                                <span className="label">Neutral:</span>
                                <span className="count">{result.summary.neutral}</span>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default UploadReviews;
```

### 4. Premium Analytics with Paystack Integration

**src/components/Analytics.js:**
```javascript
import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { Crown, TrendingUp, Download, Calendar } from 'lucide-react';
import PremiumGate from './PremiumGate';
import api from '../services/api';

const Analytics = ({ user }) => {
    const [analytics, setAnalytics] = useState(null);
    const [timeRange, setTimeRange] = useState('7d');
    const [loading, setLoading] = useState(true);
    const [showPaywall, setShowPaywall] = useState(false);

    useEffect(() => {
        fetchAnalytics();
    }, [timeRange]);

    const fetchAnalytics = async () => {
        try {
            const response = await api.get(`/analytics/detailed?timeRange=${timeRange}`);
            setAnalytics(response.data);
        } catch (error) {
            if (error.response?.status === 403) {
                setShowPaywall(true);
            }
            console.error('Failed to fetch analytics:', error);
        }
        setLoading(false);
    };

    const handleUpgrade = () => {
        setShowPaywall(true);
    };

    const handlePaymentSuccess = () => {
        setShowPaywall(false);
        fetchAnalytics(); // Refresh data after payment
    };

    const exportData = async () => {
        try {
            const response = await api.get('/analytics/export', {
                responseType: 'blob'
            });
            
            const blob = new Blob([response.data], { type: 'text/csv' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `sentiment_analysis_${timeRange}.csv`;
            a.click();
            window.URL.revokeObjectURL(url);
        } catch (error) {
            console.error('Export failed:', error);
        }
    };

    if (loading) {
        return <div className="loading">Loading analytics...</div>;
    }

    if (showPaywall) {
        return (
            <PremiumGate 
                feature="Advanced Analytics"
                onClose={() => setShowPaywall(false)}
                onSuccess={handlePaymentSuccess}
            />
        );
    }

    if (!user.isPremium && !analytics) {
        return (
            <div className="analytics-container">
                <div className="premium-prompt">
                    <Crown size={48} />
                    <h2>Premium Analytics</h2>
                    <p>Unlock detailed analytics including:</p>
                    <ul>
                        <li>Time-based sentiment trends</li>
                        <li>Advanced product insights</li>
                        <li>Confidence score analysis</li>
                        <li>Data export functionality</li>
                        <li>Custom date ranges</li>
                    </ul>
                    <button onClick={handleUpgrade} className="upgrade-btn">
                        Upgrade to Premium
                    </button>
                </div>
            </div>
        );
    }

    const timeRangeOptions = [
        { value: '7d', label: 'Last 7 days' },
        { value: '30d', label: 'Last 30 days' },
        { value: '90d', label: 'Last 90 days' },
        { value: '1y', label: 'Last year' }
    ];

    return (
        <div className="analytics-container">
            <div className="analytics-header">
                <h2>Advanced Analytics</h2>
                <div className="analytics-controls">
                    <select 
                        value={timeRange} 
                        onChange={(e) => setTimeRange(e.target.value)}
                        className="time-range-select"
                    >
                        {timeRangeOptions.map(option => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                    <button onClick={exportData} className="export-btn">
                        <Download size={16} />
                        Export Data
                    </button>
                </div>
            </div>

            {/* Sentiment Trends */}
            <div className="chart-section">
                <h3>Sentiment Trends Over Time</h3>
                <ResponsiveContainer width="100%" height={400}>
                    <LineChart data={analytics?.sentimentTrends || []}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="date" />
                        <YAxis />
                        <Tooltip />
                        <Line type="monotone" dataKey="positive" stroke="#22C55E" strokeWidth={2} />
                        <Line type="monotone" dataKey="negative" stroke="#EF4444" strokeWidth={2} />
                        <Line type="monotone" dataKey="neutral" stroke="#6B7280" strokeWidth={2} />
                    </LineChart>
                </ResponsiveContainer>
            </div>

            {/* Confidence Distribution */}
            <div className="chart-section">
                <h3>Prediction Confidence Distribution</h3>
                <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={analytics?.confidenceDistribution || []}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="range" />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="count" fill="#3B82F6" />
                    </BarChart>
                </ResponsiveContainer>
            </div>

            {/* Product Performance */}
            <div className="product-insights">
                <h3>Product Performance Insights</h3>
                <div className="insights-grid">
                    {analytics?.productInsights?.map(product => (
                        <div key={product.productId} className="insight-card">
                            <h4>{product.productId}</h4>
                            <div className="insight-metrics">
                                <div className="metric">
                                    <span className="metric-label">Total Reviews:</span>
                                    <span className="metric-value">{product.totalReviews}</span>
                                </div>
                                <div className="metric">
                                    <span className="metric-label">Avg Rating:</span>
                                    <span className="metric-value">{product.avgRating.toFixed(1)}</span>
                                </div>
                                <div className="metric">
                                    <span className="metric-label">Sentiment Score:</span>
                                    <span className={`metric-value sentiment-${product.overallSentiment}`}>
                                        {product.sentimentScore.toFixed(1)}%
                                    </span>
                                </div>
                            </div>
                            <div className="sentiment-breakdown">
                                <div className="sentiment-bar">
                                    <div 
                                        className="positive-bar" 
                                        style={{ width: `${product.sentimentBreakdown.positive}%` }}
                                    ></div>
                                    <div 
                                        className="neutral-bar" 
                                        style={{ width: `${product.sentimentBreakdown.neutral}%` }}
                                    ></div>
                                    <div 
                                        className="negative-bar" 
                                        style={{ width: `${product.sentimentBreakdown.negative}%` }}
                                    ></div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default Analytics;
```

### 5. Payment Integration Component

**src/components/PremiumGate.js:**
```javascript
import React, { useState } from 'react';
import { PaystackButton } from 'react-paystack';
import { Crown, X, Check } from 'lucide-react';
import api from '../services/api';

const PremiumGate = ({ feature, onClose, onSuccess }) => {
    const [loading, setLoading] = useState(false);
    const [plan, setPlan] = useState('monthly');

    const plans = {
        monthly: {
            amount: 2000, // 20 USD in kobo (Paystack uses kobo for NGN)
            duration: '1 month',
            features: [
                'Advanced analytics dashboard',
                'Unlimited review processing',
                'Data export functionality',
                'Priority support',
                'Custom date ranges'
            ]
        },
        yearly: {
            amount: 20000, // 200 USD in kobo (discounted)
            duration: '12 months',
            features: [
                'All monthly features',
                '2 months free',
                'Advanced API access',
                'Custom integrations',
                'Dedicated support'
            ]
        }
    };

    const handlePaymentSuccess = async (reference) => {
        setLoading(true);
        try {
            await api.post('/payment/verify', {
                reference: reference.reference,
                plan: plan
            });
            
            onSuccess();
        } catch (error) {
            console.error('Payment verification failed:', error);
            alert('Payment verification failed. Please contact support.');
        }
        setLoading(false);
    };

    const paymentConfig = {
        reference: `premium_${Date.now()}`,
        email: 'user@example.com', // This should come from user context
        amount: plans[plan].amount,
        publicKey: process.env.REACT_APP_PAYSTACK_PUBLIC_KEY,
        currency: 'USD',
        metadata: {
            plan: plan,
            feature: feature
        }
    };

    return (
        <div className="premium-gate-overlay">
            <div className="premium-gate-modal">
                <div className="modal-header">
                    <h2>
                        <Crown size={24} />
                        Upgrade to Premium
                    </h2>
                    <button onClick={onClose} className="close-btn">
                        <X size={20} />
                    </button>
                </div>

                <div className="modal-content">
                    <p className="feature-description">
                        Unlock <strong>{feature}</strong> and get access to all premium features.
                    </p>

                    {/* Plan Selection */}
                    <div className="plan-selection">
                        <div className="plan-tabs">
                            <button 
                                className={`plan-tab ${plan === 'monthly' ? 'active' : ''}`}
                                onClick={() => setPlan('monthly')}
                            >
                                Monthly
                            </button>
                            <button 
                                className={`plan-tab ${plan === 'yearly' ? 'active' : ''}`}
                                onClick={() => setPlan('yearly')}
                            >
                                Yearly
                                <span className="discount-badge">Save 17%</span>
                            </button>
                        </div>

                        <div className="selected-plan">
                            <div className="plan-price">
                                ${plans[plan].amount / 100}
                                <span className="plan-duration">/{plans[plan].duration}</span>
                            </div>
                            
                            <ul className="plan-features">
                                {plans[plan].features.map((feature, index) => (
                                    <li key={index}>
                                        <Check size={16} />
                                        {feature}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>

                    {/* Payment Button */}
                    <div className="payment-section">
                        {loading ? (
                            <div className="payment-loading">Processing...</div>
                        ) : (
                            <PaystackButton
                                {...paymentConfig}
                                text={`Upgrade for ${plans[plan].amount / 100}`}
                                onSuccess={handlePaymentSuccess}
                                onClose={() => console.log('Payment closed')}
                                className="paystack-button"
                            />
                        )}
                        
                        <p className="payment-note">
                            Secure payment powered by Paystack. Cancel anytime.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default PremiumGate;
```

## Dataset Usage and Processing

### How the Amazon Reviews Dataset is Used

The project is designed to work with the Amazon Reviews dataset from Kaggle. Here's how it processes the data:

**Expected Dataset Format:**
```csv
review_text,rating,product_id,helpful,verified,review_date
"This product is amazing!",5,B001,15,true,2024-01-15
"Poor quality, broke quickly",1,B002,3,true,2024-01-14
```

**Processing Pipeline:**

1. **Upload**: Users upload CSV files through the React frontend
2. **Validation**: Backend validates file format and required columns
3. **Parsing**: CSV parser extracts review data row by row
4. **Batch Processing**: Reviews processed in batches of 50 for efficiency
5. **ML Analysis**: Each batch sent to Python ML service for sentiment analysis
6. **Storage**: Results stored in MongoDB with metadata
7. **Analytics**: Aggregated data used for dashboard insights

**Sample Data Processor (backend/services/dataProcessor.js):**
```javascript
const csv = require('csv-parser');
const fs = require('fs');

class DataProcessor {
    static async processCSV(filePath) {
        const reviews = [];
        
        return new Promise((resolve, reject) => {
            fs.createReadStream(filePath)
                .pipe(csv({
                    // Handle different column name variations
                    mapHeaders: ({ header }) => {
                        const headerMap = {
                            'review_text': 'reviewText',
                            'Review_Text': 'reviewText',
                            'text': 'reviewText',
                            'product_id': 'productId',
                            'Product_ID': 'productId',
                            'asin': 'productId',
                            'rating': 'rating',
                            'Rating': 'rating',
                            'overall': 'rating'
                        };
                        return headerMap[header] || header;
                    }
                }))
                .on('data', (row) => {
                    // Validate and clean data
                    if (this.validateRow(row)) {
                        reviews.push(this.cleanRow(row));
                    }
                })
                .on('end', () => resolve(reviews))
                .on('error', reject);
        });
    }
    
    static validateRow(row) {
        return row.reviewText && 
               row.rating && 
               row.productId &&
               row.reviewText.trim().length > 0;
    }
    
    static cleanRow(row) {
        return {
            reviewText: row.reviewText.trim(),
            rating: parseInt(row.rating),
            productId: row.productId.trim(),
            metadata: {
                helpful: parseInt(row.helpful) || 0,
                verified: row.verified === 'true' || row.verified === true,
                reviewDate: row.review_date ? new Date(row.review_date) : new Date()
            }
        };
    }
}

module.exports = DataProcessor;
```

## How Everything Works Together

### 1. **Data Flow:**
```
CSV Upload → Backend Validation → Python ML Service → MongoDB Storage → React Dashboard
```

### 2. **User Journey:**
1. User registers/logs in
2. Uploads CSV file with reviews
3. Backend processes file and analyzes sentiment
4. Results stored in database
5. User views insights on dashboard
6. Premium users access advanced analytics

### 3. **Technology Integration:**

**Frontend (React):**
- Handles user interactions
- Displays charts and analytics
- Manages authentication state
- Integrates Paystack for payments

**Backend (Node.js):**
- RESTful API endpoints
- File upload handling
- Authentication with JWT
- Database operations
- Communication with ML service

**ML Service (Python):**
- Hugging Face transformer models
- Batch sentiment analysis
- REST API with Flask
- Error handling and fallbacks

**Database (MongoDB):**
- Stores user data and reviews
- Indexes for efficient queries
- Aggregation for analytics

### 4. **Security Features:**
- JWT authentication
- File upload validation
- Rate limiting
- Input sanitization
- Premium feature gating

## Running the Application

### 1. Start MongoDB:
```bash
mongod
```

### 2. Start Python ML Service:
```bash
cd python-ml
python sentiment_analyzer.py
```

### 3. Start Backend:
```bash
cd backend
npm run dev
```

### 4. Start Frontend:
```bash
cd frontend
npm start
```

### 5. Access the Application:
- Frontend: http://localhost:3000
- Backend API: http://localhost:5000
- ML Service: http://localhost:5001

## Styling (App.css)

```css
/* Global Styles */
* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
}

body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
    line-height: 1.6;
    color: #333;
    background-color: #f8fafc;
}

.App {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
}

/* Navigation */
.navigation {
    background: white;
    border-bottom: 1px solid #e2e8f0;
    padding: 0 2rem;
    box-shadow: 0 1px 3px rgba(0,0,0,0.1);
}

.nav-content {
    display: flex;
    justify-content: space-between;
    align-items: center;
    max-width: 1200px;
    margin: 0 auto;
    height: 64px;
}

.nav-logo {
    font-size: 1.5rem;
    font-weight: bold;
    color: #3b82f6;
}

.nav-links {
    display: flex;
    gap: 2rem;
    list-style: none;
}

.nav-links a {
    text-decoration: none;
    color: #64748b;
    padding: 0.5rem 1rem;
    border-radius: 6px;
    transition: all 0.2s;
}

.nav-links a:hover,
.nav-links a.active {
    color: #3b82f6;
    background-color: #eff6ff;
}

/* Dashboard */
.dashboard {
    padding: 2rem;
    max-width: 1200px;
    margin: 0 auto;
    width: 100%;
}

.dashboard-header {
    margin-bottom: 2rem;
}

.dashboard-header h1 {
    font-size: 2rem;
    margin-bottom: 0.5rem;
    color: #1e293b;
}

.stats-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
    gap: 1.5rem;
    margin-bottom: 2rem;
}

.stat-card {
    background: white;
    padding: 1.5rem;
    border-radius: 12px;
    box-shadow: 0 1px 3px rgba(0,0,0,0.1);
    display: flex;
    align-items: center;
    gap: 1rem;
}

.stat-icon {
    padding: 0.75rem;
    border-radius: 8px;
    background-color: #eff6ff;
    color: #3b82f6;
}

.stat-icon.positive {
    background-color: #dcfce7;
    color: #22c55e;
}

.stat-icon.negative {
    backgroun