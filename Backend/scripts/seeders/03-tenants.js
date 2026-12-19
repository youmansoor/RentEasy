'use strict';
const bcrypt = require('bcryptjs');
const { Tenant, User, TenantMembership, TenantSettings, PlatformUser } = require('../../models');
const { TENANT_FIXTURES } = require('./data');
const { progress, stableId } = require('./helpers');

/**
 * Returns { tenantMap, ownerMap }
 * tenantMap: slug → Tenant doc
 * ownerMap:  slug → User doc (owner)
 */
async function seedTenants(dryRun, { demoPassword }) {
  if (dryRun) {
    const existing = await Tenant.countDocuments({ slug: { $in: TENANT_FIXTURES.map((t) => t.slug) } });
    return { planned: TENANT_FIXTURES.length, existing };
  }

  const platformAdmin = await PlatformUser.findOne({ role: 'super_admin' });
  const hash = await bcrypt.hash(demoPassword, 12);

  let tenantInserted = 0;
  let tenantSkipped = 0;
  const tenantMap = {};
  const ownerMap = {};

  for (const fixture of TENANT_FIXTURES) {
    // 1. Upsert owner user
    const ownerEmail = `owner.${fixture.key}@renteasy.example.com`;
    let owner = await User.findOne({ email: ownerEmail });
    if (!owner) {
      const names = fixture.name.split(' ');
      owner = await User.create({
        fullName: `${names[0]} Owner`,
        email: ownerEmail,
        phone: fixture.phone,
        passwordHash: hash,
        isActive: true,
      });
    }
    ownerMap[fixture.slug] = owner;

    // 2. Upsert tenant
    let tenant = await Tenant.findOne({ slug: fixture.slug });
    if (!tenant) {
      const tenantData = {
        name: fixture.name,
        slug: fixture.slug,
        businessCode: fixture.businessCode,
        ownerUserId: owner._id,
        email: fixture.email,
        phone: fixture.phone,
        address: fixture.address,
        city: fixture.city,
        country: fixture.country,
        description: fixture.description,
        status: fixture.status,
      };
      if (fixture.suspensionReason) tenantData.suspensionReason = fixture.suspensionReason;
      if (fixture.status === 'Active' && platformAdmin) {
        tenantData.approvedBy = platformAdmin._id;
        tenantData.approvedAt = new Date();
      }
      tenant = await Tenant.create(tenantData);
      tenantInserted++;
    } else {
      tenantSkipped++;
    }
    tenantMap[fixture.slug] = tenant;

    // 3. Upsert tenant settings
    await TenantSettings.findOneAndUpdate(
      { tenantId: tenant._id },
      {
        $setOnInsert: {
          tenantId: tenant._id,
          currency: fixture.currency || 'PKR',
          timezone: 'Asia/Karachi',
          taxRatePercent: 0,
          minRentalDays: 1,
          maxRentalDays: 30,
          requireBookingApproval: false,
          allowSameDayBooking: true,
          bookingTerms: `Rentals from ${fixture.name} require a valid CNIC and driving license. Full payment is due before vehicle handover. Fuel policy: return full. Damage deposit may apply.`,
        },
      },
      { upsert: true, new: false }
    );

    // 4. Upsert owner membership
    await TenantMembership.findOneAndUpdate(
      { tenantId: tenant._id, userId: owner._id },
      {
        $setOnInsert: {
          tenantId: tenant._id,
          userId: owner._id,
          role: 'owner',
          status: 'Active',
          joinedAt: new Date(),
        },
      },
      { upsert: true, new: false }
    );
  }

  progress('Tenants', { inserted: tenantInserted, skipped: tenantSkipped });
  return { tenantMap, ownerMap, inserted: tenantInserted, skipped: tenantSkipped };
}

module.exports = { seedTenants, TENANT_FIXTURES };
