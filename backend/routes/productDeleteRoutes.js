const express = require('express');
const mongoose = require('mongoose');
const Product = require('../models/Product');
const Review = require('../models/Review');

const router = express.Router();

// DELETE /api/products/:id - delete a product and its reviews
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isObjectIdOrHexString(id)) {
      return res.status(400).json({ error: 'Invalid product ID' });
    }

    const product = await Product.findByIdAndDelete(id);

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // Remove reviews of the deleted product so none are left orphaned
    const { deletedCount } = await Review.deleteMany({ productId: id });

    res.status(200).json({
      message: 'Product deleted',
      deletedReviews: deletedCount,
      data: product
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
