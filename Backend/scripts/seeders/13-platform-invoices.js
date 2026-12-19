'use strict';
const { PlatformInvoice, Subscription } = require('../../models');
const { TENANT_FIXTURES } = require('./data');
const { randInt, daysAgo, daysFromNow, progress } = require('./helpers');

/**
 * Creates 2–4 billing history invoices per tenant subscription.
 */
async function seedPlatformInvoices(dryRun, { tenantMap }) {
  if (dryRun) {
    const existing = await PlatformInvoice.countDocuments({});
    return { planned: TENANT_FIXTURES.length * 3, existing };
  }

  let inserted = 0;
  let skipped = 0;
  let invoiceCounter = await PlatformInvoice.countDocuments({});

  for (const fixture of TENANT_FIXTURES) {
    const tenant = tenantMap[fixture.slug];
    if (!tenant) continue;

    const sub = await Subscription.findOne({ tenantId: tenant._id }).populate('planId').lean();
    if (!sub) continue;

    const plan = sub.planId;
    const monthlyPrice = plan?.monthlyPrice || 29;
    const invoiceCount = randInt(2, 4);

    for (let i = 0; i < invoiceCount; i++) {
      invoiceCounter++;
      const invoiceNumber = `INV-${String(invoiceCounter).padStart(6, '0')}`;

      const existing = await PlatformInvoice.findOne({ invoiceNumber });
      if (existing) {
        skipped++;
        continue;
      }

      const periodStart = daysAgo((i + 1) * 30 + 15);
      const periodEnd = daysAgo(i * 30 + 15);
      const dueDate = new Date(periodEnd);
      dueDate.setDate(dueDate.getDate() + 15);

      const isPaid = dueDate < new Date();
      const status = isPaid ? 'Paid' : (i === 0 ? 'Pending' : 'Paid');

      await PlatformInvoice.create({
        invoiceNumber,
        tenantId: tenant._id,
        subscriptionId: sub._id,
        planId: plan._id,
        amount: monthlyPrice,
        currency: 'USD',
        billingPeriodStart: periodStart,
        billingPeriodEnd: periodEnd,
        status,
        dueDate,
        paidAt: status === 'Paid' ? new Date(dueDate.getTime() - randInt(1, 5) * 86400000) : undefined,
      });

      inserted++;
    }
  }

  progress('Platform Invoices', { inserted, skipped });
  return { inserted, skipped };
}

module.exports = { seedPlatformInvoices };
