/**
 * add-product.js — Add a new product to techNova
 * Usage: agy-node add-product.js
 * Edit the PRODUCT object below, then run the script.
 */

const { DatabaseSync } = require('node:sqlite');
const path = require('path');

const db = new DatabaseSync(path.join(__dirname, 'technova.db'));

// ═══════════════════════════════════════════════════
//  ✏️  EDIT THIS SECTION to add your product
// ═══════════════════════════════════════════════════
const PRODUCT = {
  name:           'Sony Xperia 1 VI 256GB',       // Product name
  slug:           'sony-xperia-1-vi-256gb',        // URL-friendly ID (must be unique)
  category:       'phones',                        // tvs | phones | laptops | tablets | headsets | airpods
  price:          1199.99,                         // Original price
  discount_price: 999.99,                          // Sale price (or null for no discount)
  brand:          'Sony',
  stock:          20,
  rating:         4.6,
  review_count:   312,
  image:          'phone1.jpg',                    // Image filename from /images/ folder
  description:    'Sony Xperia 1 VI features a stunning 4K OLED display, pro-grade camera system with optical zoom, and Snapdragon 8 Gen 3 chipset.',
  specs: {
    'Chip':       'Snapdragon 8 Gen 3',
    'Display':    '6.5" 4K OLED 120Hz',
    'Camera':     '52MP + 12MP + 12MP Triple',
    'Battery':    '5000mAh',
    'Storage':    '256GB',
    'Water':      'IP68',
  }
};
// ═══════════════════════════════════════════════════

function addProduct(p) {
  // Look up category
  const cat = db.prepare('SELECT id, name FROM categories WHERE slug = ?').get(p.category);
  if (!cat) {
    console.error(`❌ Category "${p.category}" not found.`);
    console.log('Available categories:', db.prepare('SELECT slug FROM categories').all().map(c => c.slug).join(', '));
    process.exit(1);
  }

  // Check for duplicate slug
  const existing = db.prepare('SELECT id FROM products WHERE slug = ?').get(p.slug);
  if (existing) {
    console.error(`❌ A product with slug "${p.slug}" already exists (ID: ${existing.id}).`);
    console.log('💡 Change the slug to something unique, e.g. "sony-xperia-1-vi-blue"');
    process.exit(1);
  }

  const specsJson = p.specs ? JSON.stringify(p.specs) : null;

  const result = db.prepare(`
    INSERT INTO products
      (name, slug, category_id, price, discount_price, description, stock, rating, review_count, image, brand, specs)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    p.name, p.slug, cat.id,
    p.price, p.discount_price || null, p.description,
    p.stock || 10, p.rating || 4.0, p.review_count || 0,
    p.image || null, p.brand || '',
    specsJson
  );

  console.log('');
  console.log('✅ Product added successfully!');
  console.log('────────────────────────────────');
  console.log('  ID:       ', result.lastInsertRowid);
  console.log('  Name:     ', p.name);
  console.log('  Category: ', cat.name);
  console.log('  Price:    ', p.discount_price ? `$${p.price} → $${p.discount_price}` : `$${p.price}`);
  console.log('  URL:      ', `http://localhost:3000/product.html?id=${result.lastInsertRowid}`);
  console.log('');
  console.log('🔄 Refresh http://localhost:3000 to see your product!');
}

addProduct(PRODUCT);
