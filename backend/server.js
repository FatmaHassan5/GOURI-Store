require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const productReadRoutes = require('./routes/productReadRoutes');
const productWriteRoutes = require('./routes/productWriteRoutes');
const productDeleteRoutes = require('./routes/productDeleteRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const authRoutes = require('./routes/authRoutes');
const settingsRoutes = require('./routes/settingsRoutes');
const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use('/api/products', productReadRoutes);
app.use('/api/products', productWriteRoutes);
app.use('/api/products', productDeleteRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/settings', settingsRoutes);
// Category photos for the home page (the files are in frontend/images)
app.get('/api/categories', (req, res) => {
  res.json({
    data: [
      { name: 'Skincare', image: '/images/skincare.jpg' },
      { name: 'Haircare', image: '/images/haircare.jpg' },
      { name: 'Body Care', image: '/images/body-care.jpg' },
      { name: 'Fragrances', image: '/images/fragrances.jpg' }
    ]
  });
});

// Quick check that the server is alive
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Unknown API route
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Serve the Phase 1 pages
app.get('/', (req, res) => res.redirect('/home/index.html'));
app.use(express.static(path.join(__dirname, '../frontend')));

// Error handler (must stay last)
app.use((err, req, res, next) => {
  if (err.name === 'ValidationError' || err.name === 'CastError') {
    return res.status(400).json({ error: err.message });
  }
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'Server error' : err.message });
});

// Connect to the database first, then start listening
connectDB()
  .then(() => {
    app.listen(PORT, (err) => {
      if (err) {
        console.error('Server failed to start:', err.message);
        process.exit(1);
      }
      console.log(`Server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('MongoDB connection failed:', err.message);
    process.exit(1);
  });