/**
 * Transaction Module — RBAC Extension
 * Merges transaction permissions into the existing RBAC service.
 *
 * Import this in any transaction route/middleware to ensure
 * transaction permissions are registered.
 */

const rbac = require("../../services/rbac");

// New permission keys for the transaction module
const TRANSACTION_PERMISSIONS = {
  TRANSACTION_CREATE:   "transaction:create",
  TRANSACTION_READ:     "transaction:read",
  TRANSACTION_UPDATE:   "transaction:update",
  TRANSACTION_DELETE:   "transaction:delete",
  TRANSACTION_FLAG:     "transaction:flag",
  QUERY_CREATE:         "query:create",
  QUERY_READ:           "query:read",
  QUERY_CLOSE:          "query:close",
  RESPONSE_CREATE:      "response:create",
  RESPONSE_READ:        "response:read",
};

// Extend existing PERMISSIONS registry
Object.assign(rbac.PERMISSIONS, TRANSACTION_PERMISSIONS);

// Extend existing role permission maps
const extend = (role, perms) => {
  if (rbac.ROLE_PERMISSIONS[role]) {
    rbac.ROLE_PERMISSIONS[role].push(...perms);
  }
};

const staffPerms = [
  TRANSACTION_PERMISSIONS.TRANSACTION_READ,
  TRANSACTION_PERMISSIONS.QUERY_READ,
  TRANSACTION_PERMISSIONS.RESPONSE_READ,
];

const seniorPerms = [
  ...staffPerms,
  TRANSACTION_PERMISSIONS.TRANSACTION_CREATE,
  TRANSACTION_PERMISSIONS.TRANSACTION_UPDATE,
  TRANSACTION_PERMISSIONS.TRANSACTION_DELETE,
  TRANSACTION_PERMISSIONS.TRANSACTION_FLAG,
  TRANSACTION_PERMISSIONS.QUERY_CREATE,
  TRANSACTION_PERMISSIONS.QUERY_CLOSE,
];

const clientPerms = [
  TRANSACTION_PERMISSIONS.TRANSACTION_READ,
  TRANSACTION_PERMISSIONS.QUERY_READ,
  TRANSACTION_PERMISSIONS.RESPONSE_CREATE,
  TRANSACTION_PERMISSIONS.RESPONSE_READ,
];

extend("SUPERADMIN", Object.values(TRANSACTION_PERMISSIONS));
extend("OWNER",      seniorPerms);
extend("ADMIN",      seniorPerms);
extend("EMPLOYEE",   [...staffPerms, TRANSACTION_PERMISSIONS.QUERY_CREATE, TRANSACTION_PERMISSIONS.TRANSACTION_FLAG]);
extend("CLIENT",     clientPerms);

module.exports = { TRANSACTION_PERMISSIONS };
