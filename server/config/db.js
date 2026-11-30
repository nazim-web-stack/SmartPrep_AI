const mongoose = require('mongoose');

// Disable buffering so queries don't hang for 10000ms if connection is delayed
mongoose.set('bufferCommands', false);

const connectDB = async () => {
  try {
    let uri = process.env.MONGODB_URI || 'mongodb+srv://smartprep_admin:fa23bcs132c6smartprep@cluster0.dcxrj6t.mongodb.net/smartprep_admin?retryWrites=true&w=majority';
    
    if (!uri.includes('retryWrites=')) {
      uri += (uri.includes('?') ? '&' : '?') + 'retryWrites=true&w=majority';
    }

    // Force IPv4 to prevent Windows / ISP IPv6 handshake drops (read ECONNRESET)
    const options = {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
      family: 4
    };

    const conn = await mongoose.connect(uri, options);
    console.log(`🌿 Connected to MongoDB Atlas Cloud: ${conn.connection.host} (${conn.connection.name})`);
    return true;
  } catch (err) {
    console.error('❌ MongoDB Atlas Handshake Error:', err.message);
    console.log('ℹ️ Resilient Safe Mode active: App will respond immediately without 10s timeouts.');
    return false;
  }
};

mongoose.connection.on('disconnected', () => {
  console.warn('⚠️ Atlas connection dropped. Auto-reconnecting...');
});

mongoose.connection.on('reconnected', () => {
  console.log('✅ Atlas reconnected successfully.');
});

module.exports = connectDB;
