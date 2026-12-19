'use strict';

/**
 * Shared utilities for the large-scale seed system.
 */

const mongoose = require('mongoose');

// ─── Deterministic pseudo-random number generator (seeded) ─────────────────
// Uses a simple mulberry32 PRNG so each run with the same seed produces the
// same sequence, making the script fully idempotent.

function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Global PRNG – seeded once so the whole run is deterministic.
const GLOBAL_SEED = 0x52454e54; // 'RENT' in hex
const _rand = mulberry32(GLOBAL_SEED);

function rand() {
  return _rand();
}

function randInt(min, max) {
  return Math.floor(rand() * (max - min + 1)) + min;
}

function pick(arr) {
  return arr[Math.floor(rand() * arr.length)];
}

function pickN(arr, n) {
  const copy = [...arr];
  const result = [];
  for (let i = 0; i < n && copy.length; i++) {
    const idx = Math.floor(rand() * copy.length);
    result.push(copy.splice(idx, 1)[0]);
  }
  return result;
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// ─── Date helpers ──────────────────────────────────────────────────────────

const NOW = new Date();

function daysAgo(n) {
  const d = new Date(NOW);
  d.setDate(d.getDate() - n);
  return d;
}

function daysFromNow(n) {
  const d = new Date(NOW);
  d.setDate(d.getDate() + n);
  return d;
}

function randomPastDate(minDaysAgo, maxDaysAgo) {
  const days = randInt(minDaysAgo, maxDaysAgo);
  return daysAgo(days);
}

function randomFutureDate(minDaysAhead, maxDaysAhead) {
  const days = randInt(minDaysAhead, maxDaysAhead);
  return daysFromNow(days);
}

// ─── Seed marker ───────────────────────────────────────────────────────────

const SEED_TAG = '__seed_large__';

function seedMeta() {
  return { _seedTag: SEED_TAG };
}

// ─── Batch insert helper ───────────────────────────────────────────────────

/**
 * insertBatch
 * Inserts docs in chunks with ordered:false so a single duplicate key
 * does not abort the whole batch.  Returns { inserted, skipped, failed }.
 */
async function insertBatch(Model, docs, batchSize = 500) {
  let inserted = 0;
  let skipped = 0;
  let failed = 0;

  for (let i = 0; i < docs.length; i += batchSize) {
    const chunk = docs.slice(i, i + batchSize);
    try {
      const result = await Model.insertMany(chunk, {
        ordered: false,
        lean: true,
      });
      inserted += result.length;
    } catch (err) {
      if (err.code === 11000 || err.name === 'MongoBulkWriteError') {
        const writeErrors = err.writeErrors || [];
        skipped += writeErrors.filter((e) => e.code === 11000).length;
        const nonDup = writeErrors.filter((e) => e.code !== 11000);
        failed += nonDup.length;
        // Count successful inserts from partial write
        const successCount = chunk.length - writeErrors.length;
        inserted += successCount;
      } else {
        failed += chunk.length;
        console.error(`  ✗ Batch insert error (${Model.modelName}):`, err.message);
      }
    }
  }

  return { inserted, skipped, failed };
}

// ─── Progress reporter ─────────────────────────────────────────────────────

function progress(label, stats) {
  const { inserted = 0, skipped = 0, failed = 0 } = stats;
  const parts = [`  ✔ ${label}: +${inserted} new`];
  if (skipped) parts.push(`${skipped} skipped`);
  if (failed) parts.push(`${failed} failed`);
  console.log(parts.join(', '));
}

// ─── Slugify ───────────────────────────────────────────────────────────────

function slugify(str) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// ─── Unique booking code ───────────────────────────────────────────────────

let _bookingCodeCounter = 0;
function nextBookingCode(tenantCode) {
  _bookingCodeCounter += 1;
  return `${tenantCode}-${String(_bookingCodeCounter).padStart(6, '0')}`;
}

// ─── ObjectId from stable string ──────────────────────────────────────────

function stableId(str) {
  // Creates a deterministic ObjectId from a string by hashing to 24 hex chars.
  let hash = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = (hash * 0x01000193) >>> 0;
  }
  // Build 24-char hex from two 32-bit hashes
  const h1 = hash.toString(16).padStart(8, '0');
  const h2 = (hash * 0xdeadbeef >>> 0).toString(16).padStart(8, '0');
  const h3 = (hash ^ 0xcafebabe >>> 0).toString(16).padStart(8, '0');
  return new mongoose.Types.ObjectId(h1 + h2 + h3);
}

module.exports = {
  rand,
  randInt,
  pick,
  pickN,
  shuffle,
  daysAgo,
  daysFromNow,
  randomPastDate,
  randomFutureDate,
  SEED_TAG,
  seedMeta,
  insertBatch,
  progress,
  slugify,
  nextBookingCode,
  stableId,
  NOW,
};
