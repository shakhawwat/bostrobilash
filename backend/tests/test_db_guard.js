/**
 * Test Database Safety Guard
 * Prevents accidental destructive modifications, drops, or test writes
 * against the genuine production/live application database.
 */

const mongoose = require('mongoose');

function enforceTestDatabaseIsolation() {
  const uri = process.env.MONGODB_URI || '';
  const dbName = process.env.MONGODB_DB_NAME || 'bostrobilash';

  const isLiveAtlas = uri.includes('mongodb.net') && (dbName === 'bostrobilash' || uri.includes('/bostrobilash'));
  const isProductionDB = isLiveAtlas || dbName === 'bostrobilash';

  if (isProductionDB && process.env.ALLOW_PROD_TEST_WRITES !== 'true') {
    return {
      isIsolated: false,
      warning: 'CAUTION: Active database is genuine application database (bostrobilash). Destructive writes are BLOCKED by safety guard.',
      blockDestructiveWrites: () => {
        throw new Error('SAFETY VIOLATION: Destructive test operation blocked on genuine database. Use an isolated test database (e.g. bostrobilash_test) for write-heavy test runs.');
      }
    };
  }

  return {
    isIsolated: true,
    warning: null,
    blockDestructiveWrites: () => {}
  };
}

module.exports = {
  enforceTestDatabaseIsolation
};
