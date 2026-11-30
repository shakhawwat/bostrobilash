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

async function runAutoUpdateTests() {
  console.log('--- Starting Chat Auto-Update, Polling & Caching Tests ---');

  await connectDB();

  const testEmail = 'admin_step14@bostrobilash.com';
  const testPassword = 'AdminPassword2026!';

  await User.deleteOne({ email: testEmail });
  const passwordHash = await User.hashPassword(testPassword);
  await User.create({
    name: 'অটো আপডেট টেস্ট অ্যাডমিন',
    email: testEmail,
    passwordHash,
    role: 'admin',
    isActive: true
  });

  let adminCookie = '';

  // 1. Initial CSRF & Login
  const initialCsrfRes = await request({
    hostname: 'localhost',
    port: PORT,
    path: '/api/v1/admin/auth/csrf',
    method: 'GET'
  });
  if (initialCsrfRes.headers['set-cookie']) {
    adminCookie = initialCsrfRes.headers['set-cookie'].map(c => c.split(';')[0]).join('; ');
  }
  const csrfToken = initialCsrfRes.data?.csrfToken;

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

  assert.strictEqual(loginRes.status, 200);
  if (loginRes.headers['set-cookie']) {
    adminCookie = loginRes.headers['set-cookie'].map(c => c.split(';')[0]).join('; ');
  }
  const loggedInCsrfToken = loginRes.data.csrfToken;
  console.log('1. ✓ Admin authenticated, session & CSRF captured');

  // 2. Public Chat Config Verification (WhatsApp & Cache Control)
  const configRes = await request({
    hostname: 'localhost',
    port: PORT,
    path: '/api/v1/chat/config',
    method: 'GET'
  });
  assert.strictEqual(configRes.status, 200);
  assert.strictEqual(configRes.data.data.whatsappNumber, '+8801791819719');
  assert.strictEqual(configRes.data.data.whatsappUrl, 'https://wa.me/8801791819719');
  assert.ok(configRes.headers['cache-control'].includes('no-store'), 'Must disable cache with no-store');
  assert.ok(configRes.headers['cache-control'].includes('no-cache'), 'Must disable cache with no-cache');
  console.log('2. ✓ Public config verified: WhatsApp +8801791819719 and Cache-Control: no-store');

  // 3. Customer Session Creation
  const sessionRes = await request({
    hostname: 'localhost',
    port: PORT,
    path: '/api/v1/chat/session',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, { language: 'bn' });
  assert.strictEqual(sessionRes.data.success, true);
  const guestToken = sessionRes.data.data.guestToken;
  console.log('3. ✓ Customer session established, token generated');

  // 4. Customer sends initial message
  const custMsg1 = await request({
    hostname: 'localhost',
    port: PORT,
    path: '/api/v1/chat/messages',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-chat-guest-token': guestToken
    }
  }, { text: 'আমার একটি অর্ডারের ডেলিভারি স্ট্যাটাস জানতে চাই।' });
  assert(custMsg1.status === 200 || custMsg1.status === 201);
  const conversationId = custMsg1.data.data.conversation.id;
  const initialCustomerMsg = custMsg1.data.data.newMessages[0];
  const lastCustomerTimestamp = initialCustomerMsg.createdAt;
  console.log('4. ✓ Customer sent message, conversation ID:', conversationId);

  // 5. Customer initiates handover to live admin
  await request({
    hostname: 'localhost',
    port: PORT,
    path: '/api/v1/chat/handover',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-chat-guest-token': guestToken
    }
  }, {});
  console.log('5. ✓ Customer requested handover');

  // 6. Admin Polls Conversations List (Automatic Inbox Refresh)
  const adminInboxRes = await request({
    hostname: 'localhost',
    port: PORT,
    path: '/api/v1/admin/chat/conversations',
    method: 'GET',
    headers: { Cookie: adminCookie }
  });
  assert.strictEqual(adminInboxRes.status, 200);
  assert.ok(adminInboxRes.headers['cache-control'].includes('no-store'), 'Admin inbox must not be cached');
  const foundConv = adminInboxRes.data.data.conversations.find(c => String(c._id) === String(conversationId) || String(c.id) === String(conversationId));
  assert.ok(foundConv, 'Conversation must appear in admin inbox');
  assert.strictEqual(foundConv.status, 'waiting');
  assert.ok(foundConv.unreadAdminCount > 0, 'Admin unread count must be incremented');
  console.log('6. ✓ Admin received conversation in waiting list with preview and unread count');

  // 7. Admin sends reply
  const adminReplyRes = await request({
    hostname: 'localhost',
    port: PORT,
    path: `/api/v1/admin/chat/conversations/${conversationId}/reply`,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Cookie: adminCookie,
      'x-csrf-token': loggedInCsrfToken
    }
  }, { text: 'অবশ্যই, অনুগ্রহ করে আপনার অর্ডার নম্বরটি প্রদান করুন।' });
  assert.strictEqual(adminReplyRes.status, 201);
  const adminMsgTime = adminReplyRes.data.data.message.createdAt;
  console.log('7. ✓ Admin sent reply');

  // 8. Customer Adaptive Background Poll with 'since' parameter
  // Testing incremental cursor polling (only fetching messages newer than customer's message)
  const custPollRes = await request({
    hostname: 'localhost',
    port: PORT,
    path: `/api/v1/chat/messages?since=${encodeURIComponent(lastCustomerTimestamp)}&_t=${Date.now()}`,
    method: 'GET',
    headers: {
      'x-chat-guest-token': guestToken,
      'Cache-Control': 'no-cache'
    }
  });
  assert.strictEqual(custPollRes.status, 200);
  assert.ok(custPollRes.headers['cache-control'].includes('no-store'), 'Customer poll must be no-store');
  const freshMessages = custPollRes.data.data.messages;
  assert.ok(freshMessages.length >= 1, 'Should receive incremental messages newer than cursor');
  const receivedAdminMsg = freshMessages.find(m => m.senderType === 'admin');
  assert.ok(receivedAdminMsg, 'Customer must automatically receive admin reply via background polling');
  assert.strictEqual(receivedAdminMsg.messageText, 'অবশ্যই, অনুগ্রহ করে আপনার অর্ডার নম্বরটি প্রদান করুন।');
  console.log('8. ✓ Customer background poll received admin reply without page reload');

  // 9. Customer sends reply (Order number)
  const custMsg2 = await request({
    hostname: 'localhost',
    port: PORT,
    path: '/api/v1/chat/messages',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-chat-guest-token': guestToken
    }
  }, { text: 'আমার অর্ডার নম্বর BB-261126-0013' });
  assert(custMsg2.status === 200 || custMsg2.status === 201);
  console.log('9. ✓ Customer sent order number follow-up message');

  // 10. Admin Polls Messages for Selected Conversation
  const adminMsgPollRes = await request({
    hostname: 'localhost',
    port: PORT,
    path: `/api/v1/admin/chat/conversations/${conversationId}/messages?_t=${Date.now()}`,
    method: 'GET',
    headers: { Cookie: adminCookie }
  });
  assert.strictEqual(adminMsgPollRes.status, 200);
  const adminReceivedMessages = adminMsgPollRes.data.data.messages;
  const latestCustomerMsg = adminReceivedMessages[adminReceivedMessages.length - 1];
  assert.strictEqual(latestCustomerMsg.messageText, 'আমার অর্ডার নম্বর BB-261126-0013');
  console.log('10. ✓ Admin polling received latest customer follow-up message automatically');

  // Cleanup
  await User.deleteOne({ email: testEmail });
  await disconnectDB();

  console.log('\n--- ALL STEP 14 AUTO-UPDATE & REAL-TIME TESTS PASSED! ---');
}

runAutoUpdateTests().catch(async (err) => {
  console.error('Test failed:', err);
  try { await disconnectDB(); } catch (e) {}
  process.exit(1);
});
