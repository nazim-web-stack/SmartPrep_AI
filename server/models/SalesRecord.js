const mongoose = require('mongoose');

const SalesRecordSchema = new mongoose.Schema({
  restaurantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Restaurant',
    required: true,
    index: true
  },
  transactionDate: {
    type: Date,
    required: true,
    index: true
  },
  dishName: {
    type: String,
    required: true,
    trim: true,
    index: true
  },
  quantitySold: {
    type: Number,
    required: true,
    min: 0
  },
  unitPrice: {
    type: Number,
    default: 0
  },
  totalAmount: {
    type: Number,
    default: 0
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.models.SalesRecord || mongoose.model('SalesRecord', SalesRecordSchema);
