'use strict';
const bcrypt = require('bcryptjs');
const { User } = require('../../models');
const { FIRST_NAMES, LAST_NAMES } = require('./data');
const { randInt, pick, insertBatch, progress } = require('./helpers');

const STAFF_COUNT = 30;
const CUSTOMER_COUNT = 1000;

/**
 * Generates staff and customer users.
 * Returns { staffUsers: User[], customerUsers: User[] }
 */
async function seedUsers(dryRun, { demoPassword }) {
  if (dryRun) {
    const existingStaff = await User.countDocuments({ email: /^staff\.\d+@renteasy/ });
    const existingCustomers = await User.countDocuments({ email: /@customer\.renteasy/ });
    return {
      planned: { staff: STAFF_COUNT, customers: CUSTOMER_COUNT },
      existing: { staff: existingStaff, customers: existingCustomers },
    };
  }

  const hash = await bcrypt.hash(demoPassword, 12);

  // ── Staff users ──────────────────────────────────────────────────────────
  const staffDocs = [];
  for (let i = 1; i <= STAFF_COUNT; i++) {
    const firstName = pick(FIRST_NAMES);
    const lastName = pick(LAST_NAMES);
    staffDocs.push({
      fullName: `${firstName} ${lastName}`,
      email: `staff.${i}@renteasy.example.com`,
      phone: `+92-300-${String(randInt(1000000, 9999999))}`,
      passwordHash: hash,
      isActive: true,
    });
  }

  const staffResult = await insertBatch(User, staffDocs, 100);

  // ── Customer users ───────────────────────────────────────────────────────
  const customerDocs = [];
  for (let i = 1; i <= CUSTOMER_COUNT; i++) {
    const firstName = pick(FIRST_NAMES);
    const lastName = pick(LAST_NAMES);
    customerDocs.push({
      fullName: `${firstName} ${lastName}`,
      email: `customer${i}@customer.renteasy.example.com`,
      phone: `+92-3${randInt(0, 4)}${randInt(1, 9)}-${String(randInt(1000000, 9999999))}`,
      passwordHash: hash,
      isActive: true,
    });
  }

  const customerResult = await insertBatch(User, customerDocs, 500);

  progress('Staff Users', staffResult);
  progress('Customer Users', customerResult);

  // Reload from DB to get real _ids
  const staffUsers = await User.find({ email: /^staff\.\d+@renteasy/ }).lean();
  const customerUsers = await User.find({ email: /@customer\.renteasy/ }).lean();

  return {
    staffUsers,
    customerUsers,
    inserted: { staff: staffResult.inserted, customers: customerResult.inserted },
    skipped: { staff: staffResult.skipped, customers: customerResult.skipped },
  };
}

module.exports = { seedUsers, STAFF_COUNT, CUSTOMER_COUNT };
