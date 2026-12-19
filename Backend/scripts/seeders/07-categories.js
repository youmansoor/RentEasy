'use strict';
const { Category } = require('../../models');
const { TENANT_FIXTURES, CATEGORY_TEMPLATES } = require('./data');
const { randInt, insertBatch, progress } = require('./helpers');

/**
 * Creates 5 categories per tenant = 50 total.
 * Returns categoryMap: tenantSlug → Category[]
 */
async function seedCategories(dryRun, { tenantMap }) {
  if (dryRun) {
    const existing = await Category.countDocuments({});
    return { planned: TENANT_FIXTURES.length * 5, existing };
  }

  const docs = [];

  for (const fixture of TENANT_FIXTURES) {
    const tenant = tenantMap[fixture.slug];
    if (!tenant) continue;

    // Pick 5 categories per tenant (cycling through templates)
    const start = TENANT_FIXTURES.indexOf(fixture) % CATEGORY_TEMPLATES.length;
    for (let i = 0; i < 5; i++) {
      const tmpl = CATEGORY_TEMPLATES[(start + i) % CATEGORY_TEMPLATES.length];
      docs.push({
        tenantId: tenant._id,
        name: tmpl.name,
        slug: tmpl.slug,
        description: tmpl.description,
        isActive: true,
      });
    }
  }

  const result = await insertBatch(Category, docs, 100);
  progress('Categories', result);

  // Build categoryMap
  const categoryMap = {};
  for (const fixture of TENANT_FIXTURES) {
    const tenant = tenantMap[fixture.slug];
    if (!tenant) continue;
    categoryMap[fixture.slug] = await Category.find({ tenantId: tenant._id, isActive: true }).lean();
  }

  return { categoryMap, ...result };
}

module.exports = { seedCategories };
