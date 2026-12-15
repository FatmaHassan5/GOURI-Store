// Run with: node --test
// These tests only check validation, so no database connection is needed.
const test = require('node:test');
const assert = require('node:assert');
const mongoose = require('mongoose');
const Review = require('../models/Review');

const validData = () => ({
  productId: new mongoose.Types.ObjectId(),
  reviewerName: 'Sara',
  rating: 5,
  title: 'Great',
  comment: 'Love this product'
});

const errorsOf = async (data) => {
  try {
    await new Review(data).validate();
    return null;
  } catch (err) {
    return err.errors;
  }
};

test('valid review passes validation', async () => {
  assert.strictEqual(await errorsOf(validData()), null);
});

test('title is optional and defaults to empty text', async () => {
  const data = validData();
  delete data.title;
  const review = new Review(data);
  await review.validate();
  assert.strictEqual(review.title, '');
});

for (const field of ['productId', 'reviewerName', 'rating', 'comment']) {
  test(`${field} is required`, async () => {
    const data = validData();
    delete data[field];
    const errors = await errorsOf(data);
    assert.ok(errors && errors[field], `expected an error on ${field}`);
  });
}

test('rating below 1 is rejected', async () => {
  const errors = await errorsOf({ ...validData(), rating: 0 });
  assert.ok(errors && errors.rating);
});

test('rating above 5 is rejected', async () => {
  const errors = await errorsOf({ ...validData(), rating: 6 });
  assert.ok(errors && errors.rating);
});

test('productId must be a valid ID', async () => {
  const errors = await errorsOf({ ...validData(), productId: 'abc' });
  assert.ok(errors && errors.productId);
});

test('comment longer than 1000 characters is rejected', async () => {
  const errors = await errorsOf({ ...validData(), comment: 'a'.repeat(1001) });
  assert.ok(errors && errors.comment);
});
