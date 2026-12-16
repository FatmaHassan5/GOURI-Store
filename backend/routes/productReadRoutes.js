
const express = require('express');
const mongoose = require('mongoose');
const Product = require('../models/Product');

const router = express.Router();

// GET all products + filter by category
router.get('/', async (req, res, next) => {
  try {
    const category = (req.query.category || '').trim();
    const filter = {};

    if (category) {
      const safeCategory = category.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.category = new RegExp(`^${safeCategory}$`, 'i');
    }

    const products = await Product.find(filter).sort({ createdAt: -1 });

    res.status(200).json({
      count: products.length,
      data: products
    });
  } catch (error) {
    next(error);
  }
});

// GET the best product (highest rating, then most reviews) of every category
router.get('/featured', async (req, res, next) => {
  try {
    const data = await Product.aggregate([
      { $sort: { rating: -1, reviewsCount: -1 } },
      { $group: { _id: '$category', product: { $first: '$$ROOT' } } },
      { $replaceRoot: { newRoot: '$product' } }
    ]);
    res.status(200).json({ count: data.length, data });
  } catch (error) {
    next(error);
  }
});

// GET products by category
router.get('/category/:category', async (req, res, next) => {
  try {
    const category = req.params.category.trim();

    if (!category) {
      return res.status(400).json({ error: 'Category is required' });
    }

    const safeCategory = category.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    const products = await Product.find({
      category: new RegExp(`^${safeCategory}$`, 'i')
    }).sort({ createdAt: -1 });

    res.status(200).json({
      count: products.length,
      data: products
    });
  } catch (error) {
    next(error);
  }
});

// GET one product by ID
router.get('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid product ID' });
    }

    const product = await Product.findById(id);

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    res.status(200).json({ data: product });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
