'use strict';
const {
  Tenant, User, TenantMembership, PlatformUser, Plan,
  Subscription, Category, Branch, Vehicle, Booking,
  RentalPayment, Review, TenantSettings, PlatformInvoice,
} = require('../../models');

/**
 * Post-seed validation and security checks.
 * Returns a structured report object.
 */
async function validateSeed() {
  console.log('\n━━━ Running post-seed validation ━━━\n');

  const report = {
    counts: {},
    checks: [],
    passed: 0,
    failed: 0,
  };

  function check(name, passed, detail = '') {
    const status = passed ? '✔' : '✗';
    const msg = detail ? `  ${status} ${name}: ${detail}` : `  ${status} ${name}`;
    console.log(msg);
    report.checks.push({ name, passed, detail });
    if (passed) report.passed++;
    else report.failed++;
  }

  // ── Record counts ────────────────────────────────────────────────────────
  const [
    tenants, users, memberships, platformUsers, plans,
    subscriptions, categories, branches, vehicles,
    bookings, payments, reviews, settings, invoices,
  ] = await Promise.all([
    Tenant.countDocuments(),
    User.countDocuments(),
    TenantMembership.countDocuments(),
    PlatformUser.countDocuments(),
    Plan.countDocuments(),
    Subscription.countDocuments(),
    Category.countDocuments(),
    Branch.countDocuments(),
    Vehicle.countDocuments(),
    Booking.countDocuments(),
    RentalPayment.countDocuments(),
    Review.countDocuments(),
    TenantSettings.countDocuments(),
    PlatformInvoice.countDocuments(),
  ]);

  report.counts = {
    tenants, users, memberships, platformUsers, plans,
    subscriptions, categories, branches, vehicles,
    bookings, payments, reviews, settings, invoices,
  };

  // ── Basic counts ─────────────────────────────────────────────────────────
  check('Tenants created', tenants >= 10, `${tenants}`);
  check('Plans created', plans >= 4, `${plans}`);
  check('Platform admin exists', platformUsers >= 1, `${platformUsers}`);
  check('Users created', users >= 1000, `${users}`);
  check('Memberships created', memberships >= 1500, `${memberships}`);
  check('Branches created', branches >= 25, `${branches}`);
  check('Categories created', categories >= 40, `${categories}`);
  check('Vehicles created', vehicles >= 200, `${vehicles}`);
  check('Bookings created', bookings >= 5000, `${bookings}`);
  check('Payments created', payments >= 3000, `${payments}`);
  check('Reviews created', reviews >= 1000, `${reviews}`);
  check('Subscriptions created', subscriptions >= 8, `${subscriptions}`);
  check('TenantSettings created', settings >= 10, `${settings}`);

  // ── Referential integrity ─────────────────────────────────────────────────
  // Vehicles must have valid tenantId
  const vehiclesWithoutTenant = await Vehicle.countDocuments({ tenantId: null });
  check('Vehicles have tenantId', vehiclesWithoutTenant === 0, `${vehiclesWithoutTenant} orphaned`);

  // Bookings must have valid vehicleId
  const orphanedBookings = await Booking.aggregate([
    {
      $lookup: {
        from: 'vehicles',
        localField: 'vehicleId',
        foreignField: '_id',
        as: 'vehicle',
      },
    },
    { $match: { vehicle: { $size: 0 } } },
    { $count: 'count' },
  ]);
  check('Bookings reference valid vehicles', !orphanedBookings[0]?.count,
    `${orphanedBookings[0]?.count || 0} orphaned`);

  // Reviews must reference Completed bookings
  const reviewsOnNonCompleted = await Review.aggregate([
    {
      $lookup: {
        from: 'bookings',
        localField: 'bookingId',
        foreignField: '_id',
        as: 'booking',
      },
    },
    { $unwind: '$booking' },
    { $match: { 'booking.status': { $ne: 'Completed' } } },
    { $count: 'count' },
  ]);
  check('Reviews only on Completed bookings',
    !reviewsOnNonCompleted[0]?.count,
    `${reviewsOnNonCompleted[0]?.count || 0} invalid`);

  // Unique booking codes per tenant
  const dupBookingCodes = await Booking.aggregate([
    { $group: { _id: { tenantId: '$tenantId', code: '$bookingCode' }, cnt: { $sum: 1 } } },
    { $match: { cnt: { $gt: 1 } } },
    { $count: 'total' },
  ]);
  check('Booking codes unique per tenant', !dupBookingCodes[0]?.total,
    `${dupBookingCodes[0]?.total || 0} duplicates`);

  // Unique vehicle registrations per tenant
  const dupRegs = await Vehicle.aggregate([
    { $group: { _id: { tenantId: '$tenantId', reg: '$registrationNumber' }, cnt: { $sum: 1 } } },
    { $match: { cnt: { $gt: 1 } } },
    { $count: 'total' },
  ]);
  check('Vehicle registrations unique per tenant', !dupRegs[0]?.total,
    `${dupRegs[0]?.total || 0} duplicates`);

  // Confirmed booking conflicts per vehicle
  const confirmedBookings = await Booking.find(
    { status: 'Confirmed' },
    'vehicleId pickupDate returnDate'
  ).sort({ vehicleId: 1, pickupDate: 1 }).lean();

  let conflictCount = 0;
  for (let i = 0; i < confirmedBookings.length - 1; i++) {
    const cur = confirmedBookings[i];
    const next = confirmedBookings[i + 1];
    if (cur.vehicleId.toString() === next.vehicleId.toString()) {
      if (new Date(cur.returnDate) > new Date(next.pickupDate)) {
        conflictCount++;
      }
    }
  }
  check('No overlapping confirmed bookings for same vehicle', conflictCount === 0, `${conflictCount} conflicts`);

  // ── Tenant isolation checks ───────────────────────────────────────────────
  console.log('\n  → Cross-tenant isolation tests:');

  const activeTenants = await Tenant.find({ status: 'Active' }).limit(2).lean();
  if (activeTenants.length >= 2) {
    const [t1, t2] = activeTenants;

    const t1Vehicles = await Vehicle.find({ tenantId: t1._id }, '_id').lean();
    const t1VehicleIds = t1Vehicles.map((v) => v._id);

    if (t1VehicleIds.length > 0) {
      // Bookings of tenant2 should not reference tenant1 vehicles
      const crossBookings = await Booking.countDocuments({
        tenantId: t2._id,
        vehicleId: { $in: t1VehicleIds },
      });
      check(
        `Tenant isolation: ${t2.name} has no bookings on ${t1.name} vehicles`,
        crossBookings === 0,
        `${crossBookings} cross-tenant bookings`
      );
    }

    // Payments of t1 should not reference t2 bookings
    const t2BookingIds = (await Booking.find({ tenantId: t2._id }, '_id').lean()).map((b) => b._id);
    if (t2BookingIds.length > 0) {
      const crossPayments = await RentalPayment.countDocuments({
        tenantId: t1._id,
        bookingId: { $in: t2BookingIds },
      });
      check(
        `Tenant isolation: ${t1.name} has no payments for ${t2.name} bookings`,
        crossPayments === 0,
        `${crossPayments} cross-tenant payments`
      );
    }

    check('Two distinct active tenants exist for isolation test', true, `${t1.name} vs ${t2.name}`);
  } else {
    check('Two active tenants available for isolation test', false, 'Need at least 2 active tenants');
  }

  // ── Booking status distribution ──────────────────────────────────────────
  const statusDist = await Booking.aggregate([
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);
  console.log('\n  Booking status distribution:');
  for (const s of statusDist) {
    console.log(`    ${s._id}: ${s.count}`);
  }

  return report;
}

module.exports = { validateSeed };
