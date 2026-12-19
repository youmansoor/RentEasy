'use strict';
const { TenantMembership } = require('../../models');
const { TENANT_FIXTURES } = require('./data');
const { pick, pickN, randInt, insertBatch, progress, shuffle } = require('./helpers');

const STAFF_ROLES = ['admin', 'staff'];
const TARGET_CUSTOMER_MEMBERSHIPS = 1500;

/**
 * Assigns:
 * - 2–4 staff per tenant
 * - ~1500 customer memberships (some customers belong to multiple tenants)
 */
async function seedMemberships(dryRun, { tenantMap, staffUsers, customerUsers }) {
  if (dryRun) {
    const existing = await TenantMembership.countDocuments({
      role: { $in: ['admin', 'staff', 'customer'] },
    });
    const activeTenants = TENANT_FIXTURES.filter((t) => t.status === 'Active').length;
    return {
      planned: {
        staffMemberships: activeTenants * 3,
        customerMemberships: TARGET_CUSTOMER_MEMBERSHIPS,
      },
      existing,
    };
  }

  const docs = [];

  // ── Staff memberships ────────────────────────────────────────────────────
  const tenantKeys = TENANT_FIXTURES.map((t) => t.slug);
  const shuffledStaff = shuffle(staffUsers);
  let staffIdx = 0;

  for (const slug of tenantKeys) {
    const tenant = tenantMap[slug];
    if (!tenant) continue;
    const count = randInt(2, 4);
    for (let i = 0; i < count && staffIdx < shuffledStaff.length; i++) {
      const staffUser = shuffledStaff[staffIdx++];
      docs.push({
        tenantId: tenant._id,
        userId: staffUser._id,
        role: pick(STAFF_ROLES),
        status: 'Active',
        joinedAt: new Date(),
      });
    }
  }

  // ── Customer memberships ─────────────────────────────────────────────────
  // Each tenant gets approximately TARGET/tenants customers.
  // 20% of customers get a 2nd membership in a different tenant.
  const activeTenantSlugs = TENANT_FIXTURES.filter((t) => t.status === 'Active').map((t) => t.slug);
  const shuffledCustomers = shuffle(customerUsers);
  const membershipSet = new Set(); // "tenantId:userId" dedup

  let assigned = 0;
  for (let i = 0; i < shuffledCustomers.length && assigned < TARGET_CUSTOMER_MEMBERSHIPS; i++) {
    const customer = shuffledCustomers[i];
    const slugs = pickN(activeTenantSlugs, Math.random() < 0.2 ? 2 : 1);
    for (const slug of slugs) {
      const tenant = tenantMap[slug];
      if (!tenant) continue;
      const key = `${tenant._id}:${customer._id}`;
      if (membershipSet.has(key)) continue;
      membershipSet.add(key);
      docs.push({
        tenantId: tenant._id,
        userId: customer._id,
        role: 'customer',
        status: 'Active',
        joinedAt: new Date(),
      });
      assigned++;
      if (assigned >= TARGET_CUSTOMER_MEMBERSHIPS) break;
    }
  }

  const result = await insertBatch(TenantMembership, docs, 500);
  progress('Memberships', result);
  return result;
}

module.exports = { seedMemberships };
