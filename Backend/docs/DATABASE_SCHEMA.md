# RentEasy Backend — Database Schema (`MongoDB / Mongoose`)

All models include `timestamps: true` (`createdAt`, `updatedAt`).

## Platform-Level Collections

### 1. `tenants` (`Tenant`)
- Fields: `name`, `slug` (unique, lowercase), `businessCode` (unique, uppercase), `ownerUserId` (ref `User`), `email`, `phone`, `address`, `city`, `country`, `description`, `logoUrl`, `customDomain` (sparse unique), `status` (`Pending | Active | Suspended | Rejected | Closed`), `rejectionReason`, `suspensionReason`, `approvedBy` (ref `PlatformUser`), `approvedAt`, `suspendedAt`, `closedAt`.
- Indexes: `slug` (unique), `businessCode` (unique), `customDomain` (sparse unique), `{ status: 1, createdAt: -1 }`, `ownerUserId`.

### 2. `users` (`User`)
- Global user identity across all tenants.
- Fields: `fullName`, `email` (unique, lowercase), `phone`, `passwordHash` (`select: false`), `avatarUrl`, `isActive`, `lastLoginAt`.
- Indexes: `email` (unique).

### 3. `tenantmemberships` (`TenantMembership`)
- Links a global `User` to a `Tenant` with a tenant-specific role.
- Fields: `tenantId` (ref `Tenant`), `userId` (ref `User`), `role` (`owner | admin | staff | customer`), `status` (`Active | Suspended | Invited`), `permissions` (`[String]`), `joinedAt`.
- Indexes: `{ tenantId: 1, userId: 1 }` (unique), `{ userId: 1, status: 1 }`, `{ tenantId: 1, role: 1, status: 1 }`.

### 4. `platformusers` (`PlatformUser`)
- Fields: `fullName`, `email` (unique), `passwordHash` (`select: false`), `role` (`super_admin | platform_support`), `isActive`, `lastLoginAt`.
- Indexes: `email` (unique).

### 5. `plans` (`Plan`)
- Fields: `name` (unique), `code` (unique), `description`, `monthlyPrice`, `annualPrice`, `currency`, `limits: { maxVehicles, maxStaff, maxBranches, features }`, `isActive`, `sortOrder`.

### 6. `subscriptions` (`Subscription`)
- Fields: `tenantId` (ref `Tenant`, unique), `planId` (ref `Plan`), `status` (`Trial | Active | Past Due | Suspended | Cancelled | Expired`), `billingCycle` (`monthly | annual`), `startDate`, `currentPeriodStart`, `currentPeriodEnd`, `trialEndsAt`, `cancelledAt`, `autoRenew`.

### 7. `platforminvoices` (`PlatformInvoice`)
- Fields: `invoiceNumber` (unique), `tenantId`, `subscriptionId`, `planId`, `amount`, `currency`, `billingPeriodStart`, `billingPeriodEnd`, `status` (`Pending | Paid | Overdue | Void`), `dueDate`, `paidAt`, `notes`.
- Indexes: `{ tenantId: 1, createdAt: -1 }`, `{ status: 1, dueDate: 1 }`.

---

## Tenant-Level Collections

Every tenant-owned document contains a required `tenantId` (`ObjectId` ref `Tenant`) and tenant-scoped compound indexes.

### 8. `categories` (`Category`)
- Fields: `tenantId`, `name`, `slug`, `description`, `isActive`.
- Indexes: `{ tenantId: 1, slug: 1 }` (unique), `{ tenantId: 1, isActive: 1 }`.

### 9. `branches` (`Branch`)
- Fields: `tenantId`, `name`, `code`, `address`, `contact`, `status` (`Active | Inactive`).
- Indexes: `{ tenantId: 1, name: 1 }` (unique), `{ tenantId: 1, status: 1 }`.

### 10. `vehicles` (`Vehicle`)
- Fields: `tenantId`, `name`, `brand`, `model`, `year`, `registrationNumber`, `categoryId`, `branchId`, `description`, `dailyPrice`, `fuelType`, `transmission`, `seatingCapacity`, `images`, `isAvailable`, `isActive`, `averageRating`, `reviewCount`.
- Indexes: `{ tenantId: 1, registrationNumber: 1 }` (unique), `{ tenantId: 1, categoryId: 1, isActive: 1, isAvailable: 1 }`, `{ tenantId: 1, branchId: 1 }`, `{ tenantId: 1, dailyPrice: 1 }`.

### 11. `bookings` (`Booking`)
- Fields: `tenantId`, `bookingCode`, `customerId`, `vehicleId`, `branchId`, `pickupDate`, `returnDate`, `rentalDays`, `dailyRate`, `totalAmount`, `status` (`Pending | Confirmed | Rejected | Cancelled | Completed`), `notes`, `rejectionReason`, `cancellationReason`, `approvedBy`, `approvedAt`, `completedAt`, `cancelledAt`.
- Indexes: `{ tenantId: 1, bookingCode: 1 }` (unique), `{ tenantId: 1, vehicleId: 1, status: 1, pickupDate: 1, returnDate: 1 }`, `{ tenantId: 1, customerId: 1, createdAt: -1 }`, `{ tenantId: 1, status: 1, createdAt: -1 }`.

### 12. `rentalpayments` (`RentalPayment`)
- Fields: `tenantId`, `bookingId`, `customerId`, `amount`, `currency`, `paymentMethod`, `status` (`Unpaid | Pending | Paid | Refunded`), `transactionReference`, `paidAt`, `refundedAt`, `recordedBy`, `notes`.
- Indexes: `{ tenantId: 1, bookingId: 1 }`, `{ tenantId: 1, customerId: 1, createdAt: -1 }`, `{ tenantId: 1, status: 1 }`, `{ tenantId: 1, transactionReference: 1 }`.

### 13. `reviews` (`Review`)
- Fields: `tenantId`, `vehicleId`, `bookingId`, `customerId`, `rating`, `comment`, `status` (`Published | Hidden | Flagged`), `moderatedBy`, `moderatedAt`, `moderationNotes`.
- Indexes: `{ tenantId: 1, bookingId: 1 }` (unique), `{ tenantId: 1, vehicleId: 1, status: 1, createdAt: -1 }`, `{ tenantId: 1, customerId: 1 }`.

### 14. `tenantsettings` (`TenantSettings`)
- Fields: `tenantId` (unique), `currency`, `timezone`, `taxRatePercent`, `minRentalDays`, `maxRentalDays`, `requireBookingApproval`, `allowSameDayBooking`, `bookingTerms`.

### 15. `auditlogs` (`AuditLog`)
- Fields: `tenantId` (nullable for platform events), `actorType`, `actorId`, `action`, `resourceType`, `resourceId`, `metadata`, `ipAddress`.
- Indexes: `{ tenantId: 1, createdAt: -1 }`, `{ actorId: 1, createdAt: -1 }`, `{ action: 1, createdAt: -1 }`.
