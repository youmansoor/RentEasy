const express = require('express');
const validate = require('../middleware/validate');
const { authenticateUser } = require('../middleware/auth');
const { resolveTenant, requireTenantMembership } = require('../middleware/tenantIsolation');
const { uploadVehicleImages } = require('../middleware/upload');
const vehicleController = require('../controllers/vehicleController');
const {
  createVehicleSchema,
  updateVehicleSchema,
  availabilitySchema,
} = require('../validators/fleetValidator');

const router = express.Router({ mergeParams: true });

router.use(resolveTenant({ requireActive: true }));

router.get('/', vehicleController.listVehicles);
router.get('/:vehicleId', vehicleController.getVehicle);

router.post(
  '/',
  authenticateUser,
  requireTenantMembership('owner', 'admin', 'staff'),
  validate({ body: createVehicleSchema }),
  vehicleController.createVehicle
);

router.patch(
  '/:vehicleId',
  authenticateUser,
  requireTenantMembership('owner', 'admin', 'staff'),
  validate({ body: updateVehicleSchema }),
  vehicleController.updateVehicle
);

router.patch(
  '/:vehicleId/availability',
  authenticateUser,
  requireTenantMembership('owner', 'admin', 'staff'),
  validate({ body: availabilitySchema }),
  vehicleController.updateVehicleAvailability
);

router.post(
  '/:vehicleId/images',
  authenticateUser,
  requireTenantMembership('owner', 'admin', 'staff'),
  uploadVehicleImages.array('images', 10),
  vehicleController.uploadImages
);

router.delete(
  '/:vehicleId/images/:imageId',
  authenticateUser,
  requireTenantMembership('owner', 'admin', 'staff'),
  vehicleController.deleteImage
);

router.delete(
  '/:vehicleId',
  authenticateUser,
  requireTenantMembership('owner', 'admin'),
  vehicleController.deactivateVehicle
);

module.exports = router;
