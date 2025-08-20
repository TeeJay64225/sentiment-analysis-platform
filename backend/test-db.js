// test-db.js - Test MongoDB connection
const mongoose = require('mongoose');
require('dotenv').config();

const testConnection = async () => {
    try {
        const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/sentiment-analysis';
        console.log('🔍 Testing MongoDB connection...');
        console.log('📍 URI:', mongoURI);
        
        await mongoose.connect(mongoURI, {
            useNewUrlParser: true,
            useUnifiedTopology: true,
        });
        
        console.log('✅ MongoDB connection successful!');
        console.log('📊 Database name:', mongoose.connection.name);
        console.log('🏠 Host:', mongoose.connection.host);
        console.log('🔌 Port:', mongoose.connection.port);
        
        // Test creating a simple document
        const testSchema = new mongoose.Schema({ test: String });
        const TestModel = mongoose.model('Test', testSchema);
        
        const testDoc = new TestModel({ test: 'Connection test' });
        await testDoc.save();
        console.log('✅ Test document created successfully');
        
        // Clean up
        await TestModel.deleteOne({ _id: testDoc._id });
        console.log('🧹 Test document cleaned up');
        
        await mongoose.connection.close();
        console.log('👋 Connection closed');
        
    } catch (error) {
        console.error('❌ MongoDB connection failed:', error.message);
        
        if (error.message.includes('ECONNREFUSED')) {
            console.log('\n💡 MongoDB is not running. Try:');
            console.log('   - macOS with Homebrew: brew services start mongodb-community');
            console.log('   - Ubuntu/Debian: sudo systemctl start mongod');
            console.log('   - Manual start: mongod');
            console.log('   - Or install MongoDB: https://docs.mongodb.com/manual/installation/');
        }
        
        process.exit(1);
    }
};

testConnection();