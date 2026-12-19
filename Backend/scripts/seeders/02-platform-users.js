'use strict';
const bcrypt = require('bcryptjs');
const { PlatformUser } = require('../../models');
const { progress } = require('./helpers');

async function seedPlatformUsers(dryRun, { demoPassword }) {
  const email = 'admin@renteasy.local';

  if (dryRun) {
    const existing = await PlatformUser.countDocuments({ email });
    return { planned: 1, existing };
  }

  const existing = await PlatformUser.findOne({ email });
  if (existing) {
    progress('Platform Users', { inserted: 0, skipped: 1 });
    return { inserted: 0, skipped: 1 };
  }

  const passwordHash = await bcrypt.hash(demoPassword, 12);
  await PlatformUser.create({
    fullName: 'RentEasy Super Admin',
    email,
    passwordHash,
    role: 'super_admin',
    isActive: true,
  });

  progress('Platform Users', { inserted: 1 });
  return { inserted: 1 };
}

module.exports = { seedPlatformUsers };
