// scripts/verify_frontend_runtime.js
const { spawn } = require('child_process');
const http = require('http');

let chromeProcess;

function get(url) {
  return new Promise((resolve, reject) => {
    http.get(url, res => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch (e) {
          resolve(data);
        }
      });
    }).on('error', reject);
  });
}

class CDPClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.ws = null;
    this.id = 0;
    this.callbacks = new Map();
    this.eventListeners = new Map();
  }

  async connect() {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(this.wsUrl);
      this.ws.onopen = () => resolve();
      this.ws.onerror = reject;
      this.ws.onmessage = (event) => {
        const msg = JSON.parse(event.data);
        if (msg.id && this.callbacks.has(msg.id)) {
          const cb = this.callbacks.get(msg.id);
          this.callbacks.delete(msg.id);
          if (msg.error) cb.reject(new Error(msg.error.message));
          else cb.resolve(msg.result);
        } else if (msg.method) {
          const listeners = this.eventListeners.get(msg.method) || [];
          for (const fn of listeners) fn(msg.params);
        }
      };
    });
  }

  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++this.id;
      this.callbacks.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  on(event, fn) {
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, []);
    }
    this.eventListeners.get(event).push(fn);
  }

  close() {
    if (this.ws) this.ws.close();
  }
}

async function runVerification() {
  console.log('=== STARTING BOSTROBILASH FRONTEND RUNTIME VERIFICATION ===\n');

  chromeProcess = spawn('/usr/bin/google-chrome', [
    '--headless=new',
    '--remote-debugging-port=9222',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--window-size=1920,1080'
  ]);

  await new Promise(r => setTimeout(r, 1500));

  const version = await get('http://127.0.0.1:9222/json/version');
  const tabs = await get('http://127.0.0.1:9222/json/list');
  const targetTab = tabs[0] || await get('http://127.0.0.1:9222/json/new');

  const client = new CDPClient(targetTab.webSocketDebuggerUrl);
  await client.connect();

  await client.send('Page.enable');
  await client.send('Runtime.enable');
  await client.send('Console.enable');
  await client.send('Network.enable');

  const consoleErrors = [];
  const networkFailures = [];

  client.on('Console.messageAdded', params => {
    if (params.message.level === 'error') {
      consoleErrors.push({ text: params.message.text, url: params.message.url });
    }
  });

  client.on('Runtime.exceptionThrown', params => {
    consoleErrors.push({
      text: params.exceptionDetails.text + (params.exceptionDetails.exception?.description || ''),
      url: params.exceptionDetails.url
    });
  });

  client.on('Network.responseReceived', params => {
    const status = params.response.status;
    const url = params.response.url;
    if (status >= 400 && !url.includes('favicon.ico')) {
      networkFailures.push({ status, url });
    }
  });

  async function navigate(url, waitMs = 1200) {
    consoleErrors.length = 0;
    networkFailures.length = 0;
    await client.send('Page.navigate', { url });
    await new Promise(r => setTimeout(r, waitMs));
    
    // Evaluate DOM state
    const evalRes = await client.send('Runtime.evaluate', {
      expression: `(() => {
        const root = document.getElementById('root');
        return {
          title: document.title,
          rootExists: !!root,
          rootHtmlLength: root ? root.innerHTML.length : 0,
          rootText: root ? root.innerText.trim().substring(0, 150) : '',
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
          hasHorizontalOverflow: document.documentElement.scrollWidth > window.innerWidth,
          images: Array.from(document.images).map(img => ({
            src: img.src,
            naturalWidth: img.naturalWidth,
            complete: img.complete
          }))
        };
      })()`,
      returnByValue: true
    });

    return {
      eval: evalRes.result?.value,
      errors: [...consoleErrors],
      networkFailures: [...networkFailures]
    };
  }

  // 1. STOREFRONT PAGES TEST
  console.log('--- 1. Testing Storefront Pages ---');
  const storefrontPages = [
    { name: 'Homepage', url: 'http://localhost:5173/' },
    { name: 'Shop All', url: 'http://localhost:5173/shop' },
    { name: 'Category: Three-Piece', url: 'http://localhost:5173/category/three-piece' },
    { name: 'Product Details', url: 'http://localhost:5173/product/charcoal-patterned-three-piece' },
    { name: 'New Arrivals', url: 'http://localhost:5173/new-arrivals' },
    { name: 'Special Offers', url: 'http://localhost:5173/offers' },
    { name: 'Search', url: 'http://localhost:5173/search' },
    { name: 'Wishlist', url: 'http://localhost:5173/wishlist' },
    { name: 'Cart', url: 'http://localhost:5173/cart' },
    { name: 'Checkout', url: 'http://localhost:5173/checkout' },
    { name: 'Order Tracking', url: 'http://localhost:5173/track-order' },
    { name: 'About Us', url: 'http://localhost:5173/about' },
    { name: 'Contact Us', url: 'http://localhost:5173/contact' },
    { name: 'FAQ', url: 'http://localhost:5173/faq' },
    { name: 'Return Policy', url: 'http://localhost:5173/return-policy' },
    { name: 'Privacy Policy', url: 'http://localhost:5173/privacy-policy' },
    { name: 'Terms & Conditions', url: 'http://localhost:5173/terms' }
  ];

  let storefrontPass = true;
  for (const page of storefrontPages) {
    const res = await navigate(page.url);
    const isOk = res.eval?.rootExists && res.eval?.rootHtmlLength > 200 && res.errors.length === 0;
    if (!isOk) storefrontPass = false;
    console.log(`  [${isOk ? 'PASS' : 'FAIL'}] ${page.name.padEnd(25)} Root HTML: ${res.eval?.rootHtmlLength} chars, Console Errors: ${res.errors.length}`);
    if (res.errors.length > 0) {
      console.log('       Errors:', res.errors);
    }
  }

  // 2. BRAND STORY & IMAGE ASSETS TEST
  console.log('\n--- 2. Testing Brand Story & Key Images on Homepage ---');
  const homeRes = await navigate('http://localhost:5173/');
  const images = homeRes.eval?.images || [];
  const brandStoryImg = images.find(img => img.src.includes('amadergolpo.png') || img.src.includes('brand-story'));
  const logoImg = images.find(img => img.src.includes('logo.png'));
  console.log(`  Logo image found: ${!!logoImg} (naturalWidth: ${logoImg?.naturalWidth}px)`);
  console.log(`  Brand story image found: ${!!brandStoryImg} (naturalWidth: ${brandStoryImg?.naturalWidth}px, complete: ${brandStoryImg?.complete})`);
  const brokenImages = images.filter(img => img.complete && img.naturalWidth === 0);
  console.log(`  Broken images on Homepage: ${brokenImages.length}`);
  if (brokenImages.length > 0) {
    console.log('       Broken URLs:', brokenImages.map(b => b.src));
  }

  // 3. ADMIN AUTHENTICATION & LOGIN
  console.log('\n--- 3. Testing Admin Login & Session ---');
  await navigate('http://localhost:5173/admin/login');
  
  // Fill login credentials
  const loginEval = await client.send('Runtime.evaluate', {
    expression: `(async () => {
      const emailInput = document.querySelector('input[type="email"], input[name="email"]');
      const passInput = document.querySelector('input[type="password"], input[name="password"]');
      const form = document.querySelector('form');
      if (!emailInput || !passInput) return { success: false, reason: 'Inputs not found' };

      emailInput.value = 'admin@bostrobilash.com';
      emailInput.dispatchEvent(new Event('input', { bubbles: true }));
      passInput.value = 'AdminPassword123!';
      passInput.dispatchEvent(new Event('input', { bubbles: true }));

      const submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.click();
      else form.dispatchEvent(new Event('submit', { bubbles: true }));

      return { success: true };
    })()`,
    awaitPromise: true,
    returnByValue: true
  });

  await new Promise(r => setTimeout(r, 2000));
  const postLoginRes = await navigate('http://localhost:5173/admin');
  const isAdminLoggedIn = postLoginRes.eval?.rootText?.includes('Dashboard') || postLoginRes.eval?.rootText?.includes('Admin');
  console.log(`  Admin Login successful: ${isAdminLoggedIn} (Root HTML: ${postLoginRes.eval?.rootHtmlLength} chars)`);

  // 4. ADMIN PANEL MODULES RUNTIME TEST
  console.log('\n--- 4. Testing Admin Panel Modules ---');
  const adminPages = [
    { name: 'Dashboard', url: 'http://localhost:5173/admin' },
    { name: 'Products', url: 'http://localhost:5173/admin/products' },
    { name: 'Categories', url: 'http://localhost:5173/admin/categories' },
    { name: 'Inventory', url: 'http://localhost:5173/admin/inventory' },
    { name: 'Purchases', url: 'http://localhost:5173/admin/purchases' },
    { name: 'Orders', url: 'http://localhost:5173/admin/orders' },
    { name: 'Create Invoice', url: 'http://localhost:5173/admin/invoices/create' },
    { name: 'Manual Sales', url: 'http://localhost:5173/admin/manual-sales' },
    { name: 'All Invoices', url: 'http://localhost:5173/admin/invoices' },
    { name: 'Channel Reports', url: 'http://localhost:5173/admin/channel-reports' },
    { name: 'Customers', url: 'http://localhost:5173/admin/customers' },
    { name: 'Delivery Zones', url: 'http://localhost:5173/admin/delivery' },
    { name: 'COD Settlements', url: 'http://localhost:5173/admin/cod-settlements' },
    { name: 'Accounts Overview', url: 'http://localhost:5173/admin/accounts' },
    { name: 'Expenses', url: 'http://localhost:5173/admin/expenses' },
    { name: 'Cashbook', url: 'http://localhost:5173/admin/cashbook' },
    { name: 'Financial Reports', url: 'http://localhost:5173/admin/reports' },
    { name: 'Banners', url: 'http://localhost:5173/admin/banners' },
    { name: 'Coupons', url: 'http://localhost:5173/admin/coupons' },
    { name: 'Reviews', url: 'http://localhost:5173/admin/reviews' },
    { name: 'Tracking & Analytics', url: 'http://localhost:5173/admin/marketing/tracking' },
    { name: 'Marketing & SEO', url: 'http://localhost:5173/admin/marketing' },
    { name: 'Live Chat', url: 'http://localhost:5173/admin/live-chat' },
    { name: 'Contact Messages', url: 'http://localhost:5173/admin/messages' },
    { name: 'Pages & Policies', url: 'http://localhost:5173/admin/pages' },
    { name: 'General Settings', url: 'http://localhost:5173/admin/settings' },
    { name: 'Team Members', url: 'http://localhost:5173/admin/settings/users' },
    { name: 'Roles & Permissions', url: 'http://localhost:5173/admin/settings/roles' },
    { name: 'Activity History', url: 'http://localhost:5173/admin/settings/activity' },
    { name: 'Change Password', url: 'http://localhost:5173/admin/change-password' }
  ];

  let adminPass = true;
  for (const page of adminPages) {
    const res = await navigate(page.url);
    const isOk = res.eval?.rootExists && res.eval?.rootHtmlLength > 500 && res.errors.length === 0;
    if (!isOk) adminPass = false;
    console.log(`  [${isOk ? 'PASS' : 'FAIL'}] ${page.name.padEnd(25)} Root HTML: ${res.eval?.rootHtmlLength} chars, Console Errors: ${res.errors.length}`);
    if (res.errors.length > 0) {
      console.log('       Errors:', res.errors);
    }
  }

  // 5. RESPONSIVE VIEWPORT TESTING
  console.log('\n--- 5. Testing Responsive Viewports ---');
  const viewports = [
    { name: '1920px Desktop', width: 1920, height: 1080 },
    { name: '1440px Laptop', width: 1440, height: 900 },
    { name: '1024px Small Desktop', width: 1024, height: 768 },
    { name: '768px Tablet', width: 768, height: 1024 },
    { name: '390px Mobile', width: 390, height: 844 },
    { name: '360px Small Mobile', width: 360, height: 780 }
  ];

  for (const vp of viewports) {
    await client.send('Emulation.setDeviceMetricsOverride', {
      width: vp.width,
      height: vp.height,
      deviceScaleFactor: 1,
      mobile: vp.width < 768
    });
    const res = await navigate('http://localhost:5173/');
    const hasOverflow = res.eval?.hasHorizontalOverflow;
    console.log(`  [${!hasOverflow ? 'PASS' : 'WARN'}] ${vp.name.padEnd(22)} Inner: ${res.eval?.innerWidth}px, Scroll: ${res.eval?.scrollWidth}px, Overflow: ${hasOverflow}`);
  }

  // 6. ERROR HANDLING & 404 ROUTE
  console.log('\n--- 6. Testing Error Handling & NotFound Route ---');
  const notFoundRes = await navigate('http://localhost:5173/random-invalid-route-xyz-404');
  const notFoundOk = notFoundRes.eval?.rootHtmlLength > 100 && (notFoundRes.eval?.rootText?.includes('404') || notFoundRes.eval?.rootText?.includes('পাওয়া যায়নি'));
  console.log(`  [${notFoundOk ? 'PASS' : 'FAIL'}] 404 Route rendered properly (Root HTML: ${notFoundRes.eval?.rootHtmlLength} chars)`);

  const invalidProductRes = await navigate('http://localhost:5173/product/non-existent-product-slug-xyz');
  const invalidProdOk = invalidProductRes.eval?.rootExists && invalidProductRes.eval?.rootHtmlLength > 100;
  console.log(`  [${invalidProdOk ? 'PASS' : 'FAIL'}] Invalid Product Graceful handling (Root HTML: ${invalidProductRes.eval?.rootHtmlLength} chars, Console Errors: ${invalidProductRes.errors.length})`);

  // Close Chrome
  client.close();
  chromeProcess.kill();
  console.log('\n=== VERIFICATION FINISHED ===');
}

runVerification().catch(err => {
  console.error('Test Suite Failed:', err);
  if (chromeProcess) chromeProcess.kill();
  process.exit(1);
});
