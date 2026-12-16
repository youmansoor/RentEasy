const express = require('express');
const validate = require('../middleware/validate');
const { authenticateUser } = require('../middleware/auth');
const { resolveTenant, requireTenantMembership } = require('../middleware/tenantIsolation');
const categoryController = require('../controllers/categoryController');
const { createCategorySchema, updateCategorySchema } = require('../validators/fleetValidator');

const router = express.Router({ mergeParams: true });

router.use(resolveTenant({ requireActive: true }));

router.get('/', categoryController.listCategories);
router.get('/:categoryId', categoryController.getCategory);

router.post(
  '/',
  authenticateUser,
  requireTenantMembership('owner', 'admin', 'staff'),
  validate({ body: createCategorySchema }),
  categoryController.createCategory
);

router.patch(
  '/:categoryId',
  authenticateUser,
  requireTenantMembership('owner', 'admin', 'staff'),
  validate({ body: updateCategorySchema }),
  categoryController.updateCategory
);

router.delete(
  '/:categoryId',
  authenticateUser,
  requireTenantMembership('owner', 'admin'),
  categoryController.deleteCategory
);

module.exports = router;
