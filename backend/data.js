// Real products from real brands (GOURI is a multi-brand store).
// slug = image file name, q = search text used by seed.js to find the photo on Open Beauty Facts.
// Prices are sample EGP values. Rating and reviews count are worked out by seed.js from the reviews below.
const rows = [
  // name, brand, category, price, oldPrice, slug, search, description
  ['Hydrating Facial Cleanser', 'CeraVe', 'Skincare', 520, 600, 'cerave-hydrating-cleanser', 'CeraVe Hydrating Facial Cleanser', 'Gentle non-foaming cleanser with ceramides and hyaluronic acid for normal to dry skin.'],
  ['Moisturising Cream', 'CeraVe', 'Skincare', 640, null, 'cerave-moisturising-cream', 'CeraVe Moisturising Cream', 'Rich daily cream with 3 essential ceramides that keeps skin hydrated for 24 hours.'],
  ['Niacinamide 10% + Zinc 1%', 'The Ordinary', 'Skincare', 450, null, 'ordinary-niacinamide', 'The Ordinary Niacinamide 10% Zinc 1%', 'High-strength serum that helps reduce the look of blemishes and congested skin.'],
  ['Anthelios UVMune 400 SPF50+', 'La Roche-Posay', 'Skincare', 980, 1100, 'lrp-anthelios', 'La Roche-Posay Anthelios SPF 50', 'Very high protection sunscreen with a light, non-greasy fluid texture.'],
  ['Revitalift Hyaluronic Acid Serum', "L'Oréal Paris", 'Skincare', 590, null, 'loreal-revitalift-serum', "L'Oréal Paris Revitalift Hyaluronic Acid Serum", 'Anti-wrinkle serum with pure hyaluronic acid for plumper, hydrated skin.'],
  ['Elvive Total Repair 5 Shampoo', "L'Oréal Paris", 'Haircare', 210, null, 'elvive-shampoo', "L'Oréal Paris Elvive Total Repair 5 Shampoo", 'Repairing shampoo for damaged hair that cleans gently and restores strength.'],
  ['Pro-V Repair & Protect Conditioner', 'Pantene', 'Haircare', 180, 210, 'pantene-conditioner', 'Pantene Pro-V Repair Protect Conditioner', 'Nourishing conditioner that helps protect hair from daily damage.'],
  ['Anti-Dandruff Shampoo Classic Clean', 'Head & Shoulders', 'Haircare', 195, null, 'head-shoulders-shampoo', 'Head & Shoulders Classic Clean Shampoo', 'Anti-dandruff shampoo that gives lasting flake protection and fresh hair.'],
  ['Deeply Nourishing Body Wash', 'Dove', 'Body Care', 160, null, 'dove-body-wash', 'Dove Deeply Nourishing Body Wash', 'Creamy body wash with NutriumMoisture that leaves skin soft and smooth.'],
  ['Original Moisturizing Lotion', 'Vaseline', 'Body Care', 140, 165, 'vaseline-lotion', 'Vaseline Intensive Care Body Lotion', 'Body lotion that restores moisture to dry skin for lasting softness.'],
  ['Nivea Soft Moisturising Cream', 'Nivea', 'Body Care', 120, null, 'nivea-soft', 'Nivea Soft Moisturising Cream', 'Light, quick-absorbing cream for face, hands and body.'],
  ['Khamrah Eau de Parfum', 'Lattafa', 'Fragrances', 1250, 1400, 'lattafa-khamrah', 'Lattafa Khamrah', 'Warm and sweet oriental fragrance with notes of cinnamon, dates and vanilla.'],
  ['Yara Eau de Parfum', 'Lattafa', 'Fragrances', 950, null, 'lattafa-yara', 'Lattafa Yara', 'Soft, creamy and fruity fragrance with orchid, vanilla and tropical notes.'],
  ['Eau de Parfum Light Blue', 'Dolce & Gabbana', 'Fragrances', 3600, null, 'dg-light-blue', 'Dolce Gabbana Light Blue', 'Fresh Mediterranean fragrance with Sicilian lemon, apple and cedar.'],
  ['Lash Sensational Mascara', 'Maybelline', 'Beauty Tools', 420, 480, 'maybelline-lash-sensational', 'Maybelline Lash Sensational Mascara', 'Fanning brush mascara for full, separated lashes.'],
  ['Fit Me Matte + Poreless Foundation', 'Maybelline', 'Beauty Tools', 480, null, 'maybelline-fit-me', 'Maybelline Fit Me Matte Poreless Foundation', 'Lightweight foundation that mattifies and refines the look of pores.']
];

const products = rows.map(
  ([name, brand, category, price, oldPrice, slug, search, description]) => ({
    name, brand, category, price, oldPrice, description,
    image: `/images/products/${slug}.jpg`, // filled by seed.js (placeholder if no photo was found)
    _slug: slug,
    _search: search
  })
);

// Sample reviews: product slug, reviewer name, rating, title, comment
const reviewRows = [
  ['cerave-hydrating-cleanser', 'Mariam A.', 5, 'Gentle and clean', 'Does not dry my skin at all. I use it morning and night.'],
  ['cerave-hydrating-cleanser', 'Nour H.', 4, 'Good for dry skin', 'Cleans well without the tight feeling. A bit pricey but worth it.'],
  ['cerave-moisturising-cream', 'Salma K.', 5, 'Best winter cream', 'Thick but absorbs well. My skin stays soft all day.'],
  ['cerave-moisturising-cream', 'Rana M.', 5, '', 'Great for face and body, and the pump makes it easy to use.'],
  ['ordinary-niacinamide', 'Dalia S.', 4, 'Helps with blemishes', 'I saw fewer breakouts after three weeks. Slightly sticky at first.'],
  ['ordinary-niacinamide', 'Hana T.', 5, 'Simple and effective', 'Small bottle, big results. I use it every morning.'],
  ['lrp-anthelios', 'Yasmin F.', 5, 'No white cast', 'Light texture and no greasy feeling under makeup.'],
  ['lrp-anthelios', 'Laila R.', 5, 'Perfect for the beach', 'Strong protection and it did not sting my eyes.'],
  ['loreal-revitalift-serum', 'Farah E.', 4, 'Nice glow', 'Skin feels plumper after a week. Easy to layer.'],
  ['loreal-revitalift-serum', 'Aya W.', 5, '', 'Lightweight and absorbs fast. I will buy it again.'],
  ['elvive-shampoo', 'Jana B.', 4, 'Hair feels stronger', 'Less breakage after a month and it smells nice.'],
  ['elvive-shampoo', 'Reem G.', 5, 'Great value', 'Cleans well and leaves my hair soft.'],
  ['pantene-conditioner', 'Nada Z.', 4, 'Soft hair', 'Detangles easily. I leave it on for two minutes.'],
  ['pantene-conditioner', 'Malak D.', 5, '', 'Does the job for a very good price.'],
  ['head-shoulders-shampoo', 'Omar S.', 5, 'Flakes are gone', 'My scalp stopped itching after a few washes.'],
  ['head-shoulders-shampoo', 'Karim L.', 4, 'Works well', 'Fresh smell and it lasts a long time.'],
  ['dove-body-wash', 'Mona Y.', 5, 'So creamy', 'Leaves my skin soft and not tight after the shower.'],
  ['dove-body-wash', 'Heba N.', 5, '', 'Gentle scent and a big bottle that lasts.'],
  ['vaseline-lotion', 'Esraa O.', 4, 'Good for dry legs', 'Absorbs quickly and keeps skin soft for hours.'],
  ['vaseline-lotion', 'Shaimaa A.', 5, '', 'A classic. My skin feels much better in winter.'],
  ['nivea-soft', 'Amira Q.', 5, 'Light and soft', 'I use it on my hands and face. Absorbs in seconds.'],
  ['nivea-soft', 'Sara I.', 5, 'Love it', 'Smells fresh and the jar is a good size.'],
  ['lattafa-khamrah', 'Ahmed M.', 5, 'Warm and sweet', 'Long lasting and I get compliments every time.'],
  ['lattafa-khamrah', 'Tarek H.', 5, 'Great for winter', 'The cinnamon and dates notes are lovely.'],
  ['lattafa-yara', 'Jomana A.', 5, 'Soft and girly', 'Creamy and sweet, and it lasts the whole day.'],
  ['lattafa-yara', 'Rawan S.', 4, '', 'Very nice scent for the price. Better in cool weather.'],
  ['dg-light-blue', 'Mazen K.', 5, 'Fresh classic', 'Perfect for summer. The lemon note is very clean.'],
  ['dg-light-blue', 'Lina F.', 4, 'Beautiful but pricey', 'Lovely scent, though it fades faster than I expected.'],
  ['maybelline-lash-sensational', 'Doaa R.', 5, 'Full lashes', 'Separates every lash and does not clump.'],
  ['maybelline-lash-sensational', 'Nermeen E.', 4, '', 'Good volume. It needs a makeup remover to come off.'],
  ['maybelline-fit-me', 'Basma T.', 4, 'Natural matte look', 'Covers well and feels light. Pick your shade carefully.'],
  ['maybelline-fit-me', 'Eman G.', 5, 'My daily foundation', 'Stays matte for hours and does not feel heavy.']
];

const reviews = reviewRows.map(([slug, reviewerName, rating, title, comment]) => ({
  slug, reviewerName, rating, title, comment
}));

module.exports = { products, reviews };
