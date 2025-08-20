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