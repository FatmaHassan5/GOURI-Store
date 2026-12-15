const express = require('express');
const mongoose = require('mongoose');
const Product = require('../models/Product');

const router = express.Router();

// Allowed categories come from the Product model
const CATEGORIES = Product.schema.path('category').enumValues;

// Accepts a number (68) or a numeric string from a form input ("68")
function toNumber(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string' && value.trim() !== '') {
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  }
  return null;
}

function isPlainObject(body) {
  return typeof body === 'object' && body !== null && !Array.isArray(body);
}

// Checks the request body and returns the clean data + a list of errors.
// isUpdate = true  -> only the fields that were sent are checked (PUT)
// isUpdate = false -> required fields must exist (POST)
function validateProduct(body, isUpdate) {
  const data = {};
  const errors = [];
  const has = (field) => body[field] !== undefined;

  // Required text fields
  for (const field of ['name', 'category', 'image']) {
    if (isUpdate && !has(field)) continue;

    if (typeof body[field] !== 'string' || !body[field].trim()) {
      errors.push(`${field} is required and must be a non-empty text`);
    } else {
      data[field] = body[field].trim();
    }
  }

  if (data.category) {
    const match = CATEGORIES.find(
      (c) => c.toLowerCase() === data.category.toLowerCase()
    );
    if (match) data.category = match;
    else errors.push(`category must be one of: ${CATEGORIES.join(', ')}`);
  }

  // Price (required)
  if (!isUpdate || has('price')) {
    const price = toNumber(body.price);
    if (price === null || price <= 0) {
      errors.push('price is required and must be a number greater than 0');
    } else {
      data.price = price;
    }
  }

  // Old price (optional, null or "" removes it)
  if (has('oldPrice')) {
    if (body.oldPrice === null || body.oldPrice === '') {
      data.oldPrice = null;
    } else {
      const oldPrice = toNumber(body.oldPrice);
      if (oldPrice === null || oldPrice <= 0) {
        errors.push('oldPrice must be a number greater than 0');
      } else {
        data.oldPrice = oldPrice;
      }
    }
  }

  if (has('rating')) {
    const rating = toNumber(body.rating);
    if (rating === null || rating < 0 || rating > 5) {
      errors.push('rating must be a number between 0 and 5');
    } else {
      data.rating = rating;
    }
  }

  if (has('reviewsCount')) {
    const count = toNumber(body.reviewsCount);
    if (count === null || !Number.isInteger(count) || count < 0) {
      errors.push('reviewsCount must be a whole number, 0 or more');
    } else {
      data.reviewsCount = count;
    }
  }

  if (has('description')) {
    if (typeof body.description !== 'string') {
      errors.push('description must be a text');
    } else {
      data.description = body.description.trim();
    }
  }

  return { data, errors };
}

// oldPrice is the price before discount, so it must be higher than price
function hasWrongDiscount(price, oldPrice) {
  return oldPrice != null && oldPrice <= price;
}

// POST /api/products - add a new product
router.post('/', async (req, res, next) => {
  try {
    if (!isPlainObject(req.body)) {
      return res.status(400).json({ error: 'Product data is required (JSON body)' });
    }

    const { data, errors } = validateProduct(req.body, false);

    if (!errors.length && hasWrongDiscount(data.price, data.oldPrice)) {
      errors.push('oldPrice must be greater than price');
    }

    if (errors.length) {
      return res.status(400).json({ error: errors.join(', ') });
    }

    const product = await Product.create(data);

    res.status(201).json({ data: product });
  } catch (error) {
    next(error);
  }
});

// PUT /api/products/:id - edit an existing product
router.put('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.isObjectIdOrHexString(id)) {
      return res.status(400).json({ error: 'Invalid product ID' });
    }

    if (!isPlainObject(req.body)) {
      return res.status(400).json({ error: 'Product data is required (JSON body)' });
    }

    const product = await Product.findById(id);

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const { data, errors } = validateProduct(req.body, true);

    if (!errors.length && Object.keys(data).length === 0) {
      errors.push('No valid fields to update');
    }

    // Check the discount only when one of the two prices is being changed
    if (!errors.length && (data.price !== undefined || data.oldPrice !== undefined)) {
      const price = data.price ?? product.price;
      const oldPrice = data.oldPrice !== undefined ? data.oldPrice : product.oldPrice;

      if (hasWrongDiscount(price, oldPrice)) {
        errors.push('oldPrice must be greater than price (send oldPrice: null to remove it)');
      }
    }

    if (errors.length) {
      return res.status(400).json({ error: errors.join(', ') });
    }

    product.set(data);
    await product.save();

    res.status(200).json({ data: product });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
