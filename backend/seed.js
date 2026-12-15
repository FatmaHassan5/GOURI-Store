require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Product = require('./models/Product');
const products = require('./data');

async function seed() {
try {
await connectDB();
await Product.deleteMany({});
await Product.insertMany(products);
console.log(`${products.length} products added`);
} catch (err) {
console.error('Seed failed:', err.message);
process.exitCode = 1;
} finally {
await mongoose.disconnect();
}
}

seed();