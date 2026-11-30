/**
 * SmartPrep AI — FR-11 Predictive Reorder & Lead-Time Optimization Engine
 * Route: POST /api/reorder/optimize
 *
 * Algorithm per ingredient:
 *  1. Compute avgDailyDemand from last 30-day SalesRecord + BOM explosion
 *  2. Compute currentUsableStock (non-expired batches)
 *  3. Project stock at delivery date = currentUsable - (demand × leadTimeDays)
 *  4. Safety Stock = avgDailyDemand × safetyDays (default 1.5)
 *  5. ROP = (avgDailyDemand × leadTimeDays) + safetyStock
 *  6. Determine status: ORDER_NOW / ORDER_SOON / SUFFICIENT / AT_RISK
 *  7. Suggested order qty respecting pack size & min order
 *  8. Warn if batches will expire before they can be consumed
 */

const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const StockBatch = require('../models/StockBatch');
const SalesRecord = require('../models/SalesRecord');
const Recipe = require('../models/Recipe');

// ─── Helper ──────────────────────────────────────────────────────────────────
function roundUpToPackSize(qty, packSize, minOrder) {
  if (!packSize || packSize <= 0) packSize = 1;
  let rounded = Math.ceil(qty / packSize) * packSize;
  if (minOrder && rounded < minOrder) rounded = Math.ceil(minOrder / packSize) * packSize;
  return parseFloat(rounded.toFixed(3));
}

function formatDate(date) {
  return date.toISOString().split('T')[0];
}

// ─── POST /api/reorder/optimize ───────────────────────────────────────────────
router.post('/optimize', async (req, res) => {
  try {
    const {
      restaurantId,
      ingredientLeadTimes = {},   // { "Chicken Breast": 2, "Mozzarella": 1 }
      packSizes = {},              // { "Chicken Breast": { packSize: 1, minOrder: 2 } }
      safetyDays = 1.5,
      lookbackDays = 30
    } = req.body;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const lookbackDate = new Date(today);
    lookbackDate.setDate(lookbackDate.getDate() - lookbackDays);

    // ── 1. Fetch all recipes (BOM) ─────────────────────────────────────────
    const recipeQuery = restaurantId
      ? { restaurantId: new mongoose.Types.ObjectId(restaurantId) }
      : {};
    const recipes = await Recipe.find(recipeQuery).lean();

    if (!recipes.length) {
      return res.status(200).json({
        success: true,
        message: 'No recipes found. Add recipes via Recipe BOM module first.',
        recommendations: [],
        summary: { totalIngredients: 0, orderNowCount: 0, orderSoonCount: 0, atRiskCount: 0, totalEstimatedCostPKR: 0 }
      });
    }

    // Build dish→ingredient map
    // { dishName: [ { name, netQty, unit } ] }
    const dishIngredients = {};
    const ingredientUnits = {};
    recipes.forEach(r => {
      dishIngredients[r.dishName] = r.ingredients || [];
      (r.ingredients || []).forEach(ing => {
        if (!ingredientUnits[ing.name]) ingredientUnits[ing.name] = ing.unit || 'kg';
      });
    });

    // ── 2. Fetch last N days of sales ─────────────────────────────────────
    const salesQuery = {
      transactionDate: { $gte: lookbackDate, $lte: today }
    };
    if (restaurantId) salesQuery.restaurantId = new mongoose.Types.ObjectId(restaurantId);

    const salesRecords = await SalesRecord.find(salesQuery).lean();

    // Build daily consumption map per ingredient
    // { ingredientName: { [dateStr]: totalQtyConsumed } }
    const dailyConsumption = {}; // { ingredientName: { dateStr: qty } }

    salesRecords.forEach(sale => {
      const dateStr = sale.transactionDate.toISOString().split('T')[0];
      const ings = dishIngredients[sale.dishName] || [];
      ings.forEach(ing => {
        const consumed = (ing.netQty || 0) * (sale.quantitySold || 0);
        if (!dailyConsumption[ing.name]) dailyConsumption[ing.name] = {};
        dailyConsumption[ing.name][dateStr] = (dailyConsumption[ing.name][dateStr] || 0) + consumed;
      });
    });

    // Compute avgDailyDemand per ingredient over lookbackDays
    const avgDailyDemand = {};
    Object.entries(dailyConsumption).forEach(([ingName, dayMap]) => {
      const totalConsumed = Object.values(dayMap).reduce((s, v) => s + v, 0);
      avgDailyDemand[ingName] = totalConsumed / lookbackDays;
    });

    // ── 3. Fetch all non-expired stock batches ─────────────────────────────
    const batchQuery = restaurantId
      ? { restaurantId: new mongoose.Types.ObjectId(restaurantId), quantity: { $gt: 0 } }
      : { quantity: { $gt: 0 } };
    const allBatches = await StockBatch.find(batchQuery).lean();

    // Group batches by ingredient, sorted FEFO (earliest expiry first)
    const batchesByIngredient = {};
    allBatches.forEach(b => {
      if (!batchesByIngredient[b.ingredientName]) batchesByIngredient[b.ingredientName] = [];
      batchesByIngredient[b.ingredientName].push(b);
    });
    Object.keys(batchesByIngredient).forEach(ing => {
      batchesByIngredient[ing].sort((a, b) => new Date(a.expiryDate) - new Date(b.expiryDate));
    });

    // Collect all unique ingredient names from recipes
    const allIngredients = new Set();
    recipes.forEach(r => (r.ingredients || []).forEach(ing => allIngredients.add(ing.name)));

    // ── 4. Per-ingredient ROP calculation ─────────────────────────────────
    const recommendations = [];

    for (const ingName of allIngredients) {
      const leadTimeDays = parseFloat(ingredientLeadTimes[ingName] ?? 1);
      const safetyDaysVal = parseFloat(safetyDays);
      const packInfo = packSizes[ingName] || {};
      const packSize = parseFloat(packInfo.packSize || 1);
      const minOrder = parseFloat(packInfo.minOrder || 0);
      const unit = ingredientUnits[ingName] || 'kg';

      const dailyDemand = avgDailyDemand[ingName] || 0;

      // Delivery date
      const deliveryDate = new Date(today);
      deliveryDate.setDate(deliveryDate.getDate() + Math.ceil(leadTimeDays));

      // Current usable stock (non-expired batches only)
      const batches = batchesByIngredient[ingName] || [];
      const currentUsableStock = batches
        .filter(b => new Date(b.expiryDate) > today)
        .reduce((s, b) => s + b.quantity, 0);

      // Stock usable at delivery = batches that won't expire before delivery date
      const stockUsableAtDelivery = batches
        .filter(b => new Date(b.expiryDate) > deliveryDate)
        .reduce((s, b) => s + b.quantity, 0);

      // Projected stock at delivery = usableAtDelivery - consumption during lead time
      const consumedDuringLeadTime = dailyDemand * leadTimeDays;
      const projectedStockAtDelivery = Math.max(0, stockUsableAtDelivery - consumedDuringLeadTime);

      // Safety stock (in quantity units)
      const safetyStock = dailyDemand * safetyDaysVal;

      // Reorder Point
      const reorderPoint = (dailyDemand * leadTimeDays) + safetyStock;

      // Days of stock remaining
      const stockOutRiskDays = dailyDemand > 0
        ? parseFloat((currentUsableStock / dailyDemand).toFixed(1))
        : 999;

      // Demand until next replenishment window (leadTime + safetyDays review)
      const reviewPeriodDays = leadTimeDays + safetyDaysVal;
      const forecastDemandUntilReplenishment = dailyDemand * reviewPeriodDays;

      // Suggested order quantity
      let rawOrderQty = forecastDemandUntilReplenishment + safetyStock - projectedStockAtDelivery;
      rawOrderQty = Math.max(0, rawOrderQty);
      let suggestedOrderQty = rawOrderQty > 0
        ? roundUpToPackSize(rawOrderQty, packSize, minOrder)
        : 0;

      // Expiry waste prevention: check if existing batches will expire before they can be consumed
      let expiryWasteWarning = null;
      let suppressOrder = false;
      if (dailyDemand > 0) {
        batches.filter(b => new Date(b.expiryDate) > today).forEach(b => {
          const daysToExpiry = (new Date(b.expiryDate) - today) / (1000 * 60 * 60 * 24);
          const daysToConsume = b.quantity / dailyDemand;
          if (daysToConsume > daysToExpiry) {
            expiryWasteWarning = `Batch ${b.batchNumber} (${b.quantity.toFixed(2)} ${unit}) will expire in ${daysToExpiry.toFixed(0)} days but takes ${daysToConsume.toFixed(0)} days to consume. Consume first before reordering.`;
            if (currentUsableStock > reorderPoint) suppressOrder = true;
          }
        });
      }

      // Status determination
      let status;
      if (dailyDemand === 0 && currentUsableStock === 0) {
        // No sales data and no stock — cannot determine need; show as NO_DATA
        status = 'NO_DATA';
      } else if (projectedStockAtDelivery <= 0 && dailyDemand > 0) {
        status = 'AT_RISK';
      } else if (currentUsableStock <= reorderPoint && dailyDemand > 0) {
        status = 'ORDER_NOW';
      } else if (currentUsableStock === 0 && dailyDemand === 0) {
        status = 'NO_DATA';
      } else if (currentUsableStock <= reorderPoint * 1.3 && currentUsableStock > reorderPoint) {
        status = 'ORDER_SOON';
      } else {
        status = 'SUFFICIENT';
      }

      if (suppressOrder && status === 'ORDER_SOON') status = 'SUFFICIENT';

      // Estimated cost (use average unit cost of available batches)
      const avgUnitCost = batches.length > 0
        ? batches.reduce((s, b) => s + (b.unitCost || 0), 0) / batches.length
        : (ingName.toLowerCase().includes('chicken') ? 850 : 500);
      const estimatedCostPKR = parseFloat((suggestedOrderQty * avgUnitCost).toFixed(2));

      // Human-readable calculation explanation
      const explanation = [
        `Avg Daily Demand: ${dailyDemand.toFixed(3)} ${unit}/day (last ${lookbackDays} days)`,
        `Current Usable Stock: ${currentUsableStock.toFixed(3)} ${unit} (non-expired batches)`,
        `Supplier Lead Time: ${leadTimeDays} day(s) → Expected delivery: ${formatDate(deliveryDate)}`,
        `Safety Stock: ${dailyDemand.toFixed(3)} × ${safetyDaysVal} days = ${safetyStock.toFixed(3)} ${unit}`,
        `Reorder Point (ROP): (${dailyDemand.toFixed(3)} × ${leadTimeDays}) + ${safetyStock.toFixed(3)} = ${reorderPoint.toFixed(3)} ${unit}`,
        `Consumption during lead time: ${dailyDemand.toFixed(3)} × ${leadTimeDays} = ${consumedDuringLeadTime.toFixed(3)} ${unit}`,
        `Stock at delivery: ${stockUsableAtDelivery.toFixed(3)} - ${consumedDuringLeadTime.toFixed(3)} = ${projectedStockAtDelivery.toFixed(3)} ${unit}`,
        `Forecast demand (${reviewPeriodDays.toFixed(1)} days): ${forecastDemandUntilReplenishment.toFixed(3)} ${unit}`,
        `Suggested Order Qty: max(0, ${forecastDemandUntilReplenishment.toFixed(3)} + ${safetyStock.toFixed(3)} - ${projectedStockAtDelivery.toFixed(3)}) = ${rawOrderQty.toFixed(3)} → rounded to ${suggestedOrderQty} ${unit} (pack: ${packSize})`,
        `Status: ${status} | Stock-out risk in ${stockOutRiskDays === 999 ? 'N/A' : stockOutRiskDays + ' days'}`
      ].join('\n');

      recommendations.push({
        ingredient: ingName,
        unit,
        avgDailyDemand: parseFloat(dailyDemand.toFixed(4)),
        currentUsableStock: parseFloat(currentUsableStock.toFixed(3)),
        projectedStockAtDelivery: parseFloat(projectedStockAtDelivery.toFixed(3)),
        leadTimeDays,
        deliveryDate: formatDate(deliveryDate),
        reorderPoint: parseFloat(reorderPoint.toFixed(3)),
        safetyStock: parseFloat(safetyStock.toFixed(3)),
        forecastDemandUntilReplenishment: parseFloat(forecastDemandUntilReplenishment.toFixed(3)),
        suggestedOrderQty,
        packSize,
        minOrder,
        avgUnitCost: parseFloat(avgUnitCost.toFixed(2)),
        estimatedCostPKR,
        stockOutRiskDays: stockOutRiskDays === 999 ? null : stockOutRiskDays,
        status,
        expiryWasteWarning,
        batchCount: batches.filter(b => new Date(b.expiryDate) > today).length,
        calculationExplanation: explanation
      });
    }

    // Sort: AT_RISK → ORDER_NOW → ORDER_SOON → SUFFICIENT → NO_DATA
    const statusOrder = { AT_RISK: 0, ORDER_NOW: 1, ORDER_SOON: 2, SUFFICIENT: 3, NO_DATA: 4 };
    recommendations.sort((a, b) => (statusOrder[a.status] ?? 9) - (statusOrder[b.status] ?? 9));

    // Summary
    const summary = {
      totalIngredients: recommendations.length,
      orderNowCount: recommendations.filter(r => r.status === 'ORDER_NOW').length,
      orderSoonCount: recommendations.filter(r => r.status === 'ORDER_SOON').length,
      atRiskCount: recommendations.filter(r => r.status === 'AT_RISK').length,
      sufficientCount: recommendations.filter(r => r.status === 'SUFFICIENT').length,
      noDataCount: recommendations.filter(r => r.status === 'NO_DATA').length,
      totalEstimatedCostPKR: parseFloat(
        recommendations.reduce((s, r) => s + (r.estimatedCostPKR || 0), 0).toFixed(2)
      ),
      lookbackDays,
      generatedAt: new Date().toISOString()
    };

    return res.status(200).json({ success: true, summary, recommendations });

  } catch (err) {
    console.error('Predictive Reorder Engine Error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Reorder optimization failed.',
      error: err.message
    });
  }
});

// ─── GET /api/reorder/status ──────────────────────────────────────────────────
router.get('/status', (req, res) => {
  res.json({
    success: true,
    module: 'FR-11 Predictive Reorder & Lead-Time Optimization Engine',
    version: '2.0.0',
    endpoints: ['POST /api/reorder/optimize', 'GET /api/reorder/status']
  });
});

module.exports = router;
