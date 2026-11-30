const mongoose = require('mongoose');

const WasteRecordSchema = new mongoose.Schema({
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
  quantity: {
    type: Number,
    required: true
  },
  unit: {
    type: String,
    default: 'kg'
  },
  reason: {
    type: String,
    enum: ['EXPIRED_BATCH', 'SPOILED_IN_STORAGE', 'OVER_PREPARED', 'BURNT_DROPPED'],
    required: true,
    default: 'EXPIRED_BATCH'
  },
  unitCost: {
    type: Number,
    required: true,
    default: 0
  },
  totalLoss: {
    type: Number,
    required: true,
    default: 0
  },
  notes: {
    type: String,
    default: ''
  },
  recordedBy: {
    type: String,
    default: 'Head Chef'
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.models.WasteRecord || mongoose.model('WasteRecord', WasteRecordSchema);
