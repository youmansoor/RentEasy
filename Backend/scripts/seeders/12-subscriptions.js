'use strict';
const { Subscription, Plan } = require('../../models');
const { TENANT_FIXTURES } = require('./data');
const { pick, randInt, daysAgo, daysFromNow, progress } = require('./helpers');

const STATUS_BY_TENANT_STATUS = {
  Active: ['Active', 'Active', 'Active', 'Trial'],
  Pending: ['Trial'],
  Suspended: ['Suspended', 'Past Due'],
};

/**
 * Creates one subscription per tenant.
 */
async function seedSubscriptions(dryRun, { tenantMap }) {
  if (dryRun) {
    const existing = await Subscription.countDocuments({});
    return { planned: TENANT_FIXTURES.length, existing };
  }

  const plans = await Plan.find({ isActive: true }).lean();
  if (plans.length === 0) throw new Error('No plans found – run plan seeder first');

  const plansByCode = {};
  for (const p of plans) plansByCode[p.code] = p;

  const planPool = [
    plansByCode['starter'],
    plansByCode['growth'],
    plansByCode['growth'],
    plansByCode['enterprise'],
  ].filter(Boolean);

  if (planPool.length === 0) throw new Error('Required plans not found');

  let inserted = 0;
  let skipped = 0;

  for (const fixture of TENANT_FIXTURES) {
    const tenant = tenantMap[fixture.slug];
    if (!tenant) continue;

    const existing = await Subscription.findOne({ tenantId: tenant._id });
    if (existing) {
      skipped++;
      continue;
    }

    const plan = pick(planPool);
    const statusOptions = STATUS_BY_TENANT_STATUS[fixture.status] || ['Trial'];
    const status = pick(statusOptions);
    const billingCycle = Math.random() > 0.4 ? 'monthly' : 'annual';

    const startDate = daysAgo(randInt(30, 365));
    const periodDays = billingCycle === 'monthly' ? 30 : 365;
    const currentPeriodStart = daysAgo(randInt(0, periodDays));
    const currentPeriodEnd = daysFromNow(periodDays - randInt(0, periodDays));

    await Subscription.create({
      tenantId: tenant._id,
      planId: plan._id,
      status,
      billingCycle,
      startDate,
      currentPeriodStart,
      currentPeriodEnd,
      autoRenew: status === 'Active',
    });

    inserted++;
  }

  progress('Subscriptions', { inserted, skipped });
  return { inserted, skipped };
}

module.exports = { seedSubscriptions };
