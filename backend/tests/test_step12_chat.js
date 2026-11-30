const assert = require('assert');
const http = require('http');

const PORT = 3002;
const BASE_URL = `http://localhost:${PORT}/api/v1`;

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
  console.log('--- Starting Chatbot & Live Support API Tests ---');

  // 1. Public Chat Config
  console.log('1. Testing GET /api/v1/chat/config');
  const configRes = await request({
    hostname: 'localhost',
    port: PORT,
    path: '/api/v1/chat/config',
    method: 'GET',
  });
  assert.strictEqual(configRes.status, 200);
  assert.strictEqual(configRes.data.success, true);
  assert.ok(Array.isArray(configRes.data.data.faqs), 'FAQs should be an array');
  assert.ok(configRes.data.data.faqs.length >= 8, 'Should have at least 8 approved default FAQs');
  console.log('   ✓ Public config and approved FAQs retrieved');

  // 2. Guest Session Initialization
  console.log('2. Testing POST /api/v1/chat/session');
  const sessionRes = await request(
    {
      hostname: 'localhost',
      port: PORT,
      path: '/api/v1/chat/session',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    },
    { language: 'bn' }
  );
  assert.strictEqual(sessionRes.status, 200);
  assert.strictEqual(sessionRes.data.success, true);
  const guestToken = sessionRes.data.data.guestToken;
  assert.ok(guestToken, 'Must receive a guest token');
  console.log('   ✓ Guest session initiated with guestToken');

  // 3. Post Message - FAQ Match (Delivery charge)
  console.log('3. Testing POST /api/v1/chat/messages with FAQ query (Banglish: "delivery koto")');
  const msgRes1 = await request(
    {
      hostname: 'localhost',
      port: PORT,
      path: '/api/v1/chat/messages',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-chat-guest-token': guestToken,
      },
    },
    { text: 'delivery koto?', language: 'bn' }
  );
  console.log('   msgRes1 status:', msgRes1.status, 'data:', msgRes1.data);
  assert.ok(msgRes1.status === 200 || msgRes1.status === 201, 'Status should be 200 or 201');
  assert.strictEqual(msgRes1.data.success, true);
  const replies = msgRes1.data.data.newMessages;
  assert.strictEqual(replies.length, 2, 'Should contain customer message and bot FAQ response');
  assert.strictEqual(replies[1].senderType, 'bot');
  assert.ok(replies[1].messageText.includes('৮০ টাকা') || replies[1].messageText.includes('ঢাকা'), 'Should answer delivery charge');
  console.log('   ✓ Bot accurately matched Banglish query to Delivery Charge FAQ');

  // 4. Post Message - Fallback on unknown query
  console.log('4. Testing POST /api/v1/chat/messages with unknown query (Fallback & Handover button)');
  const msgRes2 = await request(
    {
      hostname: 'localhost',
      port: PORT,
      path: '/api/v1/chat/messages',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-chat-guest-token': guestToken,
      },
    },
    { text: 'asdf random question 12345', language: 'bn' }
  );
  assert.ok(msgRes2.status === 200 || msgRes2.status === 201, 'Status should be 200 or 201');
  const replies2 = msgRes2.data.data.newMessages;
  assert.strictEqual(replies2[1].senderType, 'bot');
  assert.ok(replies2[1].quickReplies && replies2[1].quickReplies.length > 0, 'Should include handover button');
  console.log('   ✓ Fallback message returned with agent handover button');

  // 5. Handover request
  console.log('5. Testing POST /api/v1/chat/handover (Connecting to human agent)');
  const handoverRes = await request(
    {
      hostname: 'localhost',
      port: PORT,
      path: '/api/v1/chat/handover',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-chat-guest-token': guestToken,
      },
    },
    { language: 'bn' }
  );
  assert.strictEqual(handoverRes.status, 200);
  assert.strictEqual(handoverRes.data.data.conversation.mode, 'human');
  assert.strictEqual(handoverRes.data.data.conversation.status, 'waiting');
  console.log('   ✓ Mode switched to human, status set to waiting');

  // 6. Polling messages with cursor
  console.log('6. Testing GET /api/v1/chat/messages');
  const pollRes = await request({
    hostname: 'localhost',
    port: PORT,
    path: '/api/v1/chat/messages',
    method: 'GET',
    headers: {
      'x-chat-guest-token': guestToken,
    },
  });
  assert.strictEqual(pollRes.status, 200);
  assert.ok(pollRes.data.data.messages.length >= 4, 'Should have accumulated messages');
  console.log('   ✓ Polling returned messages successfully');

  // 7. Security: IDOR prevention (Different guest cannot access other conversation)
  console.log('7. Testing IDOR Isolation between guests');
  const diffGuestToken = 'abcdef0123456789abcdef0123456789';
  const idorRes = await request({
    hostname: 'localhost',
    port: PORT,
    path: '/api/v1/chat/messages',
    method: 'GET',
    headers: {
      'x-chat-guest-token': diffGuestToken,
    },
  });
  assert.strictEqual(idorRes.status, 404, 'Non-existent session should return 404');
  console.log('   ✓ IDOR isolation verified: guests can only access their own hashed session');

  console.log('\n--- ALL STEP 12 CHATBOT & LIVE SUPPORT TESTS PASSED! ---');
}

runTests().catch((err) => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
