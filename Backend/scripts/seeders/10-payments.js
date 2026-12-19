'use strict';
const { RentalPayment } = require('../../models');
const { TENANT_FIXTURES } = require('./data');
const { pick, randInt, insertBatch, progress } = require('./helpers');

const TARGET_TOTAL = 7000;

const PAYMENT_METHODS = ['Cash', 'Bank Transfer', 'Card Terminal', 'Mobile Wallet'];

function pickPaymentStatus(bookingStatus) {
  if (bookingStatus === 'Completed') {
    const roll = Math.random();
    if (roll < 0.88) return 'Paid';
    if (roll < 0.94) return 'Refunded';
    return 'Pending';
  }
  if (bookingStatus === 'Confirmed') {
    return Math.random() < 0.6 ? 'Paid' : 'Pending';
  }
  if (bookingStatus === 'Cancelled') {
    return Math.random() < 0.4 ? 'Refunded' : 'Unpaid';
  }
  return 'Unpaid';
}

/**
 * Creates up to TARGET_TOTAL payment records linked to bookings.
 */
async function seedPayments(dryRun, { tenantMap, bookingMap }) {
  if (dryRun) {
    const existing = await RentalPayment.countDocuments({});
    return { planned: TARGET_TOTAL, existing };
  }

  const activeTenants = TENANT_FIXTURES.filter(
    (t) => t.status === 'Active' || t.status === 'Suspended'
  );

  let totalInserted = 0;
  let totalSkipped = 0;

  for (const fixture of activeTenants) {
    const tenant = tenantMap[fixture.slug];
    if (!tenant) continue;

    const bookings = (bookingMap[fixture.slug] || []).filter(
      (b) => ['Completed', 'Confirmed', 'Cancelled'].includes(b.status)
    );
    if (bookings.length === 0) continue;

    // Check existing payments for this tenant
    const existingCount = await RentalPayment.countDocuments({ tenantId: tenant._id });
    // Target ~700 per tenant
    const tenantTarget = Math.ceil(TARGET_TOTAL / activeTenants.length);
    const toCreate = Math.max(0, tenantTarget - existingCount);
    if (toCreate === 0) {
      totalSkipped += existingCount;
      continue;
    }

    const docs = [];
    // Avoid duplicate payments for same booking
    const existingBookingIds = new Set(
      (await RentalPayment.find({ tenantId: tenant._id }, 'bookingId').lean())
        .map((p) => p.bookingId.toString())
    );

    const eligibleBookings = bookings.filter(
      (b) => !existingBookingIds.has(b._id.toString())
    );

    // Sample up to toCreate from eligible bookings
    const sample = eligibleBookings.length <= toCreate
      ? eligibleBookings
      : eligibleBookings.slice(0, toCreate);

    for (const booking of sample) {
      const paymentStatus = pickPaymentStatus(booking.status);
      const doc = {
        tenantId: tenant._id,
        bookingId: booking._id,
        customerId: booking.customerId,
        amount: booking.totalAmount,
        currency: 'PKR',
        paymentMethod: pick(PAYMENT_METHODS),
        status: paymentStatus,
        transactionReference: `TXN-${Date.now()}-${randInt(1000, 9999)}`,
        notes: '',
      };

      if (paymentStatus === 'Paid') {
        doc.paidAt = new Date();
      }
      if (paymentStatus === 'Refunded') {
        doc.paidAt = new Date(Date.now() - randInt(1, 30) * 86400000);
        doc.refundedAt = new Date();
      }

      docs.push(doc);
    }

    const result = await insertBatch(RentalPayment, docs, 500);
    totalInserted += result.inserted;
    totalSkipped += result.skipped;
  }

  progress('Rental Payments', { inserted: totalInserted, skipped: totalSkipped });
  return { inserted: totalInserted, skipped: totalSkipped };
}

module.exports = { seedPayments };
