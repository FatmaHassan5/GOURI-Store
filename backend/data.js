const rows = [
['Rose Glow Serum', 'Skincare', 68, 80, 4.9, 128, 'rose-glow-serum'],
['Hydrating Face Cream', 'Skincare', 54, null, 4.8, 94, 'hydrating-face-cream'],
['Gentle Daily Cleanser', 'Skincare', 36, null, 4.7, 62, 'gentle-daily-cleanser'],
['Daily Sun SPF 50', 'Skincare', 42, null, 4.9, 81, 'daily-sun-spf50'],
['Nourishing Hair Mask', 'Haircare', 48, null, 4.6, 45, 'nourishing-hair-mask'],
['Gouri Eau de Parfum', 'Fragrances', 110, null, 5.0, 39, 'gouri-eau-de-parfum'],
['Argan Repair Shampoo', 'Haircare', 29, 34, 4.5, 52, 'argan-shampoo'],
['Silk Hair Oil', 'Haircare', 38, null, 4.7, 70, 'silk-hair-oil'],
['Velvet Body Butter', 'Body Care', 44, null, 4.8, 88, 'velvet-body-butter'],
['Rose Body Scrub', 'Body Care', 32, 40, 4.6, 57, 'rose-body-scrub'],
['Amber Night Perfume', 'Fragrances', 96, null, 4.9, 33, 'amber-night-perfume'],
['Jade Facial Roller', 'Beauty Tools', 26, null, 4.4, 41, 'jade-roller'],
['Rose Quartz Gua Sha', 'Beauty Tools', 31, null, 4.7, 64, 'gua-sha'],
['Brightening Eye Cream', 'Skincare', 58, 65, 4.8, 76, 'eye-cream'],
['Botanical Hand Cream', 'Body Care', 22, null, 4.5, 49, 'hand-cream'],
['Champagne Mist Parfum', 'Fragrances', 125, null, 4.9, 28, 'champagne-mist']
];

module.exports = rows.map(
([name, category, price, oldPrice, rating, reviewsCount, file]) => ({
name, category, price, oldPrice, rating, reviewsCount,
image: `images/products/${file}.jpg`
})
);