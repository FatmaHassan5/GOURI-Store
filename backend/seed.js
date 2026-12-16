require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Product = require('./models/Product');
const Review = require('./models/Review');
const { products, reviews } = require('./data');

const IMG_DIR = path.join(__dirname, '../frontend/images/products');
const PLACEHOLDER = '/images/placeholder.svg';

// Ask Open Beauty Facts (free, no key) for a front photo of the product
async function findPhotoUrl(text) {
  const url =
    'https://world.openbeautyfacts.org/cgi/search.pl?search_simple=1&action=process&json=1&page_size=10' +
    '&fields=product_name,image_front_url&search_terms=' + encodeURIComponent(text);
  const res = await fetch(url, { headers: { 'User-Agent': 'GOURI-Store/1.0 (student project)' } });
  if (!res.ok) throw new Error('search status ' + res.status);
  const body = await res.json();
  const hit = (body.products || []).find((p) => p.image_front_url);
  return hit ? hit.image_front_url : null;
}

async function downloadPhoto(url, file) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('download status ' + res.status);
  fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
}

async function addImages() {
  fs.mkdirSync(IMG_DIR, { recursive: true });
  const missing = [];
  for (const p of products) {
    const file = path.join(IMG_DIR, p._slug + '.jpg');
    // keep a photo that was already downloaded on a previous run
    if (fs.existsSync(file) && fs.statSync(file).size > 2000) continue;
    try {
      const photo = await findPhotoUrl(p._search);
      if (!photo) throw new Error('no photo found');
      await downloadPhoto(photo, file);
      console.log('photo ok     :', p.name);
    } catch (err) {
      console.log('photo missing:', p.name, '(' + err.message + ')');
      p.image = PLACEHOLDER;
      missing.push(p.name);
    }
  }
  return missing;
}

async function seed() {
  try {
    const missing = await addImages();
    await connectDB();
    await Product.deleteMany({});
    await Review.deleteMany({});
    const saved = await Product.insertMany(products.map(({ _slug, _search, ...doc }) => doc));
    console.log(`${products.length} products added`);

    // sample reviews (linked to the new product ids)
    const idBySlug = {};
    saved.forEach((doc, i) => { idBySlug[products[i]._slug] = doc._id; });
    await Review.insertMany(
      reviews.map(({ slug, ...r }) => ({ ...r, productId: idBySlug[slug] }))
    );
    console.log(`${reviews.length} reviews added`);

    // rating and reviews count are worked out from the reviews
    const stats = await Review.aggregate([
      { $group: { _id: '$productId', avg: { $avg: '$rating' }, count: { $sum: 1 } } }
    ]);
    for (const s of stats) {
      await Product.updateOne(
        { _id: s._id },
        { rating: Math.round(s.avg * 10) / 10, reviewsCount: s.count }
      );
    }
    if (missing.length) {
      console.log(`\n${missing.length} product(s) use the placeholder image. Put a photo named <slug>.jpg in frontend/images/products and run the seed again.`);
    }
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();
