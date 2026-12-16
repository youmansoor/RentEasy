const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const bcrypt = require('bcryptjs');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-key-for-renteasy-123456';

const { connectDatabase, disconnectDatabase } = require('../config/database');
const createApp = require('../app');
const { PlatformUser } = require('../models');

describe('RentEasy Multi-Tenant SaaS Integration & Isolation Suite', () => {
  let mongod;
  let app;

  let platformToken;
  let limitedPlanId;

  let tenantA;
  let tenantAOwnerToken;
  let tenantACategoryId;
  let tenantABranchId;
  let tenantAVehicleId;

  let tenantB;
  let tenantBOwnerToken;
  let tenantBCategoryId;
  let tenantBVehicleId;

  let sharedCustomerToken;
  let bookingA1Id;
  let bookingA2Id;
  let paymentA1Id;

  before(async () => {
    mongod = await MongoMemoryServer.create();
    const uri = mongod.getUri();
    await connectDatabase(uri);
    app = createApp();

    const passwordHash = await bcrypt.hash('PlatformPass@123', 10);
    await PlatformUser.create({
      fullName: 'Super Admin',
      email: 'superadmin@renteasy.test',
      passwordHash,
      role: 'super_admin',
    });
  });

  after(async () => {
    await disconnectDatabase();
    if (mongod) {
      await mongod.stop();
    }
  });

  it('1. Platform Super Admin logs in and creates a limited subscription plan', async () => {
    const loginRes = await request(app)
      .post('/api/v1/auth/platform/login')
      .send({ email: 'superadmin@renteasy.test', password: 'PlatformPass@123' });

    assert.equal(loginRes.status, 200);
    assert.ok(loginRes.body.data.token);
    platformToken = loginRes.body.data.token;

    const planRes = await request(app)
      .post('/api/v1/platform/plans')
      .set('Authorization', `Bearer ${platformToken}`)
      .send({
        name: 'Starter Test Plan',
        code: 'starter-test',
        monthlyPrice: 29,
        annualPrice: 290,
        limits: {
          maxVehicles: 2,
          maxStaff: 2,
          maxBranches: 1,
          features: ['basic_reports'],
        },
      });

    assert.equal(planRes.status, 201);
    limitedPlanId = planRes.body.data.plan._id;
  });

  it('2. Registers Tenant A (ABC Rent A Car) and Tenant B (City Car Rentals) and approves both', async () => {
    const regA = await request(app)
      .post('/api/v1/tenants/register')
      .send({
        businessName: 'ABC Rent A Car',
        businessEmail: 'contact@abcrent.test',
        owner: {
          fullName: 'Alice Owner',
          email: 'alice@abcrent.test',
          password: 'Password@123',
        },
      });

    assert.equal(regA.status, 201);
    assert.equal(regA.body.data.tenant.status, 'Pending');
    assert.equal(regA.body.data.tenant.slug, 'abc-rent-a-car');
    tenantA = regA.body.data.tenant;
    tenantAOwnerToken = regA.body.data.token;

    // Pending tenant cannot perform active business operations
    const pendingRes = await request(app)
      .get(`/api/v1/tenants/${tenantA.slug}/vehicles`);
    assert.equal(pendingRes.status, 403);
    assert.equal(pendingRes.body.error.code, 'TENANT_NOT_ACTIVE');

    const regB = await request(app)
      .post('/api/v1/tenants/register')
      .send({
        businessName: 'City Car Rentals',
        businessEmail: 'contact@citycar.test',
        owner: {
          fullName: 'Bob Owner',
          email: 'bob@citycar.test',
          password: 'Password@123',
        },
      });

    assert.equal(regB.status, 201);
    tenantB = regB.body.data.tenant;
    tenantBOwnerToken = regB.body.data.token;

    // Unauthorized user cannot access platform approval API
    const unauthApprove = await request(app)
      .post(`/api/v1/platform/tenants/${tenantA._id}/approve`)
      .set('Authorization', `Bearer ${tenantAOwnerToken}`)
      .send({ planId: limitedPlanId });
    assert.equal(unauthApprove.status, 403);

    // Platform admin approves both tenants
    const approveA = await request(app)
      .post(`/api/v1/platform/tenants/${tenantA._id}/approve`)
      .set('Authorization', `Bearer ${platformToken}`)
      .send({ planId: limitedPlanId });
    assert.equal(approveA.status, 200);
    assert.equal(approveA.body.data.tenant.status, 'Active');

    const approveB = await request(app)
      .post(`/api/v1/platform/tenants/${tenantB._id}/approve`)
      .set('Authorization', `Bearer ${platformToken}`)
      .send({ planId: limitedPlanId });
    assert.equal(approveB.status, 200);
    assert.equal(approveB.body.data.tenant.status, 'Active');
  });

  it('3. Creates categories, branches, and vehicles with subscription limit enforcement', async () => {
    const catA = await request(app)
      .post(`/api/v1/tenants/${tenantA.slug}/categories`)
      .set('Authorization', `Bearer ${tenantAOwnerToken}`)
      .send({ name: 'Sedan' });
    assert.equal(catA.status, 201);
    tenantACategoryId = catA.body.data.category._id;

    const branchA = await request(app)
      .post(`/api/v1/tenants/${tenantA.slug}/branches`)
      .set('Authorization', `Bearer ${tenantAOwnerToken}`)
      .send({ name: 'Downtown Branch', code: 'DT1' });
    assert.equal(branchA.status, 201);
    tenantABranchId = branchA.body.data.branch._id;

    // 2nd branch exceeds maxBranches=1
    const branchA2 = await request(app)
      .post(`/api/v1/tenants/${tenantA.slug}/branches`)
      .set('Authorization', `Bearer ${tenantAOwnerToken}`)
      .send({ name: 'Airport Branch' });
    assert.equal(branchA2.status, 403);
    assert.equal(branchA2.body.error.code, 'SUBSCRIPTION_LIMIT_REACHED');

    // Create 2 vehicles in Tenant A (maxVehicles=2)
    const vehA1 = await request(app)
      .post(`/api/v1/tenants/${tenantA.slug}/vehicles`)
      .set('Authorization', `Bearer ${tenantAOwnerToken}`)
      .send({
        name: 'Toyota Corolla 2025',
        brand: 'Toyota',
        model: 'Corolla',
        registrationNumber: 'ABC-101',
        categoryId: tenantACategoryId,
        branchId: tenantABranchId,
        dailyPrice: 50,
        fuelType: 'Petrol',
        transmission: 'Automatic',
        seatingCapacity: 5,
      });
    assert.equal(vehA1.status, 201);
    tenantAVehicleId = vehA1.body.data.vehicle._id;

    const vehA2 = await request(app)
      .post(`/api/v1/tenants/${tenantA.slug}/vehicles`)
      .set('Authorization', `Bearer ${tenantAOwnerToken}`)
      .send({
        name: 'Honda Civic 2025',
        brand: 'Honda',
        model: 'Civic',
        registrationNumber: 'ABC-102',
        categoryId: tenantACategoryId,
        dailyPrice: 65,
        fuelType: 'Hybrid',
        transmission: 'Automatic',
        seatingCapacity: 5,
      });
    assert.equal(vehA2.status, 201);

    // 3rd vehicle exceeds maxVehicles=2
    const vehA3 = await request(app)
      .post(`/api/v1/tenants/${tenantA.slug}/vehicles`)
      .set('Authorization', `Bearer ${tenantAOwnerToken}`)
      .send({
        name: 'Ford Focus',
        brand: 'Ford',
        model: 'Focus',
        registrationNumber: 'ABC-103',
        categoryId: tenantACategoryId,
        dailyPrice: 45,
        fuelType: 'Petrol',
        transmission: 'Manual',
        seatingCapacity: 5,
      });
    assert.equal(vehA3.status, 403);
    assert.equal(vehA3.body.error.code, 'SUBSCRIPTION_LIMIT_REACHED');

    // Setup Tenant B category & vehicle
    const catB = await request(app)
      .post(`/api/v1/tenants/${tenantB.slug}/categories`)
      .set('Authorization', `Bearer ${tenantBOwnerToken}`)
      .send({ name: 'SUV' });
    assert.equal(catB.status, 201);
    tenantBCategoryId = catB.body.data.category._id;

    const vehB = await request(app)
      .post(`/api/v1/tenants/${tenantB.slug}/vehicles`)
      .set('Authorization', `Bearer ${tenantBOwnerToken}`)
      .send({
        name: 'City SUV',
        brand: 'Kia',
        model: 'Sportage',
        registrationNumber: 'CITY-999',
        categoryId: tenantBCategoryId,
        dailyPrice: 90,
        fuelType: 'Diesel',
        transmission: 'Automatic',
        seatingCapacity: 5,
      });
    assert.equal(vehB.status, 201);
    tenantBVehicleId = vehB.body.data.vehicle._id;
  });

  it('4. Registers a customer, joins both tenants, and verifies public registration cannot assign admin roles', async () => {
    const regCust = await request(app)
      .post('/api/v1/auth/register')
      .send({
        fullName: 'Charlie Customer',
        email: 'charlie@customer.test',
        password: 'Password@123',
        tenantSlug: tenantA.slug,
        role: 'owner', // Should be ignored!
      });

    assert.equal(regCust.status, 201);
    assert.equal(regCust.body.data.memberships.length, 1);
    assert.equal(regCust.body.data.memberships[0].role, 'customer');
    sharedCustomerToken = regCust.body.data.token;

    // Customer joins Tenant B as well
    const joinB = await request(app)
      .post(`/api/v1/tenants/${tenantB.slug}/join`)
      .set('Authorization', `Bearer ${sharedCustomerToken}`);
    assert.equal(joinB.status, 200);
    assert.equal(joinB.body.data.membership.role, 'customer');

    // Customer cannot access Tenant A admin dashboard
    const custAdminAttempt = await request(app)
      .get(`/api/v1/tenants/${tenantA.slug}/dashboard`)
      .set('Authorization', `Bearer ${sharedCustomerToken}`);
    assert.equal(custAdminAttempt.status, 403);
  });

  it('5. Enforces booking lifecycle, backend pricing, and overlap conflict prevention', async () => {
    // Invalid date range
    const badDates = await request(app)
      .post(`/api/v1/tenants/${tenantA.slug}/bookings`)
      .set('Authorization', `Bearer ${sharedCustomerToken}`)
      .send({
        vehicleId: tenantAVehicleId,
        pickupDate: '2026-12-25T10:00:00.000Z',
        returnDate: '2026-12-24T10:00:00.000Z',
      });
    assert.equal(badDates.status, 400);

    // Create two overlapping Pending bookings for the same vehicle
    const b1 = await request(app)
      .post(`/api/v1/tenants/${tenantA.slug}/bookings`)
      .set('Authorization', `Bearer ${sharedCustomerToken}`)
      .send({
        vehicleId: tenantAVehicleId,
        pickupDate: '2026-12-20T10:00:00.000Z',
        returnDate: '2026-12-23T10:00:00.000Z',
      });
    assert.equal(b1.status, 201);
    assert.equal(b1.body.data.booking.rentalDays, 3);
    assert.equal(b1.body.data.booking.totalAmount, 150);
    bookingA1Id = b1.body.data.booking._id;

    const b2 = await request(app)
      .post(`/api/v1/tenants/${tenantA.slug}/bookings`)
      .set('Authorization', `Bearer ${sharedCustomerToken}`)
      .send({
        vehicleId: tenantAVehicleId,
        pickupDate: '2026-12-21T10:00:00.000Z',
        returnDate: '2026-12-24T10:00:00.000Z',
      });
    assert.equal(b2.status, 201);
    bookingA2Id = b2.body.data.booking._id;

    // Approve first booking
    const approve1 = await request(app)
      .post(`/api/v1/tenants/${tenantA.slug}/bookings/${bookingA1Id}/approve`)
      .set('Authorization', `Bearer ${tenantAOwnerToken}`);
    assert.equal(approve1.status, 200);
    assert.equal(approve1.body.data.booking.status, 'Confirmed');

    // Approving overlapping second booking MUST fail with 409
    const approve2 = await request(app)
      .post(`/api/v1/tenants/${tenantA.slug}/bookings/${bookingA2Id}/approve`)
      .set('Authorization', `Bearer ${tenantAOwnerToken}`);
    assert.equal(approve2.status, 409);
    assert.equal(approve2.body.error.code, 'BOOKING_CONFLICT');
  });

  it('6. Enforces rental payments and review eligibility/deduplication', async () => {
    const payRes = await request(app)
      .post(`/api/v1/tenants/${tenantA.slug}/payments`)
      .set('Authorization', `Bearer ${tenantAOwnerToken}`)
      .send({
        bookingId: bookingA1Id,
        amount: 150,
        paymentMethod: 'Bank Transfer',
        status: 'Paid',
        transactionReference: 'TXN-ABC-001',
      });
    assert.equal(payRes.status, 201);
    paymentA1Id = payRes.body.data.payment._id;

    // Review before Completed must fail
    const earlyReview = await request(app)
      .post(`/api/v1/tenants/${tenantA.slug}/reviews`)
      .set('Authorization', `Bearer ${sharedCustomerToken}`)
      .send({ bookingId: bookingA1Id, rating: 5, comment: 'Great car!' });
    assert.equal(earlyReview.status, 400);

    // Complete booking
    const completeRes = await request(app)
      .post(`/api/v1/tenants/${tenantA.slug}/bookings/${bookingA1Id}/complete`)
      .set('Authorization', `Bearer ${tenantAOwnerToken}`);
    assert.equal(completeRes.status, 200);

    // Submit review
    const reviewRes = await request(app)
      .post(`/api/v1/tenants/${tenantA.slug}/reviews`)
      .set('Authorization', `Bearer ${sharedCustomerToken}`)
      .send({ bookingId: bookingA1Id, rating: 5, comment: 'Smooth ride!' });
    assert.equal(reviewRes.status, 201);

    // Duplicate review for same booking must fail
    const dupReview = await request(app)
      .post(`/api/v1/tenants/${tenantA.slug}/reviews`)
      .set('Authorization', `Bearer ${sharedCustomerToken}`)
      .send({ bookingId: bookingA1Id, rating: 4, comment: 'Again' });
    assert.equal(dupReview.status, 409);
  });

  it('7. Strictly enforces cross-tenant isolation across all resources and IDs', async () => {
    // Tenant A owner cannot access Tenant B vehicle via Tenant A slug (ID manipulation)
    const crossGetVeh = await request(app)
      .get(`/api/v1/tenants/${tenantA.slug}/vehicles/${tenantBVehicleId}`);
    assert.equal(crossGetVeh.status, 404);

    // Tenant A owner cannot update Tenant B vehicle via Tenant B slug
    const crossUpdateVehB = await request(app)
      .patch(`/api/v1/tenants/${tenantB.slug}/vehicles/${tenantBVehicleId}`)
      .set('Authorization', `Bearer ${tenantAOwnerToken}`)
      .send({ dailyPrice: 1 });
    assert.equal(crossUpdateVehB.status, 403);
    assert.equal(crossUpdateVehB.body.error.code, 'TENANT_MEMBERSHIP_REQUIRED');

    // Tenant B owner cannot read Tenant A bookings
    const crossBookingRead = await request(app)
      .get(`/api/v1/tenants/${tenantA.slug}/bookings/${bookingA1Id}`)
      .set('Authorization', `Bearer ${tenantBOwnerToken}`);
    assert.equal(crossBookingRead.status, 403);

    // Tenant B owner cannot read Tenant A booking using Tenant B slug
    const crossBookingIdRead = await request(app)
      .get(`/api/v1/tenants/${tenantB.slug}/bookings/${bookingA1Id}`)
      .set('Authorization', `Bearer ${tenantBOwnerToken}`);
    assert.equal(crossBookingIdRead.status, 404);

    // Tenant B owner cannot access Tenant A customers
    const crossCustomers = await request(app)
      .get(`/api/v1/tenants/${tenantA.slug}/customers`)
      .set('Authorization', `Bearer ${tenantBOwnerToken}`);
    assert.equal(crossCustomers.status, 403);

    // Tenant B owner cannot read Tenant A payments (by slug or by ID)
    const crossPayBySlug = await request(app)
      .get(`/api/v1/tenants/${tenantA.slug}/payments/${paymentA1Id}`)
      .set('Authorization', `Bearer ${tenantBOwnerToken}`);
    assert.equal(crossPayBySlug.status, 403);

    const crossPayById = await request(app)
      .get(`/api/v1/tenants/${tenantB.slug}/payments/${paymentA1Id}`)
      .set('Authorization', `Bearer ${tenantBOwnerToken}`);
    assert.equal(crossPayById.status, 404);
  });

  it('8. Suspended tenants cannot perform business operations', async () => {
    const suspendRes = await request(app)
      .post(`/api/v1/platform/tenants/${tenantA._id}/suspend`)
      .set('Authorization', `Bearer ${platformToken}`)
      .send({ reason: 'Policy violation test' });
    assert.equal(suspendRes.status, 200);
    assert.equal(suspendRes.body.data.tenant.status, 'Suspended');

    const suspendedDashboard = await request(app)
      .get(`/api/v1/tenants/${tenantA.slug}/dashboard`)
      .set('Authorization', `Bearer ${tenantAOwnerToken}`);
    assert.equal(suspendedDashboard.status, 403);
    assert.equal(suspendedDashboard.body.error.code, 'TENANT_NOT_ACTIVE');

    // Reactivate tenant A
    const activateRes = await request(app)
      .post(`/api/v1/platform/tenants/${tenantA._id}/activate`)
      .set('Authorization', `Bearer ${platformToken}`);
    assert.equal(activateRes.status, 200);
    assert.equal(activateRes.body.data.tenant.status, 'Active');

    const activeDashboard = await request(app)
      .get(`/api/v1/tenants/${tenantA.slug}/dashboard`)
      .set('Authorization', `Bearer ${tenantAOwnerToken}`);
    assert.equal(activeDashboard.status, 200);
    assert.equal(activeDashboard.body.data.summary.totalRentalRevenue, 150);
  });
});
