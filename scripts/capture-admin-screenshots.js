const { spawn } = require('child_process');
const http = require('http');
const fs = require('fs');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');

dotenv.config({ path: 'backend/.env' });

const { User } = require('../backend/src/models');
const { connectDB, disconnectDB } = require('../backend/src/config/database');

const CHROME_PORT = 9224;

function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function getJson(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = '';
      res.on('data', (c) => (data += c));
      res.on('end', () => resolve(JSON.parse(data)));
    }).on('error', reject);
  });
}

async function main() {
  await connectDB();

  // Create temporary admin for screenshot
  const testEmail = 'screenshot_admin@bostrobilash.com';
  const testPassword = 'AdminSecretPassword123!';
  await User.deleteOne({ email: testEmail });

  const passwordHash = await bcrypt.hash(testPassword, 10);
  await User.create({
    name: 'তানভীর আহমেদ',
    email: testEmail,
    passwordHash,
    role: 'admin',
    isActive: true
  });

  console.log('✓ Created screenshot admin');

  // Spawn Chrome in headless mode with debugging
  const chrome = spawn('google-chrome', [
    '--headless=new',
    '--disable-gpu',
    `--remote-debugging-port=${CHROME_PORT}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--user-data-dir=/tmp/chrome-admin-test-' + Date.now(),
    'http://localhost:5173/admin/login'
  ]);

  try {
    await wait(2500);
    const versionInfo = await getJson(`http://localhost:${CHROME_PORT}/json/list`);
    const targetWs = versionInfo[0]?.webSocketDebuggerUrl;
    if (!targetWs) throw new Error('Could not find Chrome websocket URL');

    const ws = new WebSocket(targetWs);
    await new Promise((resolve, reject) => {
      ws.onopen = resolve;
      ws.onerror = reject;
    });

    let id = 1;
    function send(method, params = {}) {
      return new Promise((resolve, reject) => {
        const curId = id++;
        const listener = (event) => {
          const res = JSON.parse(event.data);
          if (res.id === curId) {
            ws.removeEventListener('message', listener);
            if (res.error) reject(res.error);
            else resolve(res.result);
          }
        };
        ws.addEventListener('message', listener);
        ws.send(JSON.stringify({ id: curId, method, params }));
      });
    }

    await send('Page.enable');
    await send('Runtime.enable');

    // Perform Login via evaluation in page
    const loginScript = `
      (async () => {
        const res = await window.fetch('http://localhost:3002/api/v1/admin/auth/csrf', { credentials: 'include' });
        const data = await res.json();
        const csrfToken = data.csrfToken;
        const loginRes = await window.fetch('http://localhost:3002/api/v1/admin/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-csrf-token': csrfToken },
          body: JSON.stringify({ email: '${testEmail}', password: '${testPassword}' }),
          credentials: 'include'
        });
        return await loginRes.json();
      })()
    `;

    const loginEval = await send('Runtime.evaluate', {
      expression: loginScript,
      awaitPromise: true,
      returnByValue: true
    });
    console.log('✓ Evaluated login in browser context:', loginEval.result?.value?.success);

    // Navigate to /admin
    await send('Page.navigate', { url: 'http://localhost:5173/admin' });
    await wait(3000);

    // 1. Capture Desktop Screenshot
    await send('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false
    });
    await wait(1000);
    const desktopShot = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync('docs/admin-desktop.png', Buffer.from(desktopShot.data, 'base64'));
    console.log('✓ Captured docs/admin-desktop.png');

    // 2. Capture Mobile Screenshot
    await send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 1,
      mobile: true
    });
    await wait(1000);
    const mobileShot = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync('docs/admin-mobile.png', Buffer.from(mobileShot.data, 'base64'));
    console.log('✓ Captured docs/admin-mobile.png');

    ws.close();
  } finally {
    chrome.kill('SIGTERM');
    await User.deleteOne({ email: testEmail });
    await disconnectDB();
    console.log('✓ Cleaned up test admin and browser');
  }
}

main().then(() => process.exit(0)).catch(err => {
  console.error('Screenshot script error:', err);
  process.exit(1);
});
