const https = require('https');
const { MetaTrackingSettings, TrackingEventLog } = require('../models');
const { decryptSecret, hashUserData } = require('../utils/cryptoUtil');

const GRAPH_API_VERSION = 'v22.0';

/**
 * Sends a server-side Conversions API event to Meta
 */
async function sendCapiEvent({
  eventName,
  eventId,
  eventTime = Math.floor(Date.now() / 1000),
  eventSourceUrl,
  userData = {},
  customData = {},
  orderNumber = null
}) {
  try {
    const settings = await MetaTrackingSettings.findOne({ isSingleton: true });
    if (!settings || !settings.capiEnabled || !settings.datasetId || !settings.encryptedAccessToken) {
      return { skipped: true, reason: 'CAPI not enabled or configured' };
    }

    const accessToken = decryptSecret(settings.encryptedAccessToken);
    if (!accessToken) {
      return { skipped: true, reason: 'Failed to decrypt access token' };
    }

    // Format user data with sha-256 where required
    const payloadUserData = {};
    if (userData.email) payloadUserData.em = [hashUserData(userData.email)];
    if (userData.phone) payloadUserData.ph = [hashUserData(userData.phone)];
    if (userData.clientIpAddress) payloadUserData.client_ip_address = userData.clientIpAddress;
    if (userData.clientUserAgent) payloadUserData.client_user_agent = userData.clientUserAgent;
    if (userData.fbp) payloadUserData.fbp = userData.fbp;
    if (userData.fbc) payloadUserData.fbc = userData.fbc;

    const eventPayload = {
      event_name: eventName,
      event_time: eventTime,
      event_id: eventId,
      action_source: 'website',
      event_source_url: eventSourceUrl || `https://${settings.domain || 'bostrobilash.online'}`,
      user_data: payloadUserData,
      custom_data: {
        currency: customData.currency || 'BDT',
        value: customData.value !== undefined ? Number(customData.value) : undefined,
        content_ids: customData.contentIds || [],
        content_type: customData.contentType || 'product',
        contents: customData.contents || [],
        num_items: customData.numItems !== undefined ? customData.numItems : undefined,
        order_id: orderNumber || customData.orderId
      }
    };

    const requestBody = {
      data: [eventPayload]
    };
    if (settings.testEventCode) {
      requestBody.test_event_code = settings.testEventCode;
    }

    const postData = JSON.stringify(requestBody);
    const pixelDatasetId = settings.datasetId || settings.pixelId;

    const options = {
      hostname: 'graph.facebook.com',
      port: 443,
      path: `/${GRAPH_API_VERSION}/${pixelDatasetId}/events?access_token=${encodeURIComponent(accessToken)}`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      },
      timeout: 10000
    };

    return new Promise((resolve) => {
      const req = https.request(options, (res) => {
        let resData = '';
        res.on('data', (chunk) => { resData += chunk; });
        res.on('end', async () => {
          let parsed = {};
          try {
            parsed = JSON.parse(resData);
          } catch (e) {
            parsed = { raw: resData };
          }

          if (res.statusCode >= 200 && res.statusCode < 300) {
            // Log success
            await TrackingEventLog.create({
              eventName,
              eventId,
              source: 'server_capi',
              status: 'accepted',
              orderNumber,
              value: customData.value || 0,
              currency: customData.currency || 'BDT',
              eventSourceUrl: eventPayload.event_source_url
            }).catch(() => {});

            await MetaTrackingSettings.updateOne(
              { isSingleton: true },
              { $set: { lastSuccessfulEventAt: new Date() } }
            ).catch(() => {});

            resolve({ success: true, response: parsed });
          } else {
            const errorMsg = parsed.error?.message || `HTTP ${res.statusCode}: Event rejected`;
            await TrackingEventLog.create({
              eventName,
              eventId,
              source: 'server_capi',
              status: 'failed',
              orderNumber,
              value: customData.value || 0,
              currency: customData.currency || 'BDT',
              errorMessage: errorMsg,
              eventSourceUrl: eventPayload.event_source_url
            }).catch(() => {});

            await MetaTrackingSettings.updateOne(
              { isSingleton: true },
              {
                $set: {
                  lastFailedEventAt: new Date(),
                  lastErrorMessage: errorMsg
                }
              }
            ).catch(() => {});

            resolve({ success: false, error: errorMsg });
          }
        });
      });

      req.on('error', async (err) => {
        const errorMsg = err.message || 'Network request failed';
        await TrackingEventLog.create({
          eventName,
          eventId,
          source: 'server_capi',
          status: 'failed',
          orderNumber,
          value: customData.value || 0,
          currency: customData.currency || 'BDT',
          errorMessage: errorMsg
        }).catch(() => {});

        await MetaTrackingSettings.updateOne(
          { isSingleton: true },
          {
            $set: {
              lastFailedEventAt: new Date(),
              lastErrorMessage: errorMsg
            }
          }
        ).catch(() => {});

        resolve({ success: false, error: errorMsg });
      });

      req.write(postData);
      req.end();
    });
  } catch (err) {
    console.error('sendCapiEvent error:', err);
    return { success: false, error: err.message };
  }
}

/**
 * Tests connection to Meta Conversions API
 */
async function testCapiConnection({ datasetId, accessToken, testEventCode }) {
  const eventPayload = {
    event_name: 'PageView',
    event_time: Math.floor(Date.now() / 1000),
    event_id: `test_${Date.now()}`,
    action_source: 'website',
    event_source_url: 'https://bostrobilash.online/test-connection',
    user_data: {
      client_user_agent: 'Mozilla/5.0 (Bostrobilash Healthcheck Test)'
    }
  };

  const requestBody = {
    data: [eventPayload]
  };
  if (testEventCode) {
    requestBody.test_event_code = testEventCode;
  }

  const postData = JSON.stringify(requestBody);

  const options = {
    hostname: 'graph.facebook.com',
    port: 443,
    path: `/${GRAPH_API_VERSION}/${datasetId}/events?access_token=${encodeURIComponent(accessToken)}`,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(postData)
    },
    timeout: 10000
  };

  return new Promise((resolve) => {
    const req = https.request(options, (res) => {
      let resData = '';
      res.on('data', (chunk) => { resData += chunk; });
      res.on('end', () => {
        let parsed = {};
        try {
          parsed = JSON.parse(resData);
        } catch (e) {
          parsed = { raw: resData };
        }

        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve({ success: true, message: 'Meta accepted the test event successfully.', data: parsed });
        } else {
          const errMsg = parsed.error?.message || `Meta API Error (${res.statusCode})`;
          resolve({ success: false, message: errMsg, data: parsed });
        }
      });
    });

    req.on('error', (err) => {
      resolve({ success: false, message: `Connection failed: ${err.message}` });
    });

    req.write(postData);
    req.end();
  });
}

module.exports = {
  sendCapiEvent,
  testCapiConnection
};
