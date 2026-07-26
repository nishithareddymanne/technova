# ShopEase E-Commerce 🛍️

A fully-featured e-commerce application built with pure Node.js (no npm packages!) and vanilla HTML/CSS/JavaScript.

## Tech Stack

| Layer | Technology |
|---|---|
| **Backend** | Node.js (built-in `http`, `crypto`, `fs` modules) |
| **Database** | SQLite (built-in `node:sqlite` — Node.js v24+) |
| **Frontend** | HTML5, Vanilla CSS, Vanilla JavaScript |
| **Runtime** | `agy-node` (comes with Antigravity IDE) |

> **Zero npm dependencies** — runs entirely on built-in Node.js modules.

## Features

- 🛍️ **Product Listings** — 18 products across 6 categories
- 🔍 **Search & Filter** — Search by name/brand, filter by category, sort by price/rating
- 📄 **Product Detail Pages** — Full specs, gallery, related products
- 🛒 **Shopping Cart** — Add/remove/update quantities, session-based (no login required)
- 💳 **Checkout** — Shipping form, payment method selection, order confirmation
- 👤 **User Auth** — Register & Login with JWT-like sessions
- 📋 **Order History** — View past orders with status, items, shipping info
- 📱 **Responsive** — Mobile-first design

## Categories

| Category | Icon | Products |
|---|---|---|
| TVs | 📺 | Samsung QLED, LG OLED, Sony BRAVIA |
| Phones | 📱 | iPhone 16 Pro, Galaxy S25 Ultra, Pixel 9 Pro |
| Laptops | 💻 | MacBook Pro M4, Dell XPS 15, ASUS ROG G16 |
| Tablets | 📟 | iPad Pro M4, Galaxy Tab S10 Ultra, Surface Pro 11 |
| Headsets | 🎧 | Sony WH-1000XM6, Bose QC Ultra, SteelSeries Nova Pro |
| AirPods | 🎵 | AirPods Pro 2, Galaxy Buds3 Pro, Sony WF-1000XM6 |

## Running the App

```powershell
# Start the server
agy-node server.js
```

Then open **http://localhost:3000** in your browser.

## Project Structure

```
shopease/
├── server.js           ← Node.js HTTP + REST API server
├── shopease.db         ← SQLite database (auto-created)
├── test-api.js         ← API test suite (24 tests)
├── package.json
└── frontend/
    ├── index.html      ← Home / Product listings
    ├── product.html    ← Product detail page
    ├── cart.html       ← Shopping cart
    ├── checkout.html   ← Checkout & order placement
    ├── login.html      ← Login / Register
    ├── orders.html     ← Order history
    ├── css/
    │   └── style.css   ← Full design system (dark theme)
    └── js/
        ├── api.js      ← Shared utilities, auth, nav, toast
        ├── main.js     ← Home page logic
        ├── product.js  ← Product detail logic
        ├── cart.js     ← Cart management
        ├── checkout.js ← Checkout flow
        ├── auth.js     ← Login/register forms
        └── orders.js   ← Order history
```

## API Endpoints

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/categories` | — | List all 6 categories with product count |
| GET | `/api/products` | — | List products (filter, search, sort, paginate) |
| GET | `/api/products/:id` | — | Product detail + related products |
| POST | `/api/auth/register` | — | Register new user |
| POST | `/api/auth/login` | — | Login → returns auth token |
| POST | `/api/auth/logout` | Token | Logout |
| GET | `/api/auth/me` | Token | Get current user |
| GET | `/api/cart` | Cookie | Get cart items |
| POST | `/api/cart/add` | Cookie | Add item to cart |
| PUT | `/api/cart/:id` | Cookie | Update item quantity |
| DELETE | `/api/cart/:id` | Cookie | Remove item from cart |
| GET | `/api/orders` | Token | Get user's order history |
| POST | `/api/orders` | Token/Cookie | Place new order |
| GET | `/api/orders/:id` | Token | Get order detail |

## Running Tests

```powershell
agy-node test-api.js
# Expected: 24 passed, 0 failed
```
