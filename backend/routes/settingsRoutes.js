const express = require('express');
const { promoCodes, ...rules } = require('../config/store');

const router = express.Router();

// GET /api/settings - delivery, tax and gift rules
router.get('/', (req, res) => {
  res.status(200).json({ data: rules });
});

// GET /api/settings/promo/:code - check one promo code
router.get('/promo/:code', (req, res) => {
  const code = req.params.code.trim().toUpperCase();

  if (!code) {
    return res.status(400).json({ error: 'Promo code is required' });
  }
  if (!Object.prototype.hasOwnProperty.call(promoCodes, code)) {
    return res.status(404).json({ error: 'Promo code not found' });
  }

  res.status(200).json({ data: { code, ...promoCodes[code] } });
});

module.exports = router;
