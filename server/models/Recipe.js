const mongoose = require('mongoose');

const RecipeSchema = new mongoose.Schema({
  restaurantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Restaurant',
    required: false
  },
  dishName: {
    type: String,
    required: true,
    trim: true
  },
  yieldFactor: {
    type: Number,
    required: true,
    default: 0.85 // Culinary Cooking Yield Factor
  },
  ingredients: [
    {
      name: { type: String, required: true },
      netQty: { type: Number, required: true },
      unit: { type: String, default: 'kg' }
    }
  ],
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.models.Recipe || mongoose.model('Recipe', RecipeSchema);
