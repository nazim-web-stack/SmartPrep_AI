const express = require('express');
const router = express.Router();
const StockBatch = require('../models/StockBatch');
const StockTransaction = require('../models/StockTransaction');

// Initial seed transactions for demonstration
const initialTransactions = [
  { ingredientName: 'Chicken Breast', type: 'PURCHASE', quantity: 25.0, unit: 'kg', batchNumber: 'LOT-CH-102', reason: 'Supplier Direct Fresh Delivery', recordedBy: 'Nazim Ali (Manager)', unitCost: 850, totalValue: 21250 },
  { ingredientName: 'Chicken Breast', type: 'CONSUMPTION', quantity: -5.0, unit: 'kg', batchNumber: 'LOT-CH-101', reason: 'Morning Prep & Marination', recordedBy: 'Chef Tariq', unitCost: 850, totalValue: 4250 },
  { ingredientName: 'Mozzarella Cheese', type: 'PURCHASE', quantity: 15.0, unit: 'kg', batchNumber: 'LOT-MOZ-89', reason: 'Cold Storage Bulk Restock', recordedBy: 'Nazim Ali (Manager)', unitCost: 1400, totalValue: 21000 },
  { ingredientName: 'Mozzarella Cheese', type: 'CONSUMPTION', quantity: -3.5, unit: 'kg', batchNumber: 'LOT-MOZ-88', reason: 'Dinner Shift Pizza Station', recordedBy: 'Chef Tariq', unitCost: 1400, totalValue: 4900 },
  { ingredientName: 'Pizza Dough', type: 'ADJUSTMENT', quantity: 2.0, unit: 'kg', batchNumber: 'LOT-DGH-41', reason: 'Physical Stock Audit Verification', recordedBy: 'Nazim Ali (Manager)', unitCost: 320, totalValue: 640 },
  { ingredientName: 'Minced Beef', type: 'WASTAGE', quantity: -1.2, unit: 'kg', batchNumber: 'LOT-BF-08', reason: 'Past Expiration Date Spoilage', recordedBy: 'Chef Tariq', unitCost: 1100, totalValue: 1320 }
];

/**
 * @route   GET /api/ledger
 * @desc    Get ingredient-wise stock ledger summary and transaction audit history (FR-08)
 */
router.get('/', async (req, res) => {
  try {
    let transactions = await StockTransaction.find({}).sort({ createdAt: -1 });
    if (!transactions || transactions.length === 0) {
      transactions = await StockTransaction.insertMany(initialTransactions);
    }

    // Aggregate by ingredient from StockBatch
    const batches = await StockBatch.find({}).sort({ expiryDate: 1 });
    const stockMap = {};

    batches.forEach(b => {
      const ing = b.ingredientName;
      if (!stockMap[ing]) {
        stockMap[ing] = {
          ingredientName: ing,
          totalQuantity: 0,
          unit: b.unit || 'kg',
          activeBatches: 0,
          nearestExpiry: b.expiryDate,
          batches: []
        };
      }
      stockMap[ing].totalQuantity += b.quantity;
      stockMap[ing].activeBatches += 1;
      stockMap[ing].batches.push({
        batchNumber: b.batchNumber,
        quantity: b.quantity,
        expiryDate: b.expiryDate,
        unitCost: b.unitCost || 0
      });
    });

    const ingredientStock = Object.values(stockMap);

    return res.status(200).json({
      success: true,
      ingredientStock,
      recentTransactions: transactions
    });
  } catch (err) {
    console.error('Ledger error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * @route   POST /api/ledger/transaction
 * @desc    Record a new stock ledger transaction & adjust batch quantity (FR-08)
 */
router.post('/transaction', async (req, res) => {
  try {
    const { ingredientName, type, quantity, unit, batchNumber, reason, recordedBy, unitCost } = req.body;
    if (!ingredientName || !type || quantity === undefined) {
      return res.status(400).json({ success: false, message: 'Ingredient, type, and quantity are required.' });
    }

    const qty = parseFloat(quantity);
    const cost = parseFloat(unitCost) || 0;
    const totalVal = Math.abs(qty) * cost;

    const tx = new StockTransaction({
      ingredientName: ingredientName.trim(),
      type,
      quantity: qty,
      unit: unit || 'kg',
      batchNumber: batchNumber || 'GENERAL-LOT',
      reason: reason || 'Manual Ledger Adjustment',
      recordedBy: recordedBy || 'Manager Nazim',
      unitCost: cost,
      totalValue: totalVal
    });

    await tx.save();

    // If batch exists, update its quantity or create a new batch
    if (batchNumber && batchNumber !== 'GENERAL-LOT') {
      const batch = await StockBatch.findOne({ batchNumber: batchNumber.trim() });
      if (batch) {
        batch.quantity = Math.max(0, batch.quantity + qty);
        await batch.save();
      } else if (qty > 0 && type === 'PURCHASE') {
        const newBatch = new StockBatch({
          ingredientName: ingredientName.trim(),
          batchNumber: batchNumber.trim(),
          quantity: qty,
          unit: unit || 'kg',
          expiryDate: new Date(Date.now() + 7 * 24 * 3600 * 1000),
          unitCost: cost
        });
        await newBatch.save();
      }
    }

    console.log(`✅ [LEDGER AUDIT] ${type} of ${qty} ${unit} ${ingredientName} recorded.`);
    return res.status(201).json({ success: true, transaction: tx });
  } catch (err) {
    console.error('Record transaction error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
