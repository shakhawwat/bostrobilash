require('dotenv').config();
const readline = require('readline');
const mongoose = require('mongoose');
const { User } = require('../src/models');
const { connectDB, disconnectDB } = require('../src/config/database');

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

async function createAdmin() {
  console.log('\n=== বস্ত্রবিলাস (Bostrobilash) — অ্যাডমিন অ্যাকাউন্ট তৈরি ===\n');

  await connectDB();

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  try {
    const name = await askQuestion(rl, 'অ্যাডমিনের নাম (Name): ');
    if (!name) {
      console.error('ত্রুটি: নাম প্রদান করা আবশ্যক।');
      process.exit(1);
    }

    const email = await askQuestion(rl, 'অ্যাডমিন ইমেইল (Email): ');
    if (!email || !email.includes('@')) {
      console.error('ত্রুটি: সঠিক ইমেইল প্রদান করুন।');
      process.exit(1);
    }

    const sanitizedEmail = email.toLowerCase().trim();

    // Check if user already exists
    const existing = await User.findOne({ email: sanitizedEmail });
    if (existing) {
      console.error(`ত্রুটি: এই ইমেইল (${sanitizedEmail}) দিয়ে ইতিমধ্যে একটি অ্যাকাউন্ট বিদ্যমান। কোনো পরিবর্তন করা হয়নি।`);
      process.exit(1);
    }

    const password = await askQuestion(rl, 'পাসওয়ার্ড (Password, কমপক্ষে ১২ অক্ষর): ', true);
    if (!password || password.length < 12) {
      console.error('ত্রুটি: পাসওয়ার্ড কমপক্ষে ১২ অক্ষরের হতে হবে।');
      process.exit(1);
    }

    const confirmPassword = await askQuestion(rl, 'পাসওয়ার্ড পুনরায় লিখুন (Confirm Password): ', true);
    if (password !== confirmPassword) {
      console.error('ত্রুটি: পাসওয়ার্ড দুটি মেলেনি।');
      process.exit(1);
    }

    const phone = await askQuestion(rl, 'ফোন নম্বর (Phone, ঐচ্ছিক): ');

    // Hash password and store admin
    const passwordHash = await User.hashPassword(password);
    const newAdmin = await User.create({
      name,
      email: sanitizedEmail,
      phone: phone || null,
      passwordHash,
      role: 'admin',
      isActive: true
    });

    console.log(`\n✓ অভিনন্দন! অ্যাডমিন অ্যাকাউন্ট (${newAdmin.email}) সফলভাবে তৈরি হয়েছে।\n`);
  } catch (err) {
    console.error('অ্যাডমিন তৈরি ব্যর্থ হয়েছে:', err.message);
  } finally {
    rl.close();
    await disconnectDB();
    process.exit(0);
  }
}

if (require.main === module) {
  createAdmin();
}

module.exports = { createAdmin };
