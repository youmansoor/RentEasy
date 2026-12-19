#!/usr/bin/env node
'use strict';

/**
 * RentEasy – Large-Scale MongoDB Seed Script
 *
 * Usage:
 *   npm run seed:large:dry   – dry-run (no writes)
 *   npm run seed:large       – execute
 *
 * Config env vars (all optional, have defaults):
 *   SEED_DEMO_PASSWORD   – password for all demo accounts (default: Demo@12345)
 */

const { validateEnv, env } = require('../config/env');
const { connectDatabase, disconnectDatabase } = require('../config/database');
const mongoose = require('mongoose');

const { seedPlans } = require('./seeders/01-plans');
const { seedPlatformUsers } = require('./seeders/02-platform-users');
const { seedTenants } = require('./seeders/03-tenants');
const { seedUsers } = require('./seeders/04-users');
const { seedMemberships } = require('./seeders/05-memberships');
const { seedBranches } = require('./seeders/06-branches');
const { seedCategories } = require('./seeders/07-categories');
const { seedVehicles } = require('./seeders/08-vehicles');
const { seedBookings } = require('./seeders/09-bookings');
const { seedPayments } = require('./seeders/10-payments');
const { seedReviews } = require('./seeders/11-reviews');
const { seedSubscriptions } = require('./seeders/12-subscriptions');
const { seedPlatformInvoices } = require('./seeders/13-platform-invoices');
const { validateSeed } = require('./seeders/14-validate');

const DRY_RUN = process.argv.includes('--dry-run') || process.argv.includes('dry');
const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD || 'Demo@12345';

// ─── Safety guard ──────────────────────────────────────────────────────────

function guardProduction() {
  if (env.nodeEnv === 'production') {
    console.error('\n🛑  ABORTED: NODE_ENV is "production". Seeding is not allowed in production.\n');
    process.exit(1);
  }
}

// ─── Database info ─────────────────────────────────────────────────────────

function getDbInfo() {
  const uri = env.mongodbUri;
  // Extract cluster/db name without exposing credentials
  try {
    const withoutCreds = uri.replace(/\/\/[^@]+@/, '//***:***@');
    const dbName = uri.split('/').pop().split('?')[0];
    return { dbName, safeUri: withoutCreds };
  } catch {
    return { dbName: 'unknown', safeUri: '***' };
  }
}

// ─── Dry-run report ────────────────────────────────────────────────────────

async function runDryRun() {
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(' RentEasy Large-Scale Seed – DRY RUN REPORT');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  const { dbName, safeUri } = getDbInfo();
  console.log(`Database    : ${dbName}`);
  console.log(`Cluster URI : ${safeUri}`);
  console.log(`NODE_ENV    : ${env.nodeEnv}`);
  console.log(`Demo PW     : ${DEMO_PASSWORD} (will be bcrypt-hashed)`);
  console.log();

  const checks = [
    { name: 'Subscription Plans',  fn: () => seedPlans(true) },
    { name: 'Platform Admins',     fn: () => seedPlatformUsers(true, { demoPassword: DEMO_PASSWORD }) },
    { name: 'Tenants + Owners',    fn: () => seedTenants(true, { demoPassword: DEMO_PASSWORD }) },
    { name: 'Staff + Customers',   fn: () => seedUsers(true, { demoPassword: DEMO_PASSWORD }) },
    { name: 'Memberships',         fn: async () => {
      return { planned: { staffMem: 30, customerMem: 1500 }, existing: await (async () => {
        const { TenantMembership } = require('../models');
        return TenantMembership.countDocuments({ role: { $in: ['admin', 'staff', 'customer'] } });
      })().catch(() => 0) };
    }},
    { name: 'Branches',            fn: () => seedBranches(true, { tenantMap: {} }) },
    { name: 'Categories',          fn: () => seedCategories(true, { tenantMap: {} }) },
    { name: 'Vehicles',            fn: () => seedVehicles(true, { tenantMap: {}, categoryMap: {}, branchMap: {} }) },
    { name: 'Bookings',            fn: () => seedBookings(true, { tenantMap: {}, vehicleMap: {} }) },
    { name: 'Rental Payments',     fn: () => seedPayments(true, { tenantMap: {}, bookingMap: {} }) },
    { name: 'Reviews',             fn: () => seedReviews(true, { tenantMap: {}, bookingMap: {} }) },
    { name: 'Subscriptions',       fn: () => seedSubscriptions(true, { tenantMap: {} }) },
    { name: 'Platform Invoices',   fn: () => seedPlatformInvoices(true, { tenantMap: {} }) },
  ];

  // Target table
  const TARGETS = {
    'Subscription Plans': 4,
    'Platform Admins': 1,
    'Tenants + Owners': 10,
    'Staff + Customers': 1030,
    'Memberships': '1500+',
    'Branches': 30,
    'Categories': 50,
    'Vehicles': 300,
    'Bookings': 10000,
    'Rental Payments': 7000,
    'Reviews': 3000,
    'Subscriptions': 10,
    'Platform Invoices': 30,
  };

  console.log('  Entity                  Target     Existing');
  console.log('  ' + '─'.repeat(50));

  for (const { name, fn } of checks) {
    try {
      const result = await fn();
      const existing = typeof result.existing === 'number'
        ? result.existing
        : JSON.stringify(result.existing || {});
      const planned = typeof result.planned === 'number'
        ? result.planned
        : JSON.stringify(result.planned || {});
      const target = TARGETS[name] ?? '?';
      console.log(
        `  ${name.padEnd(24)} ${String(target).padEnd(10)} ${existing}`
      );
    } catch {
      console.log(`  ${name.padEnd(24)} ${'?'.padEnd(10)} (query skipped)`);
    }
  }

  console.log('\n  ✔ Dry run complete. No data was written.');
  console.log('  Run "npm run seed:large" to execute.\n');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
}

// ─── Full execution ────────────────────────────────────────────────────────

async function runSeed() {
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log(' RentEasy Large-Scale Seed – EXECUTION');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  const { dbName, safeUri } = getDbInfo();
  console.log(`Database : ${dbName}`);
  console.log(`Cluster  : ${safeUri}`);
  console.log(`Demo PW  : ${DEMO_PASSWORD}`);
  console.log();

  const ctx = { demoPassword: DEMO_PASSWORD };
  const stats = {
    inserted: {},
    skipped: {},
  };

  // 1. Plans
  console.log('[ 1/13 ] Seeding subscription plans…');
  const plansResult = await seedPlans(false);
  stats.inserted.plans = plansResult.inserted || 0;

  // 2. Platform users
  console.log('[ 2/13 ] Seeding platform admin…');
  await seedPlatformUsers(false, ctx);

  // 3. Tenants (also creates owner users + TenantSettings)
  console.log('[ 3/13 ] Seeding tenants & owners…');
  const { tenantMap, ownerMap } = await seedTenants(false, ctx);
  ctx.tenantMap = tenantMap;
  ctx.ownerMap = ownerMap;

  // 4. Staff + customers
  console.log('[ 4/13 ] Seeding staff and customer users…');
  const { staffUsers, customerUsers } = await seedUsers(false, ctx);
  ctx.staffUsers = staffUsers;
  ctx.customerUsers = customerUsers;

  // 5. Memberships
  console.log('[ 5/13 ] Seeding memberships…');
  await seedMemberships(false, ctx);

  // 6. Branches
  console.log('[ 6/13 ] Seeding branches…');
  const { branchMap } = await seedBranches(false, ctx);
  ctx.branchMap = branchMap;

  // 7. Categories
  console.log('[ 7/13 ] Seeding categories…');
  const { categoryMap } = await seedCategories(false, ctx);
  ctx.categoryMap = categoryMap;

  // 8. Vehicles
  console.log('[ 8/13 ] Seeding vehicles…');
  const { vehicleMap } = await seedVehicles(false, ctx);
  ctx.vehicleMap = vehicleMap;

  // 9. Bookings
  console.log('[ 9/13 ] Seeding bookings (this may take 1–2 minutes)…');
  const { bookingMap } = await seedBookings(false, ctx);
  ctx.bookingMap = bookingMap;

  // 10. Payments
  console.log('[10/13 ] Seeding rental payments…');
  await seedPayments(false, ctx);

  // 11. Reviews
  console.log('[11/13 ] Seeding reviews…');
  await seedReviews(false, ctx);

  // 12. Subscriptions
  console.log('[12/13 ] Seeding subscriptions…');
  await seedSubscriptions(false, ctx);

  // 13. Platform invoices
  console.log('[13/13 ] Seeding platform invoices…');
  await seedPlatformInvoices(false, ctx);
}

// ─── Final report ──────────────────────────────────────────────────────────

async function printFinalReport(validationReport) {
  const c = validationReport.counts;

  console.log('\n');
  console.log('╔══════════════════════════════════════════════════════╗');
  console.log('║          RENTEASY SEED – FINAL REPORT                ║');
  console.log('╚══════════════════════════════════════════════════════╝');
  console.log();
  console.log('  DATABASE RECORD COUNTS');
  console.log('  ─────────────────────────────────────────');
  const rows = [
    ['Tenants',           c.tenants],
    ['Subscription Plans',c.plans],
    ['Platform Admins',   c.platformUsers],
    ['Users (all)',       c.users],
    ['Memberships',       c.memberships],
    ['Tenant Settings',   c.settings],
    ['Branches',          c.branches],
    ['Categories',        c.categories],
    ['Vehicles',          c.vehicles],
    ['Bookings',          c.bookings],
    ['Rental Payments',   c.payments],
    ['Reviews',           c.reviews],
    ['Subscriptions',     c.subscriptions],
    ['Platform Invoices', c.invoices],
  ];
  for (const [label, val] of rows) {
    console.log(`  ${label.padEnd(24)} ${String(val).padStart(7)}`);
  }

  console.log('\n  VALIDATION RESULTS');
  console.log('  ─────────────────────────────────────────');
  console.log(`  Passed: ${validationReport.passed}  Failed: ${validationReport.failed}`);

  console.log('\n  DEMO LOGIN ACCOUNTS');
  console.log('  ─────────────────────────────────────────');
  console.log(`  Platform Admin : admin@renteasy.local          / ${DEMO_PASSWORD}`);
  console.log(`  Tenant Owner   : owner.karachi-drives@renteasy.example.com / ${DEMO_PASSWORD}`);
  console.log(`  Staff          : staff.1@renteasy.example.com / ${DEMO_PASSWORD}`);
  console.log(`  Customer       : customer1@customer.renteasy.example.com / ${DEMO_PASSWORD}`);
  console.log(`  Password       : ${DEMO_PASSWORD}  (all demo accounts)`);

  console.log('\n  TENANT SLUGS (for storefront URLs)');
  console.log('  ─────────────────────────────────────────');
  const tenantSlugs = [
    'karachi-drives','lahore-wheels','islamabad-auto','rawalpindi-rides',
    'faisalabad-fleet','multan-motors','peshawar-cabs','hyderabad-hire',
    'gujranwala-go','sialkot-speedy',
  ];
  for (const slug of tenantSlugs) {
    console.log(`  /t/${slug}`);
  }

  console.log('\n  ADMIN DASHBOARD PATHS');
  console.log('  ─────────────────────────────────────────');
  for (const slug of tenantSlugs.slice(0, 3)) {
    console.log(`  /admin/${slug}`);
  }
  console.log('  /platform  (super admin)');

  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
}

// ─── Entry point ───────────────────────────────────────────────────────────

async function main() {
  guardProduction();
  validateEnv();

  await connectDatabase();
  const { dbName } = getDbInfo();
  console.log(`\n✔ Connected to MongoDB: ${dbName}`);

  try {
    if (DRY_RUN) {
      await runDryRun();
    } else {
      await runSeed();
      const validationReport = await validateSeed();
      await printFinalReport(validationReport);
    }
  } finally {
    await disconnectDatabase();
  }
}

main().catch(async (err) => {
  console.error('\n✗ Seed failed:', err.message);
  if (process.env.SEED_DEBUG) console.error(err);
  await disconnectDatabase();
  process.exit(1);
});
