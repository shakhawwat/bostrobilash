/**
 * Bostrobilash (বস্ত্রবিলাস) — Admin Account Recovery & Password Reset
 * 
 * Secure interactive CLI script to recover admin emails and reset admin passwords.
 * Supports explicit targeting of Local MongoDB or Production MongoDB Atlas.
 * 
 * Usage:
 *   node scripts/reset-admin-password.js
 *   node scripts/reset-admin-password.js --env=local
 *   node scripts/reset-admin-password.js --env=production
 *   node scripts/reset-admin-password.js --list
 *   node scripts/reset-admin-password.js --list --env=production
 */

const path = require('path');
const readline = require('readline');
const dotenv = require('dotenv');
const mongoose = require('mongoose');

// CLI Arguments
const args = process.argv.slice(2);
const isListOnly = args.some(arg => arg === '--list' || arg === '-l');
const isProdArg = args.some(arg => arg === '--env=production' || arg === '--prod' || arg === '-p');
const isLocalArg = args.some(arg => arg === '--env=local' || arg === '--local');

function askQuestion(rl, query, isPassword = false) {
  return new Promise((resolve) => {
    if (!isPassword) {
      rl.question(query, (ans) => resolve(ans.trim()));
    } else {
      process.stdout.write(query);
      const stdin = process.stdin;
      const prevRaw = stdin.isRaw;
      if (stdin.setRawMode) stdin.setRawMode(true);
      stdin.resume();
      let password = '';

      const onData = (ch) => {
        const c = ch.toString('utf8');
        if (c === '\n' || c === '\r' || c === '\u0004') {
          stdin.removeListener('data', onData);
          if (stdin.setRawMode) stdin.setRawMode(prevRaw);
          process.stdout.write('\n');
          resolve(password);
        } else if (c === '\u0008' || c === '\u007f') { // Backspace
          if (password.length > 0) {
            password = password.slice(0, -1);
            process.stdout.write('\b \b');
          }
        } else if (c === '\u0003') { // Ctrl+C
          if (stdin.setRawMode) stdin.setRawMode(prevRaw);
          process.stdout.write('\n[Cancelled]\n');
          process.exit(1);
        } else {
          password += c;
          process.stdout.write('*');
        }
      };

      stdin.on('data', onData);
    }
  });
}

function loadEnvironment(envType) {
  const envFileName = envType === 'production' ? '.env.production' : '.env';
  const envFilePath = path.resolve(__dirname, '..', envFileName);

  // Clear relevant env variables before loading
  delete process.env.MONGODB_URI;
  delete process.env.MONGODB_DB_NAME;

  const result = dotenv.config({ path: envFilePath });
  if (result.error) {
    throw new Error(`Failed to load ${envFileName}: ${result.error.message}`);
  }

  const uri = process.env.MONGODB_URI;
  const dbName = process.env.MONGODB_DB_NAME || 'bostrobilash';

  if (!uri) {
    throw new Error(`Missing MONGODB_URI in ${envFileName}`);
  }

  return { envType, envFileName, uri, dbName };
}

async function listAdminsForConnection(User) {
  return await User.find({ role: 'admin' })
    .select('name email phone role isActive lastLoginAt tokenVersion')
    .sort({ createdAt: 1 })
    .lean();
}

function displayAdmins(admins, envLabel) {
  console.log(`\n--------------------------------------------------------------`);
  console.log(`Database: ${envLabel}`);
  console.log(`Found ${admins.length} administrator account(s):`);
  console.log(`--------------------------------------------------------------`);
  if (admins.length === 0) {
    console.log(' (No admin accounts found)');
    return;
  }
  admins.forEach((admin, idx) => {
    console.log(` [${idx + 1}]`);
    console.log(`     Name   : ${admin.name || 'N/A'}`);
    console.log(`     Email  : ${admin.email}`);
    console.log(`     Phone  : ${admin.phone || 'N/A'}`);
    console.log(`     Role   : ${admin.role}`);
    console.log(`     Status : ${admin.isActive ? 'Active' : 'Inactive'}`);
    console.log(`     Last Login: ${admin.lastLoginAt ? new Date(admin.lastLoginAt).toLocaleString('en-US', { timeZone: 'Asia/Dhaka' }) + ' (BDT)' : 'Never'}`);
  });
  console.log(`--------------------------------------------------------------\n`);
}

async function main() {
  console.log('\n==============================================================');
  console.log(' वस्त्रবিলাস (Bostrobilash) — Admin Password Reset & Recovery');
  console.log('==============================================================');

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  try {
    let targetEnv = null;

    if (isProdArg) {
      targetEnv = 'production';
    } else if (isLocalArg) {
      targetEnv = 'local';
    } else if (isListOnly) {
      // List mode without specified env -> show both
      console.log('\nScanning configured databases for administrator accounts...\n');
      
      // Local
      try {
        const localEnv = loadEnvironment('local');
        const connLocal = await mongoose.createConnection(localEnv.uri, {
          dbName: localEnv.dbName,
          serverSelectionTimeoutMS: 5000
        }).asPromise();
        const { User: LocalUser } = require('../src/models');
        // bind to connection
        const UserModel = connLocal.model('User', LocalUser.schema);
        const localAdmins = await listAdminsForConnection(UserModel);
        displayAdmins(localAdmins, `Local MongoDB (${localEnv.envFileName})`);
        await connLocal.close();
      } catch (err) {
        console.error(`Local database check skipped/failed: ${err.message}`);
      }

      // Production
      try {
        const prodEnv = loadEnvironment('production');
        const connProd = await mongoose.createConnection(prodEnv.uri, {
          dbName: prodEnv.dbName,
          serverSelectionTimeoutMS: 5000
        }).asPromise();
        const { User: ProdUser } = require('../src/models');
        const UserModel = connProd.model('User', ProdUser.schema);
        const prodAdmins = await listAdminsForConnection(UserModel);
        displayAdmins(prodAdmins, `Production MongoDB Atlas (${prodEnv.envFileName})`);
        await connProd.close();
      } catch (err) {
        console.error(`Production database check skipped/failed: ${err.message}`);
      }

      rl.close();
      process.exit(0);
    } else {
      console.log('Select the database to manage:');
      console.log('  1) Local MongoDB (.env)');
      console.log('  2) Production MongoDB Atlas (.env.production)');
      const choice = await askQuestion(rl, '\nEnter selection (1 or 2): ');
      if (choice === '1') {
        targetEnv = 'local';
      } else if (choice === '2') {
        targetEnv = 'production';
      } else {
        console.error('Invalid selection. Aborted.');
        rl.close();
        process.exit(1);
      }
    }

    const { envFileName, uri, dbName } = loadEnvironment(targetEnv);
    console.log(`\nConnecting to ${targetEnv.toUpperCase()} database (${envFileName})...`);

    const connection = await mongoose.createConnection(uri, {
      dbName,
      serverSelectionTimeoutMS: 8000
    }).asPromise();

    const { User } = require('../src/models');
    const UserModel = connection.model('User', User.schema);

    const admins = await listAdminsForConnection(UserModel);
    displayAdmins(admins, `${targetEnv.toUpperCase()} (${envFileName})`);

    if (isListOnly) {
      await connection.close();
      rl.close();
      process.exit(0);
    }

    if (admins.length === 0) {
      console.log('No admin accounts exist in this database. Run create-admin.js instead.');
      await connection.close();
      rl.close();
      process.exit(0);
    }

    // Select target admin
    let selectedAdmin = null;
    if (admins.length === 1) {
      const confirmSingle = await askQuestion(rl, `Reset password for "${admins[0].email}"? (Y/n): `);
      if (confirmSingle.toLowerCase() === 'n') {
        console.log('Operation aborted by user.');
        await connection.close();
        rl.close();
        process.exit(0);
      }
      selectedAdmin = admins[0];
    } else {
      const selectionInput = await askQuestion(
        rl,
        `Enter the account number [1-${admins.length}] or email to reset: `
      );
      const parsedNum = parseInt(selectionInput, 10);
      if (!isNaN(parsedNum) && parsedNum >= 1 && parsedNum <= admins.length) {
        selectedAdmin = admins[parsedNum - 1];
      } else {
        const found = admins.find(a => a.email.toLowerCase() === selectionInput.toLowerCase().trim());
        if (found) {
          selectedAdmin = found;
        } else {
          console.error('Error: Account not found from the given input.');
          await connection.close();
          rl.close();
          process.exit(1);
        }
      }
    }

    console.log(`\nSelected Account: ${selectedAdmin.name || 'Admin'} <${selectedAdmin.email}>`);
    console.log('Requirements: Password must be at least 12 characters.');

    const newPassword = await askQuestion(rl, 'Enter new password: ', true);
    if (!newPassword || newPassword.length < 12) {
      console.error('\nError: Password must be at least 12 characters long. Reset aborted.');
      await connection.close();
      rl.close();
      process.exit(1);
    }

    const confirmPassword = await askQuestion(rl, 'Confirm new password: ', true);
    if (newPassword !== confirmPassword) {
      console.error('\nError: Passwords do not match. Reset aborted.');
      await connection.close();
      rl.close();
      process.exit(1);
    }

    const finalConfirm = await askQuestion(
      rl,
      `\nAre you sure you want to update the password for ${selectedAdmin.email} on ${targetEnv.toUpperCase()}? (y/N): `
    );
    if (finalConfirm.toLowerCase() !== 'y' && finalConfirm.toLowerCase() !== 'yes') {
      console.log('\nOperation cancelled. No changes were made.');
      await connection.close();
      rl.close();
      process.exit(0);
    }

    console.log('\nHashing password and applying update...');
    // Hash password using the User schema method
    const passwordHash = await User.hashPassword(newPassword);

    // Update only the password, increment tokenVersion to revoke active sessions, and preserve roles/permissions
    const currentTokenVersion = typeof selectedAdmin.tokenVersion === 'number' ? selectedAdmin.tokenVersion : 0;
    const updateResult = await UserModel.findByIdAndUpdate(
      selectedAdmin._id,
      {
        $set: {
          passwordHash,
          mustChangePassword: false,
          tokenVersion: currentTokenVersion + 1,
          isActive: true
        }
      },
      { new: true, runValidators: true }
    ).select('+passwordHash');

    if (!updateResult) {
      throw new Error('User record could not be found during update.');
    }

    // Verify credentials immediately using User.comparePassword
    const isVerificationSuccessful = await updateResult.comparePassword(newPassword);
    if (!isVerificationSuccessful) {
      throw new Error('CRITICAL: Password verification failed after update!');
    }

    console.log('\n==============================================================');
    console.log('✓ SUCCESS: Password has been successfully reset and verified!');
    console.log('==============================================================');
    console.log(` Account Email : ${updateResult.email}`);
    console.log(` Account Name  : ${updateResult.name || 'N/A'}`);
    console.log(` Role          : ${updateResult.role} (Preserved)`);
    console.log(` Account Status: ${updateResult.isActive ? 'Active' : 'Inactive'}`);
    console.log(` Session Token : Version ${updateResult.tokenVersion} (Previous sessions invalidated)`);
    console.log('==============================================================\n');

    await connection.close();
    rl.close();
    process.exit(0);
  } catch (err) {
    console.error(`\nFailure: ${err.message}`);
    rl.close();
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}

module.exports = { main };
