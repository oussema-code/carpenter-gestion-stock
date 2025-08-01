const mongoose = require('mongoose');
require('dotenv').config();

const cleanStockDatabase = async () => {
  try {
    // Connect to database
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    const db = mongoose.connection.db;
    const stocksCollection = db.collection('stocks');
    
    // Get all indexes on the stocks collection
    const indexes = await stocksCollection.indexes();
    console.log('Current indexes:', indexes.map(idx => idx.name));

    // Drop problematic indexes
    const problematicIndexes = [
      'batches.batchId_1',
      'productId_1' // Also drop this if it exists and causes issues
    ];

    for (const indexName of problematicIndexes) {
      try {
        await stocksCollection.dropIndex(indexName);
        console.log(`✅ Dropped index: ${indexName}`);
      } catch (error) {
        console.log(`⚠️  Index ${indexName} not found or already dropped`);
      }
    }

    // Remove any batches field from existing documents
    const updateResult = await stocksCollection.updateMany(
      {},
      { $unset: { batches: "", batch: "", batchId: "" } }
    );
    console.log(`✅ Cleaned ${updateResult.modifiedCount} documents`);

    // Remove any null productId fields
    const cleanProductIdResult = await stocksCollection.updateMany(
      { productId: null },
      { $unset: { productId: "" } }
    );
    console.log(`✅ Cleaned ${cleanProductIdResult.modifiedCount} null productId fields`);

    console.log('✅ Database cleanup completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error cleaning database:', error);
    process.exit(1);
  }
};

cleanStockDatabase();