const mongoose = require('mongoose');

const RestaurantSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide restaurant name'],
    trim: true
  },
  cuisineType: {
    type: String,
    default: 'Fast Food & Grill'
  },
  city: {
    type: String,
    default: 'Sahiwal'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.models.Restaurant || mongoose.model('Restaurant', RestaurantSchema);
