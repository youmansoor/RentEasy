# RentEasy Backend — Multi-Tenant Architecture

## Overview

RentEasy is a shared-database, discriminator-key (`tenantId`) multi-tenant SaaS backend for vehicle rental businesses. Each rental agency operates as an independent **Tenant** identified by a unique URL-safe `slug` (e.g. `abc-rent-a-car`), a unique `businessCode`, and an optional verified `customDomain`.

## Identity & Membership Model

- **Global User Identity (`User`)**: Customers, staff, admins, and business owners each have one global `User` record keyed by email.
- **Tenant-Scoped Membership (`TenantMembership`)**: Connects a `User` to a `Tenant` with a specific `role` (`owner`, `admin`, `staff`, `customer`) and `status` (`Active`, `Suspended`, `Invited`).
- **Multi-Tenant Customers**: A single customer can join and book vehicles across multiple rental businesses without creating duplicate user accounts.
- **Platform Operators (`PlatformUser`)**: Stored in a separate collection with `actorType: 'platform_user'` JWTs, completely separated from tenant `User` tokens.

## Tenant Lifecycle

1. **Pending**: Created when a business submits `POST /api/v1/tenants/register`. Cannot serve public catalogs or accept bookings.
2. **Active**: Approved by a Platform Super Admin (`POST /api/v1/platform/tenants/:tenantId/approve`). Full business operations enabled.
3. **Suspended**: Suspended by Platform Super Admin (`POST /api/v1/platform/tenants/:tenantId/suspend`). All tenant operations are immediately blocked with `403 TENANT_NOT_ACTIVE`.
4. **Rejected**: Rejected during onboarding review.
5. **Closed**: Closed by the tenant `owner` (`POST /api/v1/tenants/:tenantSlug/close`).

## Separation of Concerns: SaaS Billing vs Rental Payments

- **SaaS Subscriptions**: `Plan`, `Subscription`, and `PlatformInvoice` govern the relationship between RentEasy and each `Tenant` (enforcing `maxVehicles`, `maxStaff`, `maxBranches`).
- **Rental Payments**: `RentalPayment` records manual customer payments for vehicle `Booking`s within a specific `Tenant`.
