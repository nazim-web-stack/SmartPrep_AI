const express = require('express');
const router = express.Router();
const WasteRecord = require('../models/WasteRecord');
const StockBatch = require('../models/StockBatch');
const StockTransaction = require('../models/StockTransaction');

const initialWasteSeeds = [
  { ingredientName: 'Chicken Breast', quantity: 2.5, unit: 'kg', reason: 'EXPIRED_BATCH', unitCost: 850, totalLoss: 2125, notes: 'Cold room power trip incident, exceeded temperature threshold', recordedBy: 'Chef Tariq', createdAt: new Date(Date.now() - 3 * 24 * 3600 * 1000) },
  { ingredientName: 'Mozzarella Cheese', quantity: 1.2, unit: 'kg', reason: 'SPOILED_IN_STORAGE', unitCost: 1400, totalLoss: 1680, notes: 'Moisture ingress inside open container', recordedBy: 'Chef Tariq', createdAt: new Date(Date.now() - 2 * 24 * 3600 * 1000) },
  { ingredientName: 'Pizza Dough', quantity: 3.0, unit: 'kg', reason: 'OVER_PREPARED', unitCost: 320, totalLoss: 960, notes: 'Over-estimated weekday sales batch', recordedBy: 'Nazim Ali', createdAt: new Date(Date.now() - 1 * 24 * 3600 * 1000) },
  { ingredientName: 'Minced Beef', quantity: 0.8, unit: 'kg', reason: 'BURNT_DROPPED', unitCost: 1100, totalLoss: 880, notes: 'Grill temperature spike during rush hour', recordedBy: 'Line Cook Asif', createdAt: new Date() }
];

/**
 * @route   GET /api/waste
 * @desc    Get food waste analytics, financial loss breakdown, and records (FR-09)
 */
router.get('/', async (req, res) => {
  try {
    let records = await WasteRecord.find({}).sort({ createdAt: -1 });
    if (!records || records.length === 0) {
      records = await WasteRecord.insertMany(initialWasteSeeds);
    }

    const totalLossPKR = records.reduce((sum, r) => sum + (r.totalLoss || 0), 0);
    const totalWeightKg = records.reduce((sum, r) => sum + (r.quantity || 0), 0);

    // Group loss by reason
    const lossByReason = {
      EXPIRED_BATCH: 0,
      SPOILED_IN_STORAGE: 0,
      OVER_PREPARED: 0,
      BURNT_DROPPED: 0
    };

    records.forEach(r => {
      if (lossByReason[r.reason] !== undefined) {
        lossByReason[r.reason] += r.totalLoss;
      }
    });

    return res.status(200).json({
      success: true,
      totalLossPKR: Math.round(totalLossPKR),
      totalWeightKg: parseFloat(totalWeightKg.toFixed(1)),
      lossByReason,
      records
    });
  } catch (err) {
    console.error('Waste analytics error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * @route   POST /api/waste
 * @desc    Record a new food wastage incident with financial loss calculation (FR-09)
 */
router.post('/', async (req, res) => {
  try {
    const { ingredientName, quantity, unit, reason, unitCost, notes, recordedBy, batchNumber } = req.body;
    if (!ingredientName || !quantity || !unitCost) {
      return res.status(400).json({
        success: false,
        message: 'Ingredient name, quantity, and unit cost are required.'
      });
    }

    const qty = parseFloat(quantity);
    const cost = parseFloat(unitCost);
    const totalLoss = Math.round(qty * cost);

    const waste = new WasteRecord({
      ingredientName: ingredientName.trim(),
      quantity: qty,
      unit: unit || 'kg',
      reason: reason || 'EXPIRED_BATCH',
      unitCost: cost,
      totalLoss,
      notes: notes || '',
      recordedBy: recordedBy || 'Head Chef'
    });

    await waste.save();

    // Also record in StockTransaction ledger
    const tx = new StockTransaction({
      ingredientName: ingredientName.trim(),
      type: 'WASTAGE',
      quantity: -qty,
      unit: unit || 'kg',
      batchNumber: batchNumber || 'WASTE-LOG',
      reason: `Food Waste: ${reason} - ${notes || 'Discarded'}`,
      recordedBy: recordedBy || 'Head Chef',
      unitCost: cost,
      totalValue: totalLoss
    });
    await tx.save();

    console.log(`🗑️ [WASTE RECORDED] Discarded ${qty} ${unit} ${ingredientName} — Financial Loss: PKR ${totalLoss}`);
    return res.status(201).json({ success: true, data: waste });
  } catch (err) {
    console.error('Record waste error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
