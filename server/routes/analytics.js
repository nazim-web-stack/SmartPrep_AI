const express = require('express');
const router = express.Router();
const Recipe = require('../models/Recipe');
const SalesRecord = require('../models/SalesRecord');
const StockBatch = require('../models/StockBatch');

// Ingredient Cost Benchmarks (PKR)
const defaultIngredientCosts = {
  'chicken breast': 850,
  'pizza dough': 320,
  'mozzarella cheese': 1400,
  'pizza sauce': 450,
  'burger buns': 35,
  'burger mayo sauce': 400,
  'cheese slice': 45,
  'minced beef': 1100,
  'pepperoni slices': 1600
};

// Dish Selling Prices Benchmarks (PKR)
const defaultSellingPrices = {
  'large fajita pizza': 1400,
  'zinger burger': 450,
  'beef burger': 550,
  'medium pepperoni pizza': 950
};

/**
 * @route   GET /api/analytics/profitability
 * @desc    Food Cost, Recipe Margin & Dish Profitability Analysis (FR-12)
 */
router.get('/profitability', async (req, res) => {
  try {
    const recipes = await Recipe.find({});
    const sales = await SalesRecord.find({});
    const batches = await StockBatch.find({});

    // Build latest cost map from batches if available
    const liveCostMap = { ...defaultIngredientCosts };
    batches.forEach(b => {
      if (b.unitCost && b.unitCost > 0) {
        liveCostMap[b.ingredientName.toLowerCase().trim()] = b.unitCost;
      }
    });

    // Build selling price map from sales records if available
    const livePriceMap = { ...defaultSellingPrices };
    sales.forEach(s => {
      if (s.dishName && s.unitPrice && s.unitPrice > 0) {
        livePriceMap[s.dishName.toLowerCase().trim()] = s.unitPrice;
      }
    });

    const dishAnalytics = [];
    let totalSellingSum = 0;
    let totalFoodCostSum = 0;

    recipes.forEach(rcp => {
      const dishKey = rcp.dishName.toLowerCase().trim();
      const sellingPrice = livePriceMap[dishKey] || 500;
      const yieldFactor = rcp.yieldFactor || 0.85;

      let dishFoodCost = 0;
      const ingredientBreakdown = [];

      rcp.ingredients.forEach(ing => {
        const ingKey = ing.name.toLowerCase().trim();
        const costPerUnit = liveCostMap[ingKey] || 500;
        // Apply yield formula: Gross cost = (Net Qty * Cost) / Yield
        const grossCost = (ing.netQty * costPerUnit) / yieldFactor;
        dishFoodCost += grossCost;

        ingredientBreakdown.push({
          ingredient: ing.name,
          netQty: ing.netQty,
          unit: ing.unit,
          unitCost: costPerUnit,
          ingredientCost: Math.round(grossCost)
        });
      });

      dishFoodCost = Math.round(dishFoodCost);
      const grossProfit = Math.round(sellingPrice - dishFoodCost);
      const foodCostPercent = Math.round((dishFoodCost / sellingPrice) * 100);
      const grossMarginPercent = Math.round((grossProfit / sellingPrice) * 100);

      totalSellingSum += sellingPrice;
      totalFoodCostSum += dishFoodCost;

      let marginTier = 'Healthy Margin';
      if (grossMarginPercent >= 65) marginTier = 'High Margin Star ⭐';
      else if (grossMarginPercent < 45) marginTier = 'Low Margin Alert ⚠️';

      dishAnalytics.push({
        dishName: rcp.dishName,
        sellingPrice,
        foodCost: dishFoodCost,
        grossProfit,
        foodCostPercent,
        grossMarginPercent,
        marginTier,
        yieldFactor,
        ingredients: ingredientBreakdown
      });
    });

    // Sort by profit margin descending
    dishAnalytics.sort((a, b) => b.grossMarginPercent - a.grossMarginPercent);

    const overallFoodCostRatio = totalSellingSum > 0 ? Math.round((totalFoodCostSum / totalSellingSum) * 100) : 31;
    const overallGrossMargin = 100 - overallFoodCostRatio;

    return res.status(200).json({
      success: true,
      overallFoodCostRatio,
      overallGrossMargin,
      targetFoodCostRatio: '28% - 32%',
      lowMarginDishesCount: dishAnalytics.filter(d => d.grossMarginPercent < 45).length,
      dishes: dishAnalytics
    });
  } catch (err) {
    console.error('Profitability error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
