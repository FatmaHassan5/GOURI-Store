const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
    {
        // Link to the reviewed product (Product ID)
        productId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Product',
            required: [true, 'productId is required'],
            index: true
        },
        reviewerName: {
            type: String,
            required: [true, 'reviewerName is required'],
            trim: true,
            maxlength: 60
        },
        rating: {
            type: Number,
            required: [true, 'rating is required'],
            min: [1, 'rating must be at least 1'],
            max: [5, 'rating must be at most 5']
        },
        title: { type: String, trim: true, maxlength: 100, default: '' },
        comment: {
            type: String,
            required: [true, 'comment is required'],
            trim: true,
            maxlength: 1000
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model('Review', reviewSchema);