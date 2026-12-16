const { AuditLog } = require('../models');

const recordAuditLog = async ({
  tenantId = null,
  actorType,
  actorId = null,
  action,
  resourceType,
  resourceId = null,
  metadata = {},
  ipAddress = '',
}) => {
  try {
    await AuditLog.create({
      tenantId,
      actorType,
      actorId,
      action,
      resourceType,
      resourceId,
      metadata,
      ipAddress,
    });
  } catch (err) {
    // Audit logging should not crash business flows if logging fails
    console.error('AuditLog write failed:', err.message);
  }
};

module.exports = {
  recordAuditLog,
};
