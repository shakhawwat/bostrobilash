require('dotenv').config();
const http = require('http');
const assert = require('assert');
const { connectDB, disconnectDB } = require('../src/config/database');
const { User } = require('../src/models');

const PORT = 3002;

function request(options, data = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        let parsed = null;
        try {
          parsed = JSON.parse(body);
        } catch (e) {
          parsed = body;
        }
        resolve({
          status: res.statusCode,
          headers: res.headers,
          data: parsed,
        });
      });
    });

    req.on('error', reject);

    if (data) {
      if (typeof data === 'string') {
        req.write(data);
      } else {
        req.write(JSON.stringify(data));
      }
    }
    req.end();
  });
}

async function runTests() {
  console.log('--- Starting Admin Live Chat Reply & Presence Tests ---');

  await connectDB();

  const testEmail = 'testadmin_chat_reply@bostrobilash.com';
  const testPassword = 'AdminPassword2026!';

  await User.deleteOne({ email: testEmail });
  const passwordHash = await User.hashPassword(testPassword);
  await User.create({
    name: 'চ্যাট অ্যাডমিন',
    email: testEmail,
    passwordHash,
    role: 'admin',
    isActive: true
  });
  console.log('✓ Created isolated test admin account:', testEmail);

  let adminCookie = '';

  // 1. Fetch initial CSRF token & session cookie
  console.log('1. Fetching initial CSRF Token & Session');
  const initialCsrfRes = await request({
    hostname: 'localhost',
    port: PORT,
    path: '/api/v1/admin/auth/csrf',
    method: 'GET'
  });
  assert.strictEqual(initialCsrfRes.status, 200);
  if (initialCsrfRes.headers['set-cookie']) {
    adminCookie = initialCsrfRes.headers['set-cookie'].map(c => c.split(';')[0]).join('; ');
  }
  const csrfToken = initialCsrfRes.data?.data?.csrfToken || initialCsrfRes.data?.csrfToken;
  assert(csrfToken, 'CSRF token must be present');
  console.log('   ✓ CSRF token received:', csrfToken.substring(0, 8) + '...');

  // 2. Admin Login
  console.log('2. Admin Login');
  const loginRes = await request({
    hostname: 'localhost',
    port: PORT,
    path: '/api/v1/admin/auth/login',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: adminCookie,
      'x-csrf-token': csrfToken
    }
  }, { email: testEmail, password: testPassword });

  assert.strictEqual(loginRes.status, 200, 'Login HTTP status should be 200');
  assert.strictEqual(loginRes.data.success, true, 'Login should succeed');

  if (loginRes.headers['set-cookie']) {
    adminCookie = loginRes.headers['set-cookie'].map(c => c.split(';')[0]).join('; ');
  }
  const loggedInCsrfToken = loginRes.data.csrfToken;
  assert(loggedInCsrfToken, 'Post-login CSRF token must be present');
  console.log('   ✓ Admin login successful, post-login CSRF token captured:', loggedInCsrfToken.substring(0, 8) + '...');

  // 3. Customer creates session & initiates handover
  console.log('3. Customer creating session and message');
  const sessionRes = await request({
    hostname: 'localhost',
    port: PORT,
    path: '/api/v1/chat/session',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, { language: 'bn' });

  assert(sessionRes.status === 200 || sessionRes.status === 201);
  const guestToken = sessionRes.data.data.guestToken;

  const msgRes = await request({
    hostname: 'localhost',
    port: PORT,
    path: '/api/v1/chat/messages',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-chat-guest-token': guestToken
    }
  }, { text: 'আমার জামদানি শাড়ির বুনন নিয়ে কথা বলতে চাই।' });
  assert(msgRes.status === 200 || msgRes.status === 201);
  const conversationId = msgRes.data.data.conversation.id;

  const handoverRes = await request({
    hostname: 'localhost',
    port: PORT,
    path: '/api/v1/chat/handover',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-chat-guest-token': guestToken
    }
  }, {});
  assert.strictEqual(handoverRes.status, 200);
  console.log('   ✓ Customer handover requested, status transitioned to waiting');

  // 4. Admin lists conversations
  console.log('4. Admin listing conversations');
  const listRes = await request({
    hostname: 'localhost',
    port: PORT,
    path: '/api/v1/admin/chat/conversations',
    method: 'GET',
    headers: { Cookie: adminCookie }
  });
  assert.strictEqual(listRes.status, 200);
  const convs = listRes.data.data.conversations;
  const foundConv = convs.find(c => String(c._id) === String(conversationId) || String(c.id) === String(conversationId));
  assert(foundConv, 'Conversation must appear in admin inbox');
  assert.strictEqual(foundConv.status, 'waiting', 'Conversation status should be waiting');
  assert(foundConv.lastMessageText || foundConv.lastMessagePreview, 'lastMessageText/Preview should not be blank');
  assert.notStrictEqual(foundConv.lastMessagePreview, 'No message', 'Preview should not be "No message"');
  console.log('   ✓ Admin inbox shows preview:', foundConv.lastMessagePreview || foundConv.lastMessageText);

  // 5. Admin sends reply with CSRF token
  console.log('5. Admin replying to conversation');
  const replyRes = await request({
    hostname: 'localhost',
    port: PORT,
    path: `/api/v1/admin/chat/conversations/${conversationId}/reply`,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: adminCookie,
      'x-csrf-token': loggedInCsrfToken
    }
  }, { text: 'ধন্যবাদ বস্ত্রবিলাসে যোগাযোগ করার জন্য। আমাদের জামদানি সম্পূর্ণ খাঁটি সুতোয় তৈরি।' });

  assert.strictEqual(replyRes.status, 201, 'Reply status must be 201');
  assert.strictEqual(replyRes.data.success, true);
  const updatedConv = replyRes.data.data.conversation;
  assert.strictEqual(updatedConv.status, 'active', 'Status must be updated to active');
  assert.strictEqual(updatedConv.mode, 'human', 'Mode must be updated to human');
  assert.strictEqual(updatedConv.unreadAdminCount, 0, 'unreadAdminCount must be 0');
  assert(updatedConv.unreadCustomerCount >= 1, 'unreadCustomerCount must be >= 1');
  console.log('   ✓ Admin reply successful, conversation activated, unread counters updated');

  // 6. Customer polls messages
  console.log('6. Customer polling messages');
  const pollRes = await request({
    hostname: 'localhost',
    port: PORT,
    path: '/api/v1/chat/messages',
    method: 'GET',
    headers: { 'x-chat-guest-token': guestToken }
  });
  assert.strictEqual(pollRes.status, 200);
  const messages = pollRes.data.data.messages;
  const adminMsg = messages.find(m => m.senderType === 'admin');
  assert(adminMsg, 'Admin message must be delivered to customer');
  assert.strictEqual(adminMsg.messageText, 'ধন্যবাদ বস্ত্রবিলাসে যোগাযোগ করার জন্য। আমাদের জামদানি সম্পূর্ণ খাঁটি সুতোয় তৈরি।');
  console.log('   ✓ Customer successfully received admin reply');

  // 7. Admin Presence Heartbeat
  console.log('7. Admin sending presence heartbeat');
  const presenceRes = await request({
    hostname: 'localhost',
    port: PORT,
    path: '/api/v1/admin/chat/presence',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: adminCookie,
      'x-csrf-token': loggedInCsrfToken
    }
  }, {});
  assert.strictEqual(presenceRes.status, 200);
  console.log('   ✓ Admin presence heartbeat succeeded');

  const configRes = await request({
    hostname: 'localhost',
    port: PORT,
    path: '/api/v1/chat/config',
    method: 'GET'
  });
  assert.strictEqual(configRes.data.data.isOnline, true, 'isOnline should be true when admin is active');
  console.log('   ✓ Public chat config accurately reports admin isOnline: true');

  // Cleanup
  await User.deleteOne({ email: testEmail });
  await disconnectDB();

  console.log('\n--- ALL ADMIN LIVE CHAT TESTS PASSED! ---');
}

runTests().catch(async (err) => {
  console.error('Test failed:', err);
  try { await disconnectDB(); } catch (e) {}
  process.exit(1);
});
