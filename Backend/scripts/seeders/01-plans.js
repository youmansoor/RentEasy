'use strict';
const { Plan } = require('../../models');
const { progress } = require('./helpers');

const PLANS = [
  {
    name: 'Free Trial',
    code: 'free-trial',
    description: 'Try RentEasy free for 14 days with limited vehicles and branches.',
    monthlyPrice: 0,
    annualPrice: 0,
    currency: 'USD',
    limits: { maxVehicles: 5, maxStaff: 2, maxBranches: 1, features: ['basic_reports'] },
    isActive: true,
    sortOrder: 0,
  },
  {
    name: 'Starter',
    code: 'starter',
    description: 'For small rental agencies getting started on RentEasy.',
    monthlyPrice: 29,
    annualPrice: 290,
    currency: 'USD',
    limits: { maxVehicles: 10, maxStaff: 3, maxBranches: 1, features: ['basic_reports'] },
    isActive: true,
    sortOrder: 1,
  },
  {
    name: 'Growth',
    code: 'growth',
    description: 'For growing multi-branch rental businesses.',
    monthlyPrice: 79,
    annualPrice: 790,
    currency: 'USD',
    limits: { maxVehicles: 50, maxStaff: 15, maxBranches: 5, features: ['basic_reports', 'advanced_reports', 'custom_domain'] },
    isActive: true,
    sortOrder: 2,
  },
  {
    name: 'Enterprise',
    code: 'enterprise',
    description: 'For large fleet operators managing hundreds of vehicles.',
    monthlyPrice: 199,
    annualPrice: 1990,
    currency: 'USD',
    limits: { maxVehicles: 500, maxStaff: 100, maxBranches: 50, features: ['basic_reports', 'advanced_reports', 'custom_domain', 'priority_support', 'api_access'] },
    isActive: true,
    sortOrder: 3,
  },
];

async function seedPlans(dryRun) {
  if (dryRun) {
    const existing = await Plan.countDocuments({ code: { $in: PLANS.map((p) => p.code) } });
    return { planned: PLANS.length, existing };
  }

  let inserted = 0;
  let skipped = 0;
  for (const plan of PLANS) {
    const result = await Plan.findOneAndUpdate(
      { code: plan.code },
      { $setOnInsert: plan },
      { upsert: true, new: false }
    );
    if (result === null) inserted++;
    else skipped++;
  }
  progress('Plans', { inserted, skipped });
  return { inserted, skipped };
}

module.exports = { seedPlans };
