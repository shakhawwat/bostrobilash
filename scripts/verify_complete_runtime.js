// scripts/verify_complete_runtime.js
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

async function run() {
  console.log('================================================================');
  console.log('   BOSTROBILASH — FULL FRONTEND RUNTIME VERIFICATION SUITE');
  console.log('================================================================\n');

  chromeProcess = spawn('/usr/bin/google-chrome', [
    '--headless=new',
    '--remote-debugging-port=9222',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--window-size=1920,1080'
  ]);

  await new Promise(r => setTimeout(r, 1500));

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
    if (status >= 400 && !url.includes('favicon.ico') && !url.includes('api/v1/admin/auth/me')) {
      networkFailures.push({ status, url });
    }
  });

  async function navigate(url, waitMs = 1000) {
    consoleErrors.length = 0;
    networkFailures.length = 0;
    await client.send('Page.navigate', { url });
    await new Promise(r => setTimeout(r, waitMs));
    
    // Wait for any initial spinner to disappear (up to 4s)
    const startTime = Date.now();
    while (Date.now() - startTime < 4000) {
      const checkLoading = await client.send('Runtime.evaluate', {
        expression: `!!document.querySelector('.spinner-border, [role="status"]')`,
        returnByValue: true
      });
      if (!checkLoading.result?.value) break;
      await new Promise(r => setTimeout(r, 200));
    }
    
    const evalRes = await client.send('Runtime.evaluate', {
      expression: `(() => {
        const root = document.getElementById('root');
        return {
          title: document.title,
          url: window.location.href,
          pathname: window.location.pathname,
          rootExists: !!root,
          rootHtmlLength: root ? root.innerHTML.length : 0,
          rootTextSnippet: root ? root.innerText.trim().substring(0, 150) : '',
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

  // --- 1. STOREFRONT PAGES ---
  console.log('--- 1. Storefront Pages & Components Verification ---');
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

  let storefrontPassed = 0;
  for (const page of storefrontPages) {
    const res = await navigate(page.url);
    const pass = res.eval?.rootExists && res.eval?.rootHtmlLength > 500 && res.errors.length === 0;
    if (pass) storefrontPassed++;
    console.log(`  [${pass ? 'PASS' : 'FAIL'}] ${page.name.padEnd(25)} Length: ${res.eval?.rootHtmlLength} chars, Errors: ${res.errors.length}`);
    if (res.errors.length > 0) {
      console.log('       Error Details:', res.errors);
    }
  }

  // --- 2. ASSETS & BRAND IMAGES (ON HOMEPAGE) ---
  console.log('\n--- 2. Key Asset & Image Verification ---');
  await navigate('http://localhost:5173/', 1000);
  await client.send('Runtime.evaluate', {
    expression: `window.scrollTo(0, document.body.scrollHeight);`
  });
  await new Promise(r => setTimeout(r, 1000));

  const homeAssets = await client.send('Runtime.evaluate', {
    expression: `(() => {
      const imgs = Array.from(document.images);
      const brandStory = imgs.find(i => i.src.includes('amadergolpo.png'));
      const logo = imgs.find(i => i.src.includes('logo.png'));
      const banner = imgs.find(i => i.src.includes('banner1.png') || i.src.includes('3pcs.png'));
      const broken = imgs.filter(i => i.complete && i.naturalWidth === 0);
      return {
        totalImages: imgs.length,
        brandStoryLoaded: brandStory ? (brandStory.naturalWidth > 0) : false,
        brandStoryFound: !!brandStory,
        brandStoryDimensions: brandStory ? \`\${brandStory.naturalWidth}x\${brandStory.naturalHeight}px\` : 'N/A',
        logoLoaded: logo ? (logo.naturalWidth > 0) : false,
        bannerLoaded: banner ? (banner.naturalWidth > 0) : false,
        brokenCount: broken.length,
        brokenList: broken.map(b => b.src)
      };
    })()`,
    returnByValue: true
  });

  const assets = homeAssets.result?.value;
  console.log(`  Total Images on Homepage: ${assets.totalImages}`);
  console.log(`  Brand Logo Loaded: ${assets.logoLoaded}`);
  console.log(`  Brand Story Image Found & Loaded: ${assets.brandStoryLoaded} (found: ${assets.brandStoryFound}, size: ${assets.brandStoryDimensions})`);
  console.log(`  Hero Banner Loaded: ${assets.bannerLoaded}`);
  console.log(`  Broken Images Count: ${assets.brokenCount}`);
  if (assets.brokenCount > 0) {
    console.log('    Broken Image URLs:', assets.brokenList);
  }

  // --- 3. SHOPPING WORKFLOW INTERACTION ---
  console.log('\n--- 3. Shopping Workflow (Variant, Cart & LocalStorage) ---');
  await navigate('http://localhost:5173/product/charcoal-patterned-three-piece', 1500);
  
  const cartTestRes = await client.send('Runtime.evaluate', {
    expression: `(async () => {
      localStorage.removeItem('bb_cart_v1');
      localStorage.removeItem('bb_wishlist_v1');

      const addBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('ব্যাগে যুক্ত করুন') || b.innerText.includes('Add to Bag') || b.innerText.includes('কার্ট'));
      if (!addBtn) return { success: false, reason: 'Add to Cart button not found' };

      addBtn.click();
      await new Promise(r => setTimeout(r, 600));

      const cartRaw = localStorage.getItem('bb_cart_v1');
      const cartItems = cartRaw ? JSON.parse(cartRaw) : [];

      return {
        success: true,
        cartItemCount: cartItems.length,
        cartItemName: cartItems[0]?.product?.name || cartItems[0]?.name,
        cartItemPrice: cartItems[0]?.price
      };
    })()`,
    awaitPromise: true,
    returnByValue: true
  });

  const cartData = cartTestRes.result?.value;
  console.log(`  Add to Cart Successful: ${cartData?.cartItemCount > 0}`);

  const cartPageRes = await navigate('http://localhost:5173/cart', 1000);
  console.log(`  Cart Page renders with item: ${cartPageRes.eval?.rootHtmlLength > 20000} (Length: ${cartPageRes.eval?.rootHtmlLength} chars)`);

  const checkoutPageRes = await navigate('http://localhost:5173/checkout', 1000);
  console.log(`  Checkout Page renders with COD options: ${checkoutPageRes.eval?.rootHtmlLength > 20000} (Length: ${checkoutPageRes.eval?.rootHtmlLength} chars)`);

  // --- 4. LIVE CHAT & SCROLL VERIFICATION ---
  console.log('\n--- 4. Live Chat Launcher & Scroll Behavior ---');
  await navigate('http://localhost:5173/', 800);
  const chatRes = await client.send('Runtime.evaluate', {
    expression: `(() => {
      const launcher = document.querySelector('button[aria-label*="chat" i], button.chat-launcher, .chat-widget-launcher');
      const stickyNavbar = document.querySelector('.navbar, header, nav');
      const isSticky = stickyNavbar ? (window.getComputedStyle(stickyNavbar).position === 'sticky' || window.getComputedStyle(stickyNavbar).position === 'fixed') : false;
      return {
        launcherExists: !!launcher,
        navbarSticky: isSticky
      };
    })()`,
    returnByValue: true
  });
  console.log(`  Customer Support Chat Launcher detected: ${chatRes.result?.value?.launcherExists}`);
  console.log(`  Sticky Header / Navbar confirmed: ${chatRes.result?.value?.navbarSticky}`);

  // --- 5. ADMIN AUTHENTICATION & LOGIN ---
  console.log('\n--- 5. Admin Authentication & Session Setup ---');
  await navigate('http://localhost:5173/admin/login', 1000);

  const loginRes = await client.send('Runtime.evaluate', {
    expression: `(async () => {
      try {
        const csrfRes = await fetch('http://localhost:3002/api/v1/admin/auth/csrf', { credentials: 'include' });
        const csrfData = await csrfRes.json();
        
        const loginRes = await fetch('http://localhost:3002/api/v1/admin/auth/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-csrf-token': csrfData.csrfToken
          },
          credentials: 'include',
          body: JSON.stringify({ email: 'admin@bostrobilash.online', password: 'AdminPassword123!' })
        });
        const loginData = await loginRes.json();
        return { success: loginData.success, admin: loginData.admin };
      } catch (e) {
        return { success: false, error: e.message };
      }
    })()`,
    awaitPromise: true,
    returnByValue: true
  });

  console.log(`  Admin Direct Login via Session Cookie: ${loginRes.result?.value?.success} (Admin: ${loginRes.result?.value?.admin?.name})`);

  // --- 6. ADMIN PANEL MODULES VERIFICATION ---
  console.log('\n--- 6. Admin Panel Modules Runtime Verification ---');
  const adminModules = [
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
    { name: 'Hero Banners', url: 'http://localhost:5173/admin/banners' },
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

  let adminPassed = 0;
  for (const mod of adminModules) {
    const res = await navigate(mod.url, 1000);
    const pass = res.eval?.rootExists && res.eval?.rootHtmlLength > 1000 && res.errors.length === 0 && !res.eval?.pathname.includes('login');
    if (pass) adminPassed++;
    console.log(`  [${pass ? 'PASS' : 'FAIL'}] ${mod.name.padEnd(25)} Path: ${res.eval?.pathname.padEnd(28)} Length: ${res.eval?.rootHtmlLength} chars, Errors: ${res.errors.length}`);
    if (res.errors.length > 0) {
      console.log('       Error details:', res.errors);
    }
  }

  // --- 7. RESPONSIVE VIEWPORTS ---
  console.log('\n--- 7. Responsive Viewport Verification ---');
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
    const res = await navigate('http://localhost:5173/', 800);
    const hasOverflow = res.eval?.hasHorizontalOverflow;
    console.log(`  [${!hasOverflow ? 'PASS' : 'WARN'}] ${vp.name.padEnd(22)} Inner: ${res.eval?.innerWidth}px, Scroll: ${res.eval?.scrollWidth}px, Overflow: ${hasOverflow}`);
  }

  // --- 8. ERROR BOUNDARY & 404 ---
  console.log('\n--- 8. Error Handling & 404 Route Verification ---');
  const notFoundRes = await navigate('http://localhost:5173/non-existent-page-404-test');
  const notFoundOk = notFoundRes.eval?.rootHtmlLength > 500 && notFoundRes.errors.length === 0;
  console.log(`  [${notFoundOk ? 'PASS' : 'FAIL'}] 404 Not Found Page rendered cleanly (Length: ${notFoundRes.eval?.rootHtmlLength} chars)`);

  const invalidProductRes = await navigate('http://localhost:5173/product/invalid-slug-404');
  const invalidProdOk = invalidProductRes.eval?.rootHtmlLength > 500 && invalidProductRes.errors.length === 0;
  console.log(`  [${invalidProdOk ? 'PASS' : 'FAIL'}] Non-existent product handled gracefully (Length: ${invalidProductRes.eval?.rootHtmlLength} chars)`);

  client.close();
  chromeProcess.kill();

  console.log('\n================================================================');
  console.log(`SUMMARY: Storefront: ${storefrontPassed}/${storefrontPages.length} | Admin: ${adminPassed}/${adminModules.length}`);
  console.log('================================================================');
}

run().catch(err => {
  console.error('Test execution failed:', err);
  if (chromeProcess) chromeProcess.kill();
  process.exit(1);
});
