const http = require('http');

function req(method, path, body=null, extraHeaders={}) {
  return new Promise((resolve) => {
    const data = body ? JSON.stringify(body) : null;
    const opts = {
      hostname: 'localhost', port: 3000, path,
      method, headers: {'Content-Type':'application/json', ...extraHeaders},
    };
    if (data) opts.headers['Content-Length'] = Buffer.byteLength(data);
    const r = http.request(opts, res => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => {
        try { resolve({status: res.statusCode, data: JSON.parse(d), headers: res.headers}); }
        catch { resolve({status: res.statusCode, data: d, headers: res.headers}); }
      });
    });
    r.on('error', e => resolve({error: e.message}));
    if (data) r.write(data);
    r.end();
  });
}

function fmt(n) { return '$' + Number(n).toFixed(2); }

(async () => {
  console.log('=== ShopEase API Tests ===\n');
  let passed = 0; let failed = 0;

  function check(label, cond) {
    if(cond){console.log('  ✅',label);passed++;}
    else{console.log('  ❌',label);failed++;}
  }

  // 1. Categories
  const cats = await req('GET', '/api/categories');
  console.log('[1] Categories:', cats.status);
  check('status 200', cats.status === 200);
  check('6 categories', cats.data.length === 6);
  cats.data.forEach(c => console.log('     ',c.icon,c.name,'('+c.product_count+' products)'));

  // 2. All products
  const prods = await req('GET', '/api/products?limit=20');
  console.log('\n[2] Products (all):', prods.status);
  check('status 200', prods.status === 200);
  check('18 products', prods.data.total === 18);
  console.log('    Total:', prods.data.total);

  // 3. Filter by category
  const phones = await req('GET', '/api/products?category=phones');
  console.log('\n[3] Products (phones):', phones.status);
  check('3 phones', phones.data.products.length === 3);
  phones.data.products.forEach(p => console.log('    -', p.name, fmt(p.discount_price || p.price)));

  // 4. Search
  const search = await req('GET', '/api/products?search=apple');
  console.log('\n[4] Search "apple":', search.status, '| found:', search.data.total);
  check('found products', search.data.total > 0);

  // 5. Product detail
  const detail = await req('GET', '/api/products/1');
  console.log('\n[5] Product detail (id=1):', detail.status);
  check('status 200', detail.status === 200);
  check('has related', detail.data.related.length > 0);
  console.log('    Name:', detail.data.product.name);
  console.log('    Brand:', detail.data.product.brand);
  console.log('    Specs keys:', Object.keys(detail.data.product.specs || {}).join(', '));

  // 6. Register
  const ts = Date.now();
  const reg = await req('POST', '/api/auth/register', {
    email: `user${ts}@test.com`, username: `user${ts}`,
    password: 'password123', first_name: 'John', last_name: 'Doe'
  });
  console.log('\n[6] Register:', reg.status);
  check('status 201', reg.status === 201);
  check('has token', !!reg.data.token);
  const token = reg.data.token;

  // 7. Login
  const login = await req('POST', '/api/auth/login', { email: `user${ts}@test.com`, password: 'password123' });
  console.log('\n[7] Login:', login.status);
  check('status 200', login.status === 200);
  check('correct user', login.data.user?.first_name === 'John');

  // 8. Me endpoint
  const me = await req('GET', '/api/auth/me', null, { Authorization: 'Bearer ' + token });
  console.log('\n[8] Auth me:', me.status);
  check('status 200', me.status === 200);

  // 9. Add to cart
  const addCart = await req('POST', '/api/cart/add', { product_id: 1, quantity: 2 });
  console.log('\n[9] Add to cart:', addCart.status);
  check('status 200', addCart.status === 200);
  const cartCookie = addCart.headers['set-cookie']?.[0]?.split(';')[0] || '';
  check('got cart cookie', !!cartCookie);
  check('has item', addCart.data.items?.length > 0);
  console.log('    Cookie:', cartCookie.slice(0,35)+'...');
  console.log('    Total:', addCart.data.total);

  // 10. Get cart
  const getCart = await req('GET', '/api/cart', null, { Cookie: cartCookie });
  console.log('\n[10] Get cart:', getCart.status);
  check('status 200', getCart.status === 200);
  check('1 item', getCart.data.items?.length === 1);
  check('correct qty', getCart.data.items?.[0]?.quantity === 2);

  // 11. Place order
  const order = await req('POST', '/api/orders', {
    shipping_name: 'John Doe',
    shipping_address: '123 Main St',
    shipping_city: 'New York',
    shipping_zip: '10001',
    shipping_country: 'United States',
    payment_method: 'card'
  }, { Cookie: cartCookie, Authorization: 'Bearer ' + token });
  console.log('\n[11] Place order:', order.status);
  check('status 201', order.status === 201);
  check('has order id', !!order.data.order?.id);
  console.log('    Order ID:', order.data.order?.id, '| Total:', fmt(order.data.order?.total));

  // 12. Get orders
  const orders = await req('GET', '/api/orders', null, { Authorization: 'Bearer ' + token });
  console.log('\n[12] Get orders:', orders.status);
  check('status 200', orders.status === 200);
  check('has 1 order', orders.data.length === 1);

  // 13. Static files
  const indexHtml = await req('GET', '/');
  console.log('\n[13] Static files (index.html):', indexHtml.status);
  check('status 200', indexHtml.status === 200);

  console.log('\n══════════════════════════════');
  console.log(`Results: ${passed} passed, ${failed} failed`);
  if (failed === 0) console.log('🎉 ALL TESTS PASSED!');
  else console.log('⚠️ Some tests failed');
  process.exit(failed > 0 ? 1 : 0);
})();
