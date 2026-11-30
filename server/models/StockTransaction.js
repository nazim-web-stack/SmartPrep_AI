const mongoose = require('mongoose');

const StockTransactionSchema = new mongoose.Schema({
  restaurantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Restaurant',
    required: false
  },
  ingredientName: {
    type: String,
    required: true,
    trim: true
  },
  type: {
    type: String,
    enum: ['PURCHASE', 'CONSUMPTION', 'WASTAGE', 'ADJUSTMENT'],
    required: true
  },
  quantity: {
    type: Number,
    required: true
  },
  unit: {
    type: String,
    default: 'kg'
  },
  batchNumber: {
    type: String,
    default: 'GENERAL'
  },
  reason: {
    type: String,
    default: 'Operational Transaction'
  },
  recordedBy: {
    type: String,
    default: 'Kitchen Staff'
  },
  unitCost: {
    type: Number,
    default: 0
  },
  totalValue: {
    type: Number,
    default: 0
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.models.StockTransaction || mongoose.model('StockTransaction', StockTransactionSchema);
