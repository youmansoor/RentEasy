const bcrypt = require('bcryptjs');
const { validateEnv } = require('../config/env');
const { connectDatabase, disconnectDatabase } = require('../config/database');
const { PlatformUser, Plan } = require('../models');

const seed = async () => {
  validateEnv();
  await connectDatabase();

  const adminEmail = process.env.SEED_PLATFORM_ADMIN_EMAIL || 'admin@renteasy.local';
  const adminPassword = process.env.SEED_PLATFORM_ADMIN_PASSWORD || 'SuperAdmin@12345';

  let superAdmin = await PlatformUser.findOne({ email: adminEmail });
  if (!superAdmin) {
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    superAdmin = await PlatformUser.create({
      fullName: 'RentEasy Super Admin',
      email: adminEmail,
      passwordHash,
      role: 'super_admin',
    });
    console.log(`Created Platform Super Admin: ${superAdmin.email}`);
  } else {
    console.log(`Platform Super Admin already exists: ${superAdmin.email}`);
  }

  const defaultPlans = [
    {
      name: 'Starter',
      code: 'starter',
      description: 'For small rental agencies getting started.',
      monthlyPrice: 29,
      annualPrice: 290,
      limits: {
        maxVehicles: 10,
        maxStaff: 3,
        maxBranches: 1,
        features: ['basic_reports'],
      },
      sortOrder: 1,
    },
    {
      name: 'Growth',
      code: 'growth',
      description: 'For growing multi-branch rental businesses.',
      monthlyPrice: 79,
      annualPrice: 790,
      limits: {
        maxVehicles: 50,
        maxStaff: 15,
        maxBranches: 5,
        features: ['basic_reports', 'advanced_reports', 'custom_domain'],
      },
      sortOrder: 2,
    },
    {
      name: 'Enterprise',
      code: 'enterprise',
      description: 'For large fleet operators.',
      monthlyPrice: 199,
      annualPrice: 1990,
      limits: {
        maxVehicles: 500,
        maxStaff: 100,
        maxBranches: 50,
        features: ['basic_reports', 'advanced_reports', 'custom_domain', 'priority_support'],
      },
      sortOrder: 3,
    },
  ];

  for (const planData of defaultPlans) {
    await Plan.findOneAndUpdate(
      { code: planData.code },
      { $setOnInsert: planData },
      { upsert: true, new: true }
    );
  }
  console.log('Default subscription plans ensured.');

  await disconnectDatabase();
};

seed().catch(async (err) => {
  console.error('Seed failed:', err);
  await disconnectDatabase();
  process.exit(1);
});
