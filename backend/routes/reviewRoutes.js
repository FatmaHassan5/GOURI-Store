const express = require('express');
const mongoose = require('mongoose');
const Review = require('../models/Review');
const Product = require('../models/Product');

const protect = require('../middleware/authMiddleware');

const router = express.Router();

// GET /api/reviews - all reviews (optional: ?productId=<id>)
router.get('/', async (req, res, next) => {
  try {
    const filter = {};

    if (req.query.productId) {
      if (!mongoose.isObjectIdOrHexString(req.query.productId)) {
        return res.status(400).json({ error: 'Invalid product ID' });
      }
      filter.productId = req.query.productId;
    }

    const reviews = await Review.find(filter).sort({ createdAt: -1 });
    res.status(200).json({ count: reviews.length, data: reviews });
  } catch (error) {
    next(error);
  }
});

// POST /api/reviews - add a review for a product
router.post('/', protect, async (req, res, next) => {
  try {
    const body = req.body;

    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
      return res.status(400).json({ error: 'Review data is required (JSON body)' });
    }

    const { productId, reviewerName, rating, title, comment } = body;
    const errors = [];

    if (!productId || !mongoose.isObjectIdOrHexString(productId)) {
      errors.push('productId is required and must be a valid ID');
    }
    if (typeof reviewerName !== 'string' || !reviewerName.trim()) {
      errors.push('reviewerName is required and must be a non-empty text');
    }
    const ratingNumber = Number(rating);
    if (rating === undefined || rating === null || rating === '' ||
        !Number.isFinite(ratingNumber) || ratingNumber < 1 || ratingNumber > 5) {
      errors.push('rating is required and must be a number between 1 and 5');
    }
    if (typeof comment !== 'string' || !comment.trim()) {
      errors.push('comment is required and must be a non-empty text');
    }
    if (title !== undefined && typeof title !== 'string') {
      errors.push('title must be a text');
    }

    if (errors.length) {
      return res.status(400).json({ error: errors.join(', ') });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const review = await Review.create({
      productId,
      reviewerName,
      rating: ratingNumber,
      title: title || '',
      comment
    });

    // keep the product's rating and reviews count in step with its reviews
    const [stats] = await Review.aggregate([
      { $match: { productId: product._id } },
      { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } }
    ]);
    await Product.updateOne(
      { _id: product._id },
      { rating: Math.round(stats.avg * 10) / 10, reviewsCount: stats.count }
    );

    res.status(201).json({ data: review });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
