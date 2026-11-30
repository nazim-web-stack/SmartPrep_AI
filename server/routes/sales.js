const express = require('express');
const router = express.Router();
const SalesRecord = require('../models/SalesRecord');
const Recipe = require('../models/Recipe');
const Restaurant = require('../models/Restaurant');

// Default recipe ingredients template for standard restaurant dishes
const recipeTemplates = {
  'large fajita pizza': {
    yieldFactor: 0.85,
    ingredients: [
      { name: 'Pizza Dough', netQty: 0.25, unit: 'kg' },
      { name: 'Chicken Breast', netQty: 0.18, unit: 'kg' },
      { name: 'Mozzarella Cheese', netQty: 0.12, unit: 'kg' },
      { name: 'Pizza Sauce', netQty: 0.05, unit: 'kg' }
    ]
  },
  'zinger burger': {
    yieldFactor: 0.88,
    ingredients: [
      { name: 'Burger Buns', netQty: 1, unit: 'pcs' },
      { name: 'Chicken Breast', netQty: 0.15, unit: 'kg' },
      { name: 'Burger Mayo Sauce', netQty: 0.02, unit: 'kg' },
      { name: 'Cheese Slice', netQty: 1, unit: 'pcs' }
    ]
  },
  'beef burger': {
    yieldFactor: 0.80,
    ingredients: [
      { name: 'Burger Buns', netQty: 1, unit: 'pcs' },
      { name: 'Minced Beef', netQty: 0.16, unit: 'kg' },
      { name: 'Burger Mayo Sauce', netQty: 0.02, unit: 'kg' }
    ]
  },
  'medium pepperoni pizza': {
    yieldFactor: 0.90,
    ingredients: [
      { name: 'Pizza Dough', netQty: 0.18, unit: 'kg' },
      { name: 'Pepperoni Slices', netQty: 0.08, unit: 'kg' },
      { name: 'Mozzarella Cheese', netQty: 0.09, unit: 'kg' }
    ]
  }
};

/**
 * @route   POST /api/sales/ingest
 * @desc    Ingest normalized POS sales records into MongoDB Atlas
 * @access  Public
 */
router.post('/ingest', async (req, res) => {
  try {
    const { records, fileName, restaurantId: customRestId } = req.body;

    if (!records || !Array.isArray(records) || records.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No sales records provided for ingestion.'
      });
    }

    // Determine target restaurantId
    let restaurantId = customRestId;
    if (!restaurantId) {
      const rest = await Restaurant.findOne({});
      if (rest) {
        restaurantId = rest._id;
      } else {
        const newRest = await Restaurant.create({
          name: 'Al-Madina Pizza & Grill Sahiwal',
          cuisineType: 'Fast Food & Grill',
          city: 'Sahiwal'
        });
        restaurantId = newRest._id;
      }
    }

    // Format & validate rows
    const docsToInsert = [];
    const uniqueDishes = new Set();
    let minDate = null;
    let maxDate = null;
    let totalRevenue = 0;

    for (const row of records) {
      const dish = (row.dishName || row.item || '').trim();
      const qty = parseFloat(row.quantitySold || row.qty || 0);
      const price = parseFloat(row.unitPrice || row.price || 0);
      const total = parseFloat(row.totalAmount || row.revenue || (qty * price));
      const dateStr = row.transactionDate || row.date;

      if (!dish || isNaN(qty) || qty <= 0) continue;

      const txDate = dateStr ? new Date(dateStr) : new Date();

      if (!minDate || txDate < minDate) minDate = txDate;
      if (!maxDate || txDate > maxDate) maxDate = txDate;
      totalRevenue += total;
      uniqueDishes.add(dish);

      docsToInsert.push({
        restaurantId,
        transactionDate: txDate,
        dishName: dish,
        quantitySold: qty,
        unitPrice: price,
        totalAmount: total
      });
    }

    if (docsToInsert.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Could not parse any valid sales rows. Please check column mapping.'
      });
    }

    // Optional: clear existing records for fresh replacement or append
    await SalesRecord.deleteMany({ restaurantId });
    await SalesRecord.insertMany(docsToInsert);

    // Auto-create Recipes for newly detected dishes if not already present
    for (const dish of uniqueDishes) {
      const cleanKey = dish.toLowerCase().trim();
      const existing = await Recipe.findOne({ dishName: new RegExp(`^${dish}$`, 'i') });
      if (!existing) {
        const template = recipeTemplates[cleanKey] || {
          yieldFactor: 0.85,
          ingredients: [
            { name: `${dish} Base Prep`, netQty: 0.20, unit: 'kg' },
            { name: 'Seasoning & Spice Mix', netQty: 0.03, unit: 'kg' }
          ]
        };

        await Recipe.create({
          restaurantId,
          dishName: dish,
          yieldFactor: template.yieldFactor,
          ingredients: template.ingredients
        });
      }
    }

    const uniqueDishList = Array.from(uniqueDishes);

    console.log(`✅ [POS INGESTION] Ingested ${docsToInsert.length} records for ${uniqueDishList.length} dishes.`);

    return res.status(200).json({
      success: true,
      message: `Successfully ingested ${docsToInsert.length} sales transactions from "${fileName || 'sales.csv'}"!`,
      recordsCount: docsToInsert.length,
      uniqueDishes: uniqueDishList,
      totalRevenue: Math.round(totalRevenue),
      dateRange: minDate && maxDate ? `${minDate.toISOString().split('T')[0]} to ${maxDate.toISOString().split('T')[0]}` : 'Past 30 Days'
    });
  } catch (err) {
    console.error('Sales Ingestion Error:', err);
    return res.status(500).json({
      success: false,
      message: 'Server error during sales ingestion: ' + err.message
    });
  }
});

/**
 * @route   GET /api/sales/summary
 * @desc    Get ingestion summary & status
 * @access  Public
 */
router.get('/summary', async (req, res) => {
  try {
    const totalRecords = await SalesRecord.countDocuments({});
    const uniqueDishes = await SalesRecord.distinct('dishName');

    if (totalRecords === 0) {
      return res.status(200).json({
        success: true,
        hasData: false,
        totalRecords: 0,
        uniqueDishes: []
      });
    }

    const latest = await SalesRecord.findOne({}).sort({ transactionDate: -1 });
    const oldest = await SalesRecord.findOne({}).sort({ transactionDate: 1 });

    return res.status(200).json({
      success: true,
      hasData: true,
      totalRecords,
      uniqueDishes,
      dateRange: `${oldest.transactionDate.toISOString().split('T')[0]} to ${latest.transactionDate.toISOString().split('T')[0]}`
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * @route   POST /api/sales/clear
 * @desc    Clear sales data so user can re-upload from scratch
 */
router.post('/clear', async (req, res) => {
  try {
    await SalesRecord.deleteMany({});
    return res.status(200).json({ success: true, message: 'Sales records cleared.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
