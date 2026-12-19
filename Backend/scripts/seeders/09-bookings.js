'use strict';
const { Booking, TenantMembership } = require('../../models');
const { TENANT_FIXTURES, BOOKING_NOTES, CANCELLATION_REASONS, REJECTION_REASONS } = require('./data');
const {
  pick, randInt, randomPastDate, randomFutureDate,
  insertBatch, progress, daysAgo, daysFromNow,
} = require('./helpers');

const TARGET_TOTAL = 10000;

// Status distribution
const STATUS_WEIGHTS = [
  { status: 'Completed', weight: 65 },
  { status: 'Confirmed', weight: 12 },
  { status: 'Pending', weight: 10 },
  { status: 'Cancelled', weight: 8 },
  { status: 'Rejected', weight: 5 },
];

function pickStatus() {
  const roll = randInt(1, 100);
  let acc = 0;
  for (const { status, weight } of STATUS_WEIGHTS) {
    acc += weight;
    if (roll <= acc) return status;
  }
  return 'Completed';
}

function generateDates(status) {
  if (status === 'Completed') {
    const pickupDaysAgo = randInt(10, 730);
    const pickup = daysAgo(pickupDaysAgo);
    const days = randInt(1, 14);
    const ret = new Date(pickup);
    ret.setDate(ret.getDate() + days);
    return { pickup, ret, days };
  }
  if (status === 'Confirmed') {
    // Mix of upcoming and recent
    if (Math.random() > 0.4) {
      const pickup = daysFromNow(randInt(1, 60));
      const days = randInt(1, 10);
      const ret = new Date(pickup);
      ret.setDate(ret.getDate() + days);
      return { pickup, ret, days };
    }
    const pickup = daysAgo(randInt(1, 30));
    const days = randInt(1, 5);
    const ret = new Date(pickup);
    ret.setDate(ret.getDate() + days);
    return { pickup, ret, days };
  }
  if (status === 'Pending') {
    const pickup = daysFromNow(randInt(1, 45));
    const days = randInt(1, 7);
    const ret = new Date(pickup);
    ret.setDate(ret.getDate() + days);
    return { pickup, ret, days };
  }
  // Cancelled / Rejected – historical
  const pickupDaysAgo = randInt(5, 365);
  const pickup = daysAgo(pickupDaysAgo);
  const days = randInt(1, 7);
  const ret = new Date(pickup);
  ret.setDate(ret.getDate() + days);
  return { pickup, ret, days };
}

/**
 * Generates up to TARGET_TOTAL bookings across all tenants.
 * Returns bookingMap: tenantSlug → Booking[]
 */
async function seedBookings(dryRun, { tenantMap, vehicleMap }) {
  if (dryRun) {
    const existing = await Booking.countDocuments({});
    return { planned: TARGET_TOTAL, existing };
  }

  const activeTenants = TENANT_FIXTURES.filter(
    (t) => t.status === 'Active' || t.status === 'Suspended'
  );
  const perTenant = Math.ceil(TARGET_TOTAL / activeTenants.length);

  let totalInserted = 0;
  let totalSkipped = 0;
  const bookingMap = {};

  for (const fixture of activeTenants) {
    const tenant = tenantMap[fixture.slug];
    if (!tenant) continue;

    const vehicles = vehicleMap[fixture.slug] || [];
    if (vehicles.length === 0) continue;

    // Load customer memberships for this tenant
    const memberships = await TenantMembership.find({
      tenantId: tenant._id,
      role: 'customer',
      status: 'Active',
    }, 'userId').lean();

    if (memberships.length === 0) continue;

    // Count already-existing bookings for this tenant
    const existingCount = await Booking.countDocuments({ tenantId: tenant._id });
    const toCreate = Math.max(0, perTenant - existingCount);

    if (toCreate === 0) {
      totalSkipped += existingCount;
      continue;
    }

    const docs = [];
    const tenantCode = fixture.businessCode.substring(0, 3);
    // Get max booking code counter for this tenant
    const lastBooking = await Booking.findOne(
      { tenantId: tenant._id },
      'bookingCode',
      { sort: { createdAt: -1 } }
    ).lean();
    let counter = 0;
    if (lastBooking) {
      const match = lastBooking.bookingCode.match(/(\d+)$/);
      if (match) counter = parseInt(match[1], 10);
    }

    // Maintain confirmed booking time-slots per vehicle to prevent overlaps
    const confirmedSlotsByVehicle = new Map();
    for (const v of vehicles) {
      confirmedSlotsByVehicle.set(v._id.toString(), []);
    }
    const existingConfirmed = await Booking.find(
      { tenantId: tenant._id, status: 'Confirmed' },
      'vehicleId pickupDate returnDate'
    ).lean();
    for (const ec of existingConfirmed) {
      const vKey = ec.vehicleId.toString();
      if (!confirmedSlotsByVehicle.has(vKey)) confirmedSlotsByVehicle.set(vKey, []);
      confirmedSlotsByVehicle.get(vKey).push({
        start: new Date(ec.pickupDate).getTime(),
        end: new Date(ec.returnDate).getTime(),
      });
    }

    function hasConflict(slots, pDate, rDate) {
      const p = pDate.getTime();
      const r = rDate.getTime();
      for (const s of slots) {
        if (p < s.end && r > s.start) return true;
      }
      return false;
    }

    for (let i = 0; i < toCreate; i++) {
      counter++;
      let vehicle = pick(vehicles);
      const membership = pick(memberships);
      let status = pickStatus();
      let { pickup, ret, days } = generateDates(status);

      if (status === 'Confirmed') {
        let vKey = vehicle._id.toString();
        let slots = confirmedSlotsByVehicle.get(vKey) || [];
        let attempts = 0;
        while (hasConflict(slots, pickup, ret) && attempts < 50) {
          attempts++;
          if (attempts % 2 === 0) {
            vehicle = pick(vehicles);
            vKey = vehicle._id.toString();
            slots = confirmedSlotsByVehicle.get(vKey) || [];
          } else {
            const dateRes = generateDates('Confirmed');
            pickup = dateRes.pickup;
            ret = dateRes.ret;
            days = dateRes.days;
          }
        }
        if (hasConflict(slots, pickup, ret)) {
          status = 'Completed';
          const compRes = generateDates('Completed');
          pickup = compRes.pickup;
          ret = compRes.ret;
          days = compRes.days;
        } else {
          slots.push({ start: pickup.getTime(), end: ret.getTime() });
        }
      }

      const totalAmount = parseFloat((vehicle.dailyPrice * days).toFixed(2));
      const bookingCode = `${tenantCode}-${String(counter).padStart(6, '0')}`;

      const doc = {
        tenantId: tenant._id,
        bookingCode,
        customerId: membership.userId,
        vehicleId: vehicle._id,
        branchId: vehicle.branchId || null,
        pickupDate: pickup,
        returnDate: ret,
        rentalDays: days,
        dailyRate: vehicle.dailyPrice,
        totalAmount,
        status,
        notes: pick(BOOKING_NOTES),
      };

      if (status === 'Cancelled') {
        doc.cancellationReason = pick(CANCELLATION_REASONS);
        doc.cancelledAt = new Date(pickup.getTime() - randInt(1, 5) * 86400000);
      }
      if (status === 'Rejected') {
        doc.rejectionReason = pick(REJECTION_REASONS);
      }
      if (status === 'Completed') {
        doc.completedAt = new Date(ret.getTime() + randInt(0, 2) * 3600000);
        doc.approvedAt = new Date(pickup.getTime() - randInt(1, 3) * 86400000);
      }
      if (status === 'Confirmed') {
        doc.approvedAt = new Date(pickup.getTime() - randInt(1, 5) * 86400000);
      }

      docs.push(doc);
    }

    const result = await insertBatch(Booking, docs, 500);
    totalInserted += result.inserted;
    totalSkipped += result.skipped;

    process.stdout.write(`  → ${fixture.name}: +${result.inserted} bookings\n`);
  }

  progress('Bookings (total)', { inserted: totalInserted, skipped: totalSkipped });

  // Build bookingMap
  const bookingMap2 = {};
  for (const fixture of activeTenants) {
    const tenant = tenantMap[fixture.slug];
    if (!tenant) continue;
    bookingMap2[fixture.slug] = await Booking.find(
      { tenantId: tenant._id },
      '_id customerId vehicleId status totalAmount tenantId'
    ).lean();
  }

  return { bookingMap: bookingMap2, inserted: totalInserted, skipped: totalSkipped };
}

module.exports = { seedBookings };
