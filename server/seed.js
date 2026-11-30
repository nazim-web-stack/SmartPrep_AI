/**
 * SmartPrep AI - MongoDB Atlas Database Seeder Script
 * Conforms strictly to SDD Version 1.0 Schemas (Tables 2, 3, 4, 5)
 * 
 * Usage:
 *   node seed.js "mongodb+srv://<username>:<password>@cluster0.mongodb.net/smartprep?retryWrites=true&w=majority"
 */

const fs = require('fs');
const path = require('path');

const uri = process.argv[2] || process.env.MONGODB_URI;

if (!uri || uri.includes('<username>')) {
  console.log('======================================================================');
  console.log('⚠️  MongoDB Atlas Connection String Required!');
  console.log('======================================================================');
  console.log('Usage:');
  console.log('  node seed.js "mongodb+srv://<username>:<password>@cluster0.mongodb.net/smartprep"');
  console.log('Or set MONGODB_URI in your server/.env file.');
  process.exit(1);
}

let mongoose;
try {
  mongoose = require('mongoose');
} catch (e) {
  console.log('Please install mongoose first: npm install mongoose');
  process.exit(1);
}

async function runSeed() {
  try {
    console.log('Connecting to MongoDB Atlas Cloud...');
    await mongoose.connect(uri);
    console.log('Connected successfully to MongoDB Atlas!\n');

    const db = mongoose.connection.db;

    // 1. Seed Restaurants (Tenant)
    console.log('1. Seeding Restaurants collection...');
    const restCol = db.collection('restaurants');
    await restCol.deleteMany({});
    const rest = await restCol.insertOne({
      name: 'Al-Madina Pizza & Grill Sahiwal',
      cuisineType: 'Fast Food & Grill',
      createdAt: new Date()
    });
    const restaurantId = rest.insertedId.toString();
    console.log(`   Inserted Restaurant ID: ${restaurantId}`);

    // 2. Seed Users (FR-01, SDD Table 2)
    console.log('2. Seeding Users collection...');
    const userCol = db.collection('users');
    await userCol.deleteMany({});
    await userCol.insertMany([
      {
        restaurantId,
        email: 'manager@smartprep.com',
        passwordHash: '$2a$12$e8YQ3P5K8e1b9b9a1e8YQ3P5K8e1b9b9a1e8YQ3P5K8e1b9b9a1e8', // Bcrypt cost 12
        role: 'Manager',
        createdAt: new Date()
      },
      {
        restaurantId,
        email: 'chef@smartprep.com',
        passwordHash: '$2a$12$e8YQ3P5K8e1b9b9a1e8YQ3P5K8e1b9b9a1e8YQ3P5K8e1b9b9a1e8',
        role: 'Chef',
        createdAt: new Date()
      }
    ]);
    console.log('   Inserted 2 Users (Manager, Chef)');

    // 3. Seed Recipes with Cooking Yield (FR-03, SDD Table 4)
    console.log('3. Seeding Recipes (BOM & Culinary Yield Loss)...');
    const recipeCol = db.collection('recipes');
    await recipeCol.deleteMany({});
    await recipeCol.insertMany([
      {
        restaurantId,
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
        restaurantId,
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
        restaurantId,
        dishName: 'Beef Burger',
        yieldFactor: 0.80,
        ingredients: [
          { name: 'Burger Buns', netQty: 1, unit: 'pcs' },
          { name: 'Minced Beef', netQty: 0.16, unit: 'kg' },
          { name: 'Burger Mayo Sauce', netQty: 0.02, unit: 'kg' }
        ]
      },
      {
        restaurantId,
        dishName: 'Medium Pepperoni Pizza',
        yieldFactor: 0.90,
        ingredients: [
          { name: 'Pizza Dough', netQty: 0.18, unit: 'kg' },
          { name: 'Pepperoni Slices', netQty: 0.08, unit: 'kg' },
          { name: 'Mozzarella Cheese', netQty: 0.09, unit: 'kg' }
        ]
      }
    ]);
    console.log('   Inserted 4 Core Recipes with Culinary Yield Shrinkage');

    // 4. Seed StockBatches for FEFO Routing (FR-05, SDD Table 5)
    console.log('4. Seeding StockBatches (FEFO Expiry Tracking)...');
    const batchCol = db.collection('stock_batches');
    await batchCol.deleteMany({});
    await batchCol.insertMany([
      {
        restaurantId,
        ingredientName: 'Chicken Breast',
        batchNumber: 'LOT-CH-101',
        quantity: 4.5,
        unit: 'kg',
        expiryDate: new Date(Date.now() + 24 * 3600 * 1000), // 24h: URGENT
        unitCost: 850
      },
      {
        restaurantId,
        ingredientName: 'Chicken Breast',
        batchNumber: 'LOT-CH-102',
        quantity: 20.0,
        unit: 'kg',
        expiryDate: new Date(Date.now() + 5 * 24 * 3600 * 1000), // 5 days: Fresh
        unitCost: 850
      },
      {
        restaurantId,
        ingredientName: 'Mozzarella Cheese',
        batchNumber: 'LOT-MZ-44',
        quantity: 12.0,
        unit: 'kg',
        expiryDate: new Date(Date.now() + 7 * 24 * 3600 * 1000),
        unitCost: 1400
      },
      {
        restaurantId,
        ingredientName: 'Pizza Dough',
        batchNumber: 'LOT-DG-09',
        quantity: 15.0,
        unit: 'kg',
        expiryDate: new Date(Date.now() + 2 * 24 * 3600 * 1000), // 48h: Priority
        unitCost: 180
      }
    ]);
    console.log('   Inserted 4 Inventory Batches with Expiry Dates & Lot Numbers');

    // 5. Seed POS Sales Records from CSV (FR-02, SDD Table 3)
    console.log('5. Seeding Normalized POS Sales Records...');
    const salesCol = db.collection('sales_records');
    await salesCol.deleteMany({});

    const csvPath = path.join(__dirname, '../sample-data/pos_sales_sample.csv');
    if (fs.existsSync(csvPath)) {
      const raw = fs.readFileSync(csvPath, 'utf8');
      const lines = raw.split(/\r?\n/).filter(l => l.trim().length > 0);
      const salesDocs = [];
      for (let i = 1; i < lines.length; i++) {
        const parts = lines[i].split(',');
        if (parts.length >= 3) {
          salesDocs.push({
            restaurantId,
            transactionDate: new Date(parts[0]),
            dishName: parts[1].trim(),
            quantitySold: parseFloat(parts[2]) || 0,
            unitPrice: parseFloat(parts[3]) || 0,
            totalAmount: parseFloat(parts[4]) || 0
          });
        }
      }
      if (salesDocs.length > 0) {
        await salesCol.insertMany(salesDocs);
        console.log(`   Inserted ${salesDocs.length} Historical Sales Records from pos_sales_sample.csv`);
      }
    }

    console.log('\n======================================================================');
    console.log('🎉 SUCCESS! MongoDB Atlas Database Seeded with 5 Collections:');
    console.log('   - restaurants');
    console.log('   - users');
    console.log('   - recipes');
    console.log('   - stock_batches');
    console.log('   - sales_records');
    console.log('======================================================================');
    console.log('Now open MongoDB Compass, connect with your URI, and explore the data!\n');

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Seeding failed:', err);
    process.exit(1);
  }
}

runSeed();
