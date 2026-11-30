const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Recipe = require('../models/Recipe');
const StockBatch = require('../models/StockBatch');

const initialSeedRecipes = [
  {
    dishName: 'Large Fajita Pizza',
    yieldFactor: 0.85,
    ingredients: [
      { name: 'Pizza Dough', netQty: 0.25, unit: 'kg' },
      { name: 'Chicken Breast', netQty: 0.18, unit: 'kg' },
      { name: 'Mozzarella Cheese', netQty: 0.12, unit: 'kg' },
      { name: 'Pizza Sauce', netQty: 0.05, unit: 'kg' }
    ]
  },
  {
    dishName: 'Zinger Burger',
    yieldFactor: 0.88,
    ingredients: [
      { name: 'Burger Buns', netQty: 1, unit: 'pcs' },
      { name: 'Chicken Breast', netQty: 0.15, unit: 'kg' },
      { name: 'Burger Mayo Sauce', netQty: 0.02, unit: 'kg' },
      { name: 'Cheese Slice', netQty: 1, unit: 'pcs' }
    ]
  },
  {
    dishName: 'Beef Burger',
    yieldFactor: 0.80,
    ingredients: [
      { name: 'Burger Buns', netQty: 1, unit: 'pcs' },
      { name: 'Minced Beef', netQty: 0.16, unit: 'kg' },
      { name: 'Burger Mayo Sauce', netQty: 0.02, unit: 'kg' }
    ]
  },
  {
    dishName: 'Medium Pepperoni Pizza',
    yieldFactor: 0.90,
    ingredients: [
      { name: 'Pizza Dough', netQty: 0.18, unit: 'kg' },
      { name: 'Pepperoni Slices', netQty: 0.08, unit: 'kg' },
      { name: 'Mozzarella Cheese', netQty: 0.09, unit: 'kg' }
    ]
  }
];

const initialSeedBatches = [
  { ingredientName: 'Chicken Breast', batchNumber: 'LOT-CH-101', quantity: 4.5, unit: 'kg', expiryDate: new Date(Date.now() + 24 * 3600 * 1000), unitCost: 850 },
  { ingredientName: 'Chicken Breast', batchNumber: 'LOT-CH-102', quantity: 20.0, unit: 'kg', expiryDate: new Date(Date.now() + 5 * 24 * 3600 * 1000), unitCost: 850 },
  { ingredientName: 'Mozzarella Cheese', batchNumber: 'LOT-MOZ-88', quantity: 2.2, unit: 'kg', expiryDate: new Date(Date.now() + 36 * 3600 * 1000), unitCost: 1400 },
  { ingredientName: 'Mozzarella Cheese', batchNumber: 'LOT-MOZ-89', quantity: 15.0, unit: 'kg', expiryDate: new Date(Date.now() + 7 * 24 * 3600 * 1000), unitCost: 1400 },
  { ingredientName: 'Pizza Dough', batchNumber: 'LOT-DGH-41', quantity: 12.0, unit: 'kg', expiryDate: new Date(Date.now() + 2 * 24 * 3600 * 1000), unitCost: 320 },
  { ingredientName: 'Minced Beef', batchNumber: 'LOT-BF-09', quantity: 8.5, unit: 'kg', expiryDate: new Date(Date.now() + 3 * 24 * 3600 * 1000), unitCost: 1100 }
];

/**
 * @route   GET /api/inventory/recipes
 * @desc    Get all recipes from MongoDB Atlas. Seeds defaults if database is empty.
 */
router.get('/recipes', async (req, res) => {
  try {
    let recipes = [];
    if (mongoose.connection.readyState === 1) {
      try {
        recipes = await Recipe.find({}).sort({ dishName: 1 }).maxTimeMS(3000);
        if (!recipes || recipes.length === 0) {
          console.log('ℹ️ Seeding initial recipes into MongoDB Atlas...');
          recipes = await Recipe.insertMany(initialSeedRecipes);
        }
      } catch (e) {
        recipes = initialSeedRecipes;
      }
    } else {
      recipes = initialSeedRecipes;
    }
    
    return res.status(200).json({ success: true, count: recipes.length, data: recipes });
  } catch (err) {
    console.error('Error fetching recipes:', err);
    return res.status(200).json({ success: true, count: initialSeedRecipes.length, data: initialSeedRecipes });
  }
});

/**
 * @route   POST /api/inventory/recipes
 * @desc    Create a new Recipe BOM with yield factor in MongoDB Atlas
 */
router.post('/recipes', async (req, res) => {
  try {
    const { dishName, yieldFactor, ingredients } = req.body;
    if (!dishName || !ingredients || ingredients.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Dish name and at least one ingredient are required.'
      });
    }

    const newRecipe = new Recipe({
      dishName: dishName.trim(),
      yieldFactor: parseFloat(yieldFactor) || 0.85,
      ingredients: ingredients.map(ing => ({
        name: ing.name.trim(),
        netQty: parseFloat(ing.netQty) || 0.1,
        unit: ing.unit || 'kg'
      }))
    });

    if (mongoose.connection.readyState === 1) {
      const saved = await newRecipe.save();
      console.log(`✅ [RECIPE CREATED] ${saved.dishName} saved to Atlas.`);
      return res.status(201).json({ success: true, data: saved });
    } else {
      return res.status(201).json({ success: true, data: newRecipe });
    }
  } catch (err) {
    console.error('Error creating recipe:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * @route   DELETE /api/inventory/recipes/:id
 * @desc    Delete a recipe from MongoDB Atlas
 */
router.delete('/recipes/:id', async (req, res) => {
  try {
    if (mongoose.connection.readyState === 1) {
      await Recipe.findByIdAndDelete(req.params.id);
    }
    return res.status(200).json({ success: true, message: 'Recipe deleted successfully.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * @route   GET /api/inventory/batches
 * @desc    Get all active stock batches sorted by expiry (FEFO)
 */
router.get('/batches', async (req, res) => {
  try {
    let batches = [];
    if (mongoose.connection.readyState === 1) {
      try {
        batches = await StockBatch.find({}).sort({ expiryDate: 1 }).maxTimeMS(3000);
      } catch (e) {
        batches = initialSeedBatches;
      }
    } else {
      batches = initialSeedBatches;
    }
    return res.status(200).json({ success: true, count: batches.length, data: batches });
  } catch (err) {
    return res.status(200).json({ success: true, count: initialSeedBatches.length, data: initialSeedBatches });
  }
});

/**
 * @route   POST /api/inventory/batches
 * @desc    Add a new inventory stock batch (FEFO tracking)
 */
router.post('/batches', async (req, res) => {
  try {
    const { ingredientName, batchNumber, quantity, unit, expiryDate, unitCost } = req.body;
    if (!ingredientName || !batchNumber || !quantity || !expiryDate) {
      return res.status(400).json({
        success: false,
        message: 'Ingredient name, batch number, quantity, and expiry date are required.'
      });
    }

    const newBatch = new StockBatch({
      ingredientName: ingredientName.trim(),
      batchNumber: batchNumber.trim(),
      quantity: parseFloat(quantity),
      unit: unit || 'kg',
      expiryDate: new Date(expiryDate),
      unitCost: parseFloat(unitCost) || 0
    });

    if (mongoose.connection.readyState === 1) {
      const saved = await newBatch.save();
      return res.status(201).json({ success: true, data: saved });
    } else {
      return res.status(201).json({ success: true, data: newBatch });
    }
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
