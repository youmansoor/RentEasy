'use strict';
const { Review, Vehicle } = require('../../models');
const {
  TENANT_FIXTURES,
  REVIEW_COMMENTS_POSITIVE,
  REVIEW_COMMENTS_NEUTRAL,
  REVIEW_COMMENTS_NEGATIVE,
} = require('./data');
const { pick, randInt, insertBatch, progress } = require('./helpers');

const TARGET_TOTAL = 3000;

function pickRating() {
  const roll = randInt(1, 100);
  if (roll <= 55) return 5;
  if (roll <= 80) return 4;
  if (roll <= 92) return 3;
  if (roll <= 97) return 2;
  return 1;
}

function pickComment(rating) {
  if (rating >= 4) return pick(REVIEW_COMMENTS_POSITIVE);
  if (rating === 3) return pick(REVIEW_COMMENTS_NEUTRAL);
  return pick(REVIEW_COMMENTS_NEGATIVE);
}

/**
 * Creates up to TARGET_TOTAL reviews from Completed bookings (one per booking).
 * Also updates Vehicle averageRating and reviewCount.
 */
async function seedReviews(dryRun, { tenantMap, bookingMap }) {
  if (dryRun) {
    const existing = await Review.countDocuments({});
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

    const completedBookings = (bookingMap[fixture.slug] || []).filter(
      (b) => b.status === 'Completed'
    );
    if (completedBookings.length === 0) continue;

    const tenantTarget = Math.ceil(TARGET_TOTAL / activeTenants.length);
    const existingCount = await Review.countDocuments({ tenantId: tenant._id });
    const toCreate = Math.max(0, tenantTarget - existingCount);
    if (toCreate === 0) {
      totalSkipped += existingCount;
      continue;
    }

    // Load already reviewed booking IDs
    const existingReviewedIds = new Set(
      (await Review.find({ tenantId: tenant._id }, 'bookingId').lean())
        .map((r) => r.bookingId.toString())
    );

    const eligible = completedBookings.filter(
      (b) => !existingReviewedIds.has(b._id.toString())
    );

    const sample = eligible.length <= toCreate ? eligible : eligible.slice(0, toCreate);
    const docs = [];

    for (const booking of sample) {
      const rating = pickRating();
      docs.push({
        tenantId: tenant._id,
        vehicleId: booking.vehicleId,
        bookingId: booking._id,
        customerId: booking.customerId,
        rating,
        comment: pickComment(rating),
        status: 'Published',
      });
    }

    const result = await insertBatch(Review, docs, 500);
    totalInserted += result.inserted;
    totalSkipped += result.skipped;
  }

  progress('Reviews', { inserted: totalInserted, skipped: totalSkipped });

  // ── Update vehicle averageRating and reviewCount ───────────────────────
  console.log('  → Recalculating vehicle ratings…');
  const pipeline = [
    { $match: { status: 'Published' } },
    {
      $group: {
        _id: '$vehicleId',
        avg: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ];
  const stats = await Review.aggregate(pipeline);
  const bulkOps = stats.map((s) => ({
    updateOne: {
      filter: { _id: s._id },
      update: {
        $set: {
          averageRating: parseFloat(s.avg.toFixed(1)),
          reviewCount: s.count,
        },
      },
    },
  }));
  if (bulkOps.length) {
    await Vehicle.bulkWrite(bulkOps, { ordered: false });
  }
  console.log(`  → Updated ratings for ${bulkOps.length} vehicles`);

  return { inserted: totalInserted, skipped: totalSkipped };
}

module.exports = { seedReviews };
