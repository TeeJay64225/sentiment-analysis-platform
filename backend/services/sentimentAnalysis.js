// services/sentimentAnalysis.js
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
        const positiveWords = ['good', 'great', 'excellent', 'amazing', 'love', 'perfect', 'best', 'awesome', 'fantastic', 'wonderful'];
        const negativeWords = ['bad', 'terrible', 'awful', 'hate', 'worst', 'horrible', 'disappointing', 'poor', 'useless', 'garbage'];
        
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
            return { 
                sentiment: 'positive', 
                confidence: Math.min(0.6 + (positiveScore * 0.1), 0.9), 
                scores: { positive: 0.7, negative: 0.2, neutral: 0.1 } 
            };
        } else if (negativeScore > positiveScore) {
            return { 
                sentiment: 'negative', 
                confidence: Math.min(0.6 + (negativeScore * 0.1), 0.9), 
                scores: { positive: 0.2, negative: 0.7, neutral: 0.1 } 
            };
        } else {
            return { 
                sentiment: 'neutral', 
                confidence: 0.5, 
                scores: { positive: 0.3, negative: 0.3, neutral: 0.4 } 
            };
        }
    }
}

module.exports = new SentimentAnalyzer();