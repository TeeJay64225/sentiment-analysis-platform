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