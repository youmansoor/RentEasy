'use strict';
const { Branch } = require('../../models');
const { TENANT_FIXTURES, BRANCH_DATA } = require('./data');
const { progress } = require('./helpers');

/**
 * Creates 3 branches per tenant (30 total).
 * Returns branchMap: tenantSlug → Branch[]
 */
async function seedBranches(dryRun, { tenantMap }) {
  if (dryRun) {
    const existing = await Branch.countDocuments({});
    const planned = TENANT_FIXTURES.length * 3;
    return { planned, existing };
  }

  let inserted = 0;
  let skipped = 0;
  const branchMap = {};

  for (const fixture of TENANT_FIXTURES) {
    const tenant = tenantMap[fixture.slug];
    if (!tenant) continue;

    const areas = BRANCH_DATA[fixture.city] || [
      { area: 'Main Branch', street: 'Main Road' },
      { area: 'City Centre', street: 'Central Road' },
      { area: 'Airport', street: 'Airport Road' },
    ];

    branchMap[fixture.slug] = [];

    for (let i = 0; i < areas.length; i++) {
      const area = areas[i];
      const name = `${area.area} Branch`;
      const code = `${fixture.businessCode}-B${String(i + 1).padStart(2, '0')}`;

      const result = await Branch.findOneAndUpdate(
        { tenantId: tenant._id, name },
        {
          $setOnInsert: {
            tenantId: tenant._id,
            name,
            code,
            address: {
              street: area.street,
              city: fixture.city,
              state: fixture.city,
              country: 'Pakistan',
              postalCode: '',
            },
            contact: {
              phone: fixture.phone,
              email: `${fixture.slug}-${code.toLowerCase()}@renteasy.example.com`,
              managerName: 'Branch Manager',
            },
            status: 'Active',
          },
        },
        { upsert: true, new: true }
      );

      branchMap[fixture.slug].push(result);
      if (!result.createdAt || result.updatedAt - result.createdAt < 100) {
        skipped++;
      } else {
        inserted++;
      }
    }
  }

  // Re-query to get accurate docs
  for (const fixture of TENANT_FIXTURES) {
    const tenant = tenantMap[fixture.slug];
    if (!tenant) continue;
    branchMap[fixture.slug] = await Branch.find({ tenantId: tenant._id }).lean();
    inserted += branchMap[fixture.slug].length;
  }

  // Recalculate properly
  const totalBranches = await Branch.countDocuments({});
  progress('Branches', { inserted: totalBranches, skipped: 0 });
  return { branchMap, inserted: totalBranches };
}

module.exports = { seedBranches };
