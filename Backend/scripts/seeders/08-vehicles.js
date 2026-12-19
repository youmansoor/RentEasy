'use strict';
const { Vehicle } = require('../../models');
const { TENANT_FIXTURES, VEHICLE_SPECS } = require('./data');
const { pick, randInt, insertBatch, progress } = require('./helpers');

const TARGET_TOTAL = 300;

/**
 * Creates ~30 vehicles per tenant (300 total).
 * Returns vehicleMap: tenantSlug → Vehicle[]
 */
async function seedVehicles(dryRun, { tenantMap, categoryMap, branchMap }) {
  if (dryRun) {
    const existing = await Vehicle.countDocuments({});
    return { planned: TARGET_TOTAL, existing };
  }

  const allSpecs = Object.values(VEHICLE_SPECS).flat();
  const perTenant = Math.ceil(TARGET_TOTAL / TENANT_FIXTURES.length);
  const docs = [];
  const regNumbers = new Map(); // tenantId.toString() → Set of reg numbers

  for (const fixture of TENANT_FIXTURES) {
    const tenant = tenantMap[fixture.slug];
    if (!tenant) continue;

    const categories = categoryMap[fixture.slug] || [];
    const branches = branchMap[fixture.slug] || [];
    const tenantKey = tenant._id.toString();
    if (!regNumbers.has(tenantKey)) regNumbers.set(tenantKey, new Set());
    const usedRegs = regNumbers.get(tenantKey);

    // Load existing reg numbers for this tenant to avoid duplicates
    const existingVehicles = await Vehicle.find({ tenantId: tenant._id }, 'registrationNumber').lean();
    existingVehicles.forEach((v) => usedRegs.add(v.registrationNumber));

    for (let i = 0; i < perTenant; i++) {
      const spec = pick(allSpecs);
      const cat = categories.find((c) => {
        // Try to match category slug to spec category
        return c.slug && spec.dailyPriceMin > 0;
      }) || pick(categories);

      if (!cat) continue;

      // Generate unique registration number
      let reg;
      let attempt = 0;
      do {
        const cityCode = fixture.city.substring(0, 3).toUpperCase();
        reg = `${cityCode}-${String(randInt(1000, 9999))}-${String(randInt(100, 999))}`;
        attempt++;
      } while (usedRegs.has(reg) && attempt < 100);
      usedRegs.add(reg);

      const dailyPrice = randInt(spec.dailyPriceMin, spec.dailyPriceMax);
      const branch = branches.length > 0 ? pick(branches) : null;

      docs.push({
        tenantId: tenant._id,
        name: `${spec.name} (${fixture.city})`,
        brand: spec.brand,
        model: spec.model,
        year: spec.year,
        registrationNumber: reg,
        categoryId: cat._id,
        branchId: branch ? branch._id : null,
        description: `Well-maintained ${spec.brand} ${spec.model} available for rent in ${fixture.city}. ${spec.transmission} transmission, ${spec.fuelType} engine, seats ${spec.seatingCapacity}.`,
        dailyPrice,
        fuelType: spec.fuelType,
        transmission: spec.transmission,
        seatingCapacity: spec.seatingCapacity,
        images: [],
        isAvailable: Math.random() > 0.15, // 85% available
        isActive: true,
        averageRating: 0,
        reviewCount: 0,
      });
    }
  }

  const result = await insertBatch(Vehicle, docs, 100);
  progress('Vehicles', result);

  // Build vehicleMap
  const vehicleMap = {};
  for (const fixture of TENANT_FIXTURES) {
    const tenant = tenantMap[fixture.slug];
    if (!tenant) continue;
    vehicleMap[fixture.slug] = await Vehicle.find({ tenantId: tenant._id, isActive: true }).lean();
  }

  return { vehicleMap, ...result };
}

module.exports = { seedVehicles };
