/**
 * techNova - Pure Node.js Backend Server
 * Uses ONLY built-in Node.js modules: http, fs, path, crypto, node:sqlite
 * No npm packages required.
 */

'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const PORT = 3000;
const DB_PATH = path.join(__dirname, 'technova.db');
const FRONTEND_DIR = path.join(__dirname, 'frontend');

// ─── Database Setup ───────────────────────────────────────────────────────────

const db = new DatabaseSync(DB_PATH);

function initDB() {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      icon TEXT NOT NULL,
      description TEXT
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      category_id INTEGER NOT NULL REFERENCES categories(id),
      price REAL NOT NULL,
      discount_price REAL,
      description TEXT,
      stock INTEGER DEFAULT 10,
      rating REAL DEFAULT 4.0,
      review_count INTEGER DEFAULT 0,
      image TEXT,
      brand TEXT,
      specs TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      salt TEXT NOT NULL,
      first_name TEXT DEFAULT '',
      last_name TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      address TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id),
      expires_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS cart_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      product_id INTEGER NOT NULL REFERENCES products(id),
      quantity INTEGER DEFAULT 1,
      UNIQUE(session_id, product_id)
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER REFERENCES users(id),
      guest_email TEXT,
      total REAL NOT NULL,
      status TEXT DEFAULT 'pending',
      shipping_name TEXT,
      shipping_address TEXT,
      shipping_city TEXT,
      shipping_zip TEXT,
      shipping_country TEXT,
      payment_method TEXT DEFAULT 'card',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL REFERENCES orders(id),
      product_id INTEGER NOT NULL REFERENCES products(id),
      quantity INTEGER NOT NULL,
      price REAL NOT NULL,
      product_name TEXT NOT NULL
    );
  `);
}

// ─── Seed Data ────────────────────────────────────────────────────────────────

function seedData() {
  const catCount = db.prepare('SELECT COUNT(*) as c FROM categories').get().c;
  if (catCount > 0) return;

  const categories = [
    { name: 'TVs', slug: 'tvs', icon: '📺', description: 'Smart TVs, OLED, QLED & more' },
    { name: 'Phones', slug: 'phones', icon: '📱', description: 'Smartphones from top brands' },
    { name: 'Laptops', slug: 'laptops', icon: '💻', description: 'Laptops for work and gaming' },
    { name: 'Tablets', slug: 'tablets', icon: '📟', description: 'iPads, Android tablets & more' },
    { name: 'Headsets', slug: 'headsets', icon: '🎧', description: 'Gaming & professional headsets' },
    { name: 'AirPods', slug: 'airpods', icon: '🎵', description: 'Wireless earbuds & AirPods' },
  ];

  const insertCat = db.prepare('INSERT INTO categories (name,slug,icon,description) VALUES (?,?,?,?)');
  categories.forEach(c => insertCat.run(c.name, c.slug, c.icon, c.description));

  const getCat = db.prepare('SELECT id FROM categories WHERE slug=?');

  const products = [
    // TVs
    { name: 'Samsung 65" QLED 4K Smart TV', slug: 'samsung-65-qled-4k', cat: 'tvs', price: 1299.99, discount: 999.99, brand: 'Samsung', rating: 4.7, reviews: 2341, stock: 15, image: 'tv1.jpg', specs: '{"Resolution":"4K UHD","Panel":"QLED","HDR":"HDR10+","Refresh Rate":"120Hz","Smart TV":"Tizen OS","Ports":"4x HDMI, 3x USB"}', desc: 'Experience stunning 4K QLED visuals with Quantum HDR and Tizen smart platform. Perfect for cinematic home entertainment.' },
    { name: 'LG C3 55" OLED evo TV', slug: 'lg-c3-55-oled', cat: 'tvs', price: 1499.99, discount: 1199.99, brand: 'LG', rating: 4.9, reviews: 1876, stock: 10, image: 'tv2.jpg', specs: '{"Resolution":"4K UHD","Panel":"OLED evo","HDR":"Dolby Vision IQ","Refresh Rate":"120Hz","Smart TV":"webOS 23","Ports":"4x HDMI 2.1, 3x USB"}', desc: 'LG OLED evo delivers perfect blacks, infinite contrast, and brilliant colors. The gold standard in home cinema.' },
    { name: 'Sony 75" BRAVIA XR LED TV', slug: 'sony-75-bravia-xr', cat: 'tvs', price: 1999.99, discount: 1599.99, brand: 'Sony', rating: 4.8, reviews: 987, stock: 8, image: 'tv3.jpg', specs: '{"Resolution":"4K UHD","Panel":"LED","HDR":"Dolby Vision, HDR10","Refresh Rate":"120Hz","Smart TV":"Google TV","Processor":"XR Cognitive"}', desc: 'Sony Cognitive Processor XR processes images like the human brain, creating incredible realism and immersion.' },

    // Phones
    { name: 'Apple iPhone 16 Pro 256GB', slug: 'iphone-16-pro-256', cat: 'phones', price: 1099.99, discount: null, brand: 'Apple', rating: 4.9, reviews: 5621, stock: 25, image: 'phone1.jpg', specs: '{"Chip":"A18 Pro","Display":"6.3\\" Super Retina XDR","Camera":"48MP + 48MP + 12MP Triple","Battery":"4685mAh","Storage":"256GB","Color":"Desert Titanium"}', desc: 'iPhone 16 Pro with A18 Pro chip, Camera Control, and titanium design. The most advanced iPhone ever made.' },
    { name: 'Samsung Galaxy S25 Ultra 512GB', slug: 'samsung-s25-ultra', cat: 'phones', price: 1249.99, discount: 1099.99, brand: 'Samsung', rating: 4.8, reviews: 3241, stock: 20, image: 'phone2.jpg', specs: '{"Chip":"Snapdragon 8 Elite","Display":"6.9\\" Dynamic AMOLED","Camera":"200MP + 50MP + 10MP + 12MP","Battery":"5000mAh","Storage":"512GB","S Pen":"Included"}', desc: 'The Galaxy S25 Ultra redefines mobile productivity with integrated S Pen and Galaxy AI capabilities.' },
    { name: 'Google Pixel 9 Pro 128GB', slug: 'google-pixel-9-pro', cat: 'phones', price: 899.99, discount: 799.99, brand: 'Google', rating: 4.7, reviews: 1432, stock: 18, image: 'phone3.jpg', specs: '{"Chip":"Google Tensor G4","Display":"6.3\\" LTPO OLED","Camera":"50MP + 48MP + 48MP Triple","Battery":"4700mAh","Storage":"128GB","AI":"Gemini built-in"}', desc: 'Pixel 9 Pro brings Google AI directly to your pocket with the most capable camera system on any Pixel.' },

    // Laptops
    { name: 'Apple MacBook Pro 14" M4 Pro', slug: 'macbook-pro-14-m4', cat: 'laptops', price: 1999.99, discount: null, brand: 'Apple', rating: 4.9, reviews: 2187, stock: 12, image: 'laptop1.jpg', specs: '{"Chip":"M4 Pro 12-core","RAM":"24GB Unified","Storage":"512GB SSD","Display":"14.2\\" Liquid Retina XDR","Battery":"Up to 22hrs","Ports":"3x Thunderbolt 4"}', desc: 'MacBook Pro with M4 Pro chip delivers extraordinary performance for creative professionals and developers.' },
    { name: 'Dell XPS 15 Intel Core Ultra 9', slug: 'dell-xps-15-ultra9', cat: 'laptops', price: 1799.99, discount: 1599.99, brand: 'Dell', rating: 4.7, reviews: 876, stock: 9, image: 'laptop2.jpg', specs: '{"CPU":"Intel Core Ultra 9 185H","RAM":"32GB DDR5","Storage":"1TB NVMe","Display":"15.6\\" OLED 3.5K","GPU":"NVIDIA RTX 4060","Battery":"86Whr"}', desc: 'The XPS 15 pairs stunning OLED visuals with cutting-edge Intel Core Ultra performance for ultimate portability.' },
    { name: 'ASUS ROG Zephyrus G16 RTX 4080', slug: 'asus-rog-zephyrus-g16', cat: 'laptops', price: 2499.99, discount: 2199.99, brand: 'ASUS', rating: 4.8, reviews: 654, stock: 7, image: 'laptop3.jpg', specs: '{"CPU":"AMD Ryzen 9 8945HS","RAM":"32GB DDR5","Storage":"2TB NVMe","Display":"16\\" QHD+ 240Hz","GPU":"NVIDIA RTX 4080 12GB","Cooling":"Tri-fan Pulsar"}', desc: 'The ROG Zephyrus G16 is the ultimate gaming laptop with RTX 4080 power in an ultra-slim chassis.' },

    // Tablets
    { name: 'Apple iPad Pro 13" M4 WiFi 256GB', slug: 'ipad-pro-13-m4', cat: 'tablets', price: 1299.99, discount: null, brand: 'Apple', rating: 4.9, reviews: 1654, stock: 14, image: 'tablet1.jpg', specs: '{"Chip":"M4","Display":"13\\" Ultra Retina XDR OLED","Storage":"256GB","Camera":"12MP Wide + 10MP Ultra Wide","Battery":"Up to 10hrs","Pencil":"Apple Pencil Pro"}', desc: 'iPad Pro with M4 chip and the most advanced display ever on an iPad. Impossibly thin and incredibly capable.' },
    { name: 'Samsung Galaxy Tab S10 Ultra 5G', slug: 'samsung-tab-s10-ultra', cat: 'tablets', price: 1099.99, discount: 949.99, brand: 'Samsung', rating: 4.7, reviews: 987, stock: 11, image: 'tablet2.jpg', specs: '{"Chip":"Snapdragon 8 Gen 3","Display":"14.6\\" Dynamic AMOLED 2X","Storage":"256GB","RAM":"12GB","5G":"Yes","S Pen":"Included"}', desc: 'Galaxy Tab S10 Ultra is the most powerful Android tablet ever, with a massive AMOLED display and S Pen.' },
    { name: 'Microsoft Surface Pro 11 Copilot+', slug: 'surface-pro-11', cat: 'tablets', price: 1399.99, discount: 1249.99, brand: 'Microsoft', rating: 4.6, reviews: 543, stock: 8, image: 'tablet3.jpg', specs: '{"Chip":"Snapdragon X Elite","RAM":"32GB","Storage":"512GB SSD","Display":"13\\" PixelSense Flow","Windows":"11 Home","Copilot+":"Yes"}', desc: 'Surface Pro 11 is the first Copilot+ PC with extraordinary AI performance and all-day battery life.' },

    // Headsets
    { name: 'Sony WH-1000XM6 Wireless ANC', slug: 'sony-wh1000xm6', cat: 'headsets', price: 399.99, discount: 329.99, brand: 'Sony', rating: 4.9, reviews: 4321, stock: 30, image: 'headset1.jpg', specs: '{"Driver":"40mm","ANC":"Industry-leading","Battery":"30hrs","Bluetooth":"5.3","Codec":"LDAC, AAC, SBC","Weight":"250g"}', desc: 'The WH-1000XM6 sets the new benchmark for noise cancellation with 8 microphones and AI processing.' },
    { name: 'Bose QuietComfort Ultra Headphones', slug: 'bose-qc-ultra', cat: 'headsets', price: 429.99, discount: 379.99, brand: 'Bose', rating: 4.8, reviews: 2876, stock: 22, image: 'headset2.jpg', specs: '{"Driver":"Custom","ANC":"CustomTune ANC","Battery":"24hrs","Bluetooth":"5.3","Immersive Audio":"Yes","Weight":"250g"}', desc: 'Bose QuietComfort Ultra delivers world-class ANC plus immersive audio for a transformative listening experience.' },
    { name: 'SteelSeries Arctis Nova Pro Wireless', slug: 'steelseries-arctis-nova-pro', cat: 'headsets', price: 349.99, discount: 299.99, brand: 'SteelSeries', rating: 4.7, reviews: 1543, stock: 18, image: 'headset3.jpg', specs: '{"Driver":"40mm Neodymium","ANC":"Active","Battery":"22hrs + Swappable","Connectivity":"WiFi 2.4GHz + Bluetooth","Platform":"PC, PS5, Mobile"}', desc: 'The Nova Pro Wireless is the ultimate gaming headset with dual-system connectivity and active noise cancellation.' },

    // AirPods
    { name: 'Apple AirPods Pro 2nd Gen USB-C', slug: 'airpods-pro-2', cat: 'airpods', price: 249.99, discount: 219.99, brand: 'Apple', rating: 4.9, reviews: 8765, stock: 40, image: 'airpods1.jpg', specs: '{"Chip":"H2","ANC":"Adaptive Transparency","Battery":"6hrs (30 with case)","Case":"MagSafe + USB-C","Water":"IPX4","Spatial Audio":"Yes"}', desc: 'AirPods Pro 2 with H2 chip delivers up to 2x more ANC than ever before with Adaptive Audio and Conversation Awareness.' },
    { name: 'Samsung Galaxy Buds3 Pro', slug: 'samsung-galaxy-buds3-pro', cat: 'airpods', price: 229.99, discount: 199.99, brand: 'Samsung', rating: 4.7, reviews: 2341, stock: 35, image: 'airpods2.jpg', specs: '{"Driver":"10.5mm + 6mm","ANC":"Intelligent ANC","Battery":"6hrs (30 with case)","Bluetooth":"5.4","Water":"IPX7","AI":"Galaxy AI Audio"}', desc: 'Galaxy Buds3 Pro with blade-style design features intelligent ANC and Galaxy AI for an exceptional audio experience.' },
    { name: 'Sony WF-1000XM6 True Wireless', slug: 'sony-wf1000xm6', cat: 'airpods', price: 279.99, discount: 249.99, brand: 'Sony', rating: 4.8, reviews: 1987, stock: 28, image: 'airpods3.jpg', specs: '{"Driver":"8.4mm","ANC":"Industry-leading","Battery":"8hrs (24 with case)","Bluetooth":"5.3","Codec":"LDAC","Water":"IPX4"}', desc: 'Sony WF-1000XM6 earbuds deliver the industry\'s best noise cancelling with exceptional sound quality and LDAC support.' },
  ];

  const insertProd = db.prepare(`
    INSERT INTO products (name,slug,category_id,price,discount_price,description,stock,rating,review_count,image,brand,specs)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
  `);

  products.forEach(p => {
    const cat = getCat.get(p.cat);
    if (cat) {
      insertProd.run(p.name, p.slug, cat.id, p.price, p.discount || null, p.desc, p.stock, p.rating, p.reviews, p.image, p.brand, p.specs);
    }
  });

  console.log('✅ Database seeded with', products.length, 'products across 6 categories.');
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function hashPassword(password, salt) {
  return crypto.createHmac('sha256', salt).update(password).digest('hex');
}

function generateToken() {
  return crypto.randomBytes(32).toString('hex');
}

function generateSessionId() {
  return crypto.randomBytes(16).toString('hex');
}

function parseBody(req) {
  return new Promise((resolve) => {
    let body = '';
    req.on('data', chunk => { body += chunk.toString(); });
    req.on('end', () => {
      try { resolve(JSON.parse(body)); }
      catch { resolve({}); }
    });
  });
}

function json(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  });
  res.end(body);
}

function getAuthUser(req) {
  const auth = req.headers['authorization'] || '';
  const token = auth.replace('Bearer ', '').trim();
  if (!token) return null;
  const now = new Date().toISOString();
  const session = db.prepare('SELECT * FROM sessions WHERE token=? AND expires_at > ?').get(token, now);
  if (!session) return null;
  return db.prepare('SELECT * FROM users WHERE id=?').get(session.user_id);
}

function getCartSessionId(req) {
  const cookie = req.headers['cookie'] || '';
  const match = cookie.match(/cart_session=([a-f0-9]+)/);
  return match ? match[1] : null;
}

function serveFile(res, filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const mimeTypes = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css',
    '.js': 'application/javascript',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.webp': 'image/webp',
  };
  const mime = mimeTypes[ext] || 'application/octet-stream';
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404); res.end('Not Found');
      return;
    }
    res.writeHead(200, { 'Content-Type': mime, 'Cache-Control': 'max-age=60' });
    res.end(data);
  });
}

// ─── Route Handlers ───────────────────────────────────────────────────────────

const routes = {};

function route(method, path, handler) {
  routes[`${method} ${path}`] = handler;
}

// Categories
route('GET', '/api/categories', (req, res) => {
  const cats = db.prepare('SELECT c.*, COUNT(p.id) as product_count FROM categories c LEFT JOIN products p ON p.category_id=c.id GROUP BY c.id').all();
  json(res, 200, cats);
});

// Products
route('GET', '/api/products', (req, res, query) => {
  const { category, search, sort, limit = '12', page = '1' } = query;
  let sql = 'SELECT p.*, c.name as category_name, c.slug as category_slug FROM products p JOIN categories c ON c.id=p.category_id WHERE 1=1';
  const params = [];
  if (category) { sql += ' AND c.slug=?'; params.push(category); }
  if (search) { sql += ' AND (p.name LIKE ? OR p.description LIKE ? OR p.brand LIKE ?)'; const s = `%${search}%`; params.push(s, s, s); }
  if (sort === 'price_asc') sql += ' ORDER BY p.price ASC';
  else if (sort === 'price_desc') sql += ' ORDER BY p.price DESC';
  else if (sort === 'rating') sql += ' ORDER BY p.rating DESC';
  else sql += ' ORDER BY p.id ASC';
  const lim = Math.min(parseInt(limit) || 12, 50);
  const offset = (Math.max(parseInt(page) || 1, 1) - 1) * lim;
  const totalRow = db.prepare(`SELECT COUNT(*) as c FROM products p JOIN categories c ON c.id=p.category_id WHERE 1=1 ${category ? 'AND c.slug=?' : ''} ${search ? 'AND (p.name LIKE ? OR p.description LIKE ? OR p.brand LIKE ?)' : ''}`).get(...params);
  sql += ` LIMIT ${lim} OFFSET ${offset}`;
  const products = db.prepare(sql).all(...params);
  json(res, 200, { products, total: totalRow.c, page: parseInt(page), limit: lim });
});

route('GET', '/api/products/:id', (req, res, query, params) => {
  const p = db.prepare('SELECT p.*, c.name as category_name, c.slug as category_slug FROM products p JOIN categories c ON c.id=p.category_id WHERE p.id=? OR p.slug=?').get(params.id, params.id);
  if (!p) return json(res, 404, { error: 'Product not found' });
  p.specs = p.specs ? JSON.parse(p.specs) : {};
  const related = db.prepare('SELECT * FROM products WHERE category_id=? AND id!=? LIMIT 4').all(p.category_id, p.id);
  json(res, 200, { product: p, related });
});

// Auth
route('POST', '/api/auth/register', async (req, res) => {
  const body = await parseBody(req);
  const { email, username, password, first_name = '', last_name = '' } = body;
  if (!email || !username || !password) return json(res, 400, { error: 'email, username and password required' });
  if (password.length < 6) return json(res, 400, { error: 'Password must be at least 6 characters' });
  const existing = db.prepare('SELECT id FROM users WHERE email=? OR username=?').get(email, username);
  if (existing) return json(res, 409, { error: 'Email or username already in use' });
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = hashPassword(password, salt);
  const result = db.prepare('INSERT INTO users (email,username,password_hash,salt,first_name,last_name) VALUES (?,?,?,?,?,?)').run(email, username, hash, salt, first_name, last_name);
  const token = generateToken();
  const exp = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  db.prepare('INSERT INTO sessions (token,user_id,expires_at) VALUES (?,?,?)').run(token, result.lastInsertRowid, exp);
  // clean old sessions
  json(res, 201, { token, user: { id: result.lastInsertRowid, email, username, first_name, last_name } });
});

route('POST', '/api/auth/login', async (req, res) => {
  const body = await parseBody(req);
  const { email, password } = body;
  if (!email || !password) return json(res, 400, { error: 'email and password required' });
  const user = db.prepare('SELECT * FROM users WHERE email=?').get(email);
  if (!user) return json(res, 401, { error: 'Invalid credentials' });
  const hash = hashPassword(password, user.salt);
  if (hash !== user.password_hash) return json(res, 401, { error: 'Invalid credentials' });
  const token = generateToken();
  const exp = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  db.prepare('INSERT INTO sessions (token,user_id,expires_at) VALUES (?,?,?)').run(token, user.id, exp);
  json(res, 200, { token, user: { id: user.id, email: user.email, username: user.username, first_name: user.first_name, last_name: user.last_name } });
});

route('POST', '/api/auth/logout', (req, res) => {
  const auth = req.headers['authorization'] || '';
  const token = auth.replace('Bearer ', '').trim();
  if (token) db.prepare('DELETE FROM sessions WHERE token=?').run(token);
  json(res, 200, { message: 'Logged out' });
});

route('GET', '/api/auth/me', (req, res) => {
  const user = getAuthUser(req);
  if (!user) return json(res, 401, { error: 'Not authenticated' });
  json(res, 200, { user: { id: user.id, email: user.email, username: user.username, first_name: user.first_name, last_name: user.last_name, phone: user.phone, address: user.address } });
});

// Cart
route('GET', '/api/cart', (req, res) => {
  const sid = getCartSessionId(req);
  if (!sid) return json(res, 200, { items: [], total: 0 });
  const items = db.prepare(`
    SELECT ci.id, ci.quantity, p.id as product_id, p.name, p.price, p.discount_price, p.image, p.brand, p.stock
    FROM cart_items ci JOIN products p ON p.id=ci.product_id
    WHERE ci.session_id=?
  `).all(sid);
  const total = items.reduce((s, i) => s + (i.discount_price || i.price) * i.quantity, 0);
  json(res, 200, { items, total: Math.round(total * 100) / 100 });
});

route('POST', '/api/cart/add', async (req, res) => {
  const body = await parseBody(req);
  let sid = getCartSessionId(req);
  if (!sid) sid = generateSessionId();
  const { product_id, quantity = 1 } = body;
  if (!product_id) return json(res, 400, { error: 'product_id required' });
  const prod = db.prepare('SELECT * FROM products WHERE id=?').get(product_id);
  if (!prod) return json(res, 404, { error: 'Product not found' });
  const qty = Math.max(1, Math.min(parseInt(quantity), prod.stock));
  const existing = db.prepare('SELECT * FROM cart_items WHERE session_id=? AND product_id=?').get(sid, product_id);
  if (existing) {
    const newQty = Math.min(existing.quantity + qty, prod.stock);
    db.prepare('UPDATE cart_items SET quantity=? WHERE id=?').run(newQty, existing.id);
  } else {
    db.prepare('INSERT INTO cart_items (session_id,product_id,quantity) VALUES (?,?,?)').run(sid, product_id, qty);
  }
  const setCookie = `cart_session=${sid}; Path=/; Max-Age=2592000; SameSite=Lax`;
  const items = db.prepare(`SELECT ci.id, ci.quantity, p.id as product_id, p.name, p.price, p.discount_price, p.image, p.brand, p.stock FROM cart_items ci JOIN products p ON p.id=ci.product_id WHERE ci.session_id=?`).all(sid);
  const total = items.reduce((s, i) => s + (i.discount_price || i.price) * i.quantity, 0);
  const headers = { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, Authorization', 'Set-Cookie': setCookie };
  res.writeHead(200, headers);
  res.end(JSON.stringify({ items, total: Math.round(total * 100) / 100, cart_session: sid }));
});

route('PUT', '/api/cart/:id', async (req, res, query, params) => {
  const body = await parseBody(req);
  const sid = getCartSessionId(req);
  if (!sid) return json(res, 401, { error: 'No cart session' });
  const { quantity } = body;
  if (quantity <= 0) {
    db.prepare('DELETE FROM cart_items WHERE id=? AND session_id=?').run(params.id, sid);
  } else {
    db.prepare('UPDATE cart_items SET quantity=? WHERE id=? AND session_id=?').run(quantity, params.id, sid);
  }
  const items = db.prepare(`SELECT ci.id, ci.quantity, p.id as product_id, p.name, p.price, p.discount_price, p.image, p.brand, p.stock FROM cart_items ci JOIN products p ON p.id=ci.product_id WHERE ci.session_id=?`).all(sid);
  const total = items.reduce((s, i) => s + (i.discount_price || i.price) * i.quantity, 0);
  json(res, 200, { items, total: Math.round(total * 100) / 100 });
});

route('DELETE', '/api/cart/:id', (req, res, query, params) => {
  const sid = getCartSessionId(req);
  if (!sid) return json(res, 401, { error: 'No cart session' });
  db.prepare('DELETE FROM cart_items WHERE id=? AND session_id=?').run(params.id, sid);
  const items = db.prepare(`SELECT ci.id, ci.quantity, p.id as product_id, p.name, p.price, p.discount_price, p.image, p.brand, p.stock FROM cart_items ci JOIN products p ON p.id=ci.product_id WHERE ci.session_id=?`).all(sid);
  const total = items.reduce((s, i) => s + (i.discount_price || i.price) * i.quantity, 0);
  json(res, 200, { items, total: Math.round(total * 100) / 100 });
});

// Orders
route('POST', '/api/orders', async (req, res) => {
  const body = await parseBody(req);
  const user = getAuthUser(req);
  const sid = getCartSessionId(req);
  const { shipping_name, shipping_address, shipping_city, shipping_zip, shipping_country, payment_method = 'card', guest_email } = body;
  if (!shipping_name || !shipping_address || !shipping_city || !shipping_zip || !shipping_country) {
    return json(res, 400, { error: 'All shipping fields required' });
  }
  if (!user && !guest_email) return json(res, 400, { error: 'guest_email required for guest checkout' });
  if (!sid) return json(res, 400, { error: 'Cart is empty' });
  const items = db.prepare(`SELECT ci.id, ci.quantity, p.id as product_id, p.name, p.price, p.discount_price, p.stock FROM cart_items ci JOIN products p ON p.id=ci.product_id WHERE ci.session_id=?`).all(sid);
  if (!items.length) return json(res, 400, { error: 'Cart is empty' });
  const total = items.reduce((s, i) => s + (i.discount_price || i.price) * i.quantity, 0);
  const orderResult = db.prepare(`INSERT INTO orders (user_id,guest_email,total,status,shipping_name,shipping_address,shipping_city,shipping_zip,shipping_country,payment_method) VALUES (?,?,?,?,?,?,?,?,?,?)`).run(user ? user.id : null, guest_email || null, Math.round(total * 100) / 100, 'confirmed', shipping_name, shipping_address, shipping_city, shipping_zip, shipping_country, payment_method);
  const orderId = orderResult.lastInsertRowid;
  items.forEach(i => {
    db.prepare('INSERT INTO order_items (order_id,product_id,quantity,price,product_name) VALUES (?,?,?,?,?)').run(orderId, i.product_id, i.quantity, i.discount_price || i.price, i.name);
    const newStock = Math.max(0, i.stock - i.quantity);
    db.prepare('UPDATE products SET stock=? WHERE id=?').run(newStock, i.product_id);
  });
  db.prepare('DELETE FROM cart_items WHERE session_id=?').run(sid);
  const order = db.prepare('SELECT * FROM orders WHERE id=?').get(orderId);
  const orderItems = db.prepare('SELECT * FROM order_items WHERE order_id=?').all(orderId);
  json(res, 201, { order: { ...order, items: orderItems } });
});

route('GET', '/api/orders', (req, res) => {
  const user = getAuthUser(req);
  if (!user) return json(res, 401, { error: 'Authentication required' });
  const orders = db.prepare('SELECT * FROM orders WHERE user_id=? ORDER BY created_at DESC').all(user.id);
  orders.forEach(o => { o.items = db.prepare('SELECT * FROM order_items WHERE order_id=?').all(o.id); });
  json(res, 200, orders);
});

route('GET', '/api/orders/:id', (req, res, query, params) => {
  const user = getAuthUser(req);
  if (!user) return json(res, 401, { error: 'Authentication required' });
  const order = db.prepare('SELECT * FROM orders WHERE id=? AND user_id=?').get(params.id, user.id);
  if (!order) return json(res, 404, { error: 'Order not found' });
  order.items = db.prepare('SELECT * FROM order_items WHERE order_id=?').all(order.id);
  json(res, 200, order);
});

// ─── Router ───────────────────────────────────────────────────────────────────

function matchRoute(method, url) {
  const [pathname] = url.split('?');
  // Try exact match first
  const exact = routes[`${method} ${pathname}`];
  if (exact) return { handler: exact, params: {} };
  // Try parameterized routes
  for (const key of Object.keys(routes)) {
    const [rMethod, rPath] = key.split(' ');
    if (rMethod !== method) continue;
    const rParts = rPath.split('/');
    const uParts = pathname.split('/');
    if (rParts.length !== uParts.length) continue;
    const params = {};
    let match = true;
    for (let i = 0; i < rParts.length; i++) {
      if (rParts[i].startsWith(':')) { params[rParts[i].slice(1)] = uParts[i]; }
      else if (rParts[i] !== uParts[i]) { match = false; break; }
    }
    if (match) return { handler: routes[key], params };
  }
  return null;
}

function parseQuery(url) {
  const idx = url.indexOf('?');
  if (idx === -1) return {};
  const qs = url.slice(idx + 1);
  const result = {};
  qs.split('&').forEach(pair => {
    const [k, v] = pair.split('=').map(decodeURIComponent);
    if (k) result[k] = v || '';
  });
  return result;
}

// ─── HTTP Server ──────────────────────────────────────────────────────────────

const server = http.createServer((req, res) => {
  const url = req.url;
  const method = req.method;

  // CORS preflight
  if (method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    });
    res.end();
    return;
  }

  // API routes
  if (url.startsWith('/api/')) {
    const matched = matchRoute(method, url);
    if (matched) {
      const query = parseQuery(url);
      Promise.resolve(matched.handler(req, res, query, matched.params)).catch(err => {
        console.error('API error:', err);
        json(res, 500, { error: 'Internal server error' });
      });
      return;
    }
    return json(res, 404, { error: 'Not found' });
  }

  // Serve static frontend files
  let filePath;
  const urlPath = url.split('?')[0];
  if (urlPath === '/' || urlPath === '') {
    filePath = path.join(FRONTEND_DIR, 'index.html');
  } else {
    filePath = path.join(FRONTEND_DIR, urlPath);
  }

  // Security: prevent directory traversal
  if (!filePath.startsWith(FRONTEND_DIR)) {
    res.writeHead(403); res.end('Forbidden');
    return;
  }

  fs.stat(filePath, (err, stat) => {
    if (!err && stat.isDirectory()) {
      filePath = path.join(filePath, 'index.html');
    }
    serveFile(res, filePath);
  });
});

// ─── Start ────────────────────────────────────────────────────────────────────

initDB();
seedData();
server.listen(PORT, () => {
  console.log('');
  console.log('╔═══════════════════════════════════════════╗');
  console.log('║   🚀  techNova E-Commerce Server          ║');
  console.log('╠═══════════════════════════════════════════╣');
  console.log(`║   Running at: http://localhost:${PORT}       ║`);
  console.log('║   Press Ctrl+C to stop                    ║');
  console.log('╚═══════════════════════════════════════════╝');
  console.log('');
});
