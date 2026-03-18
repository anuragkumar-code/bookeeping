/**
 * RBAC Service
 * Role-Based Access Control for BookkeepingOS
 *
 * Roles (hierarchy):
 *   SUPERADMIN → OWNER → ADMIN → EMPLOYEE → CLIENT
 */

// ─────────────────────────────────────────────
// PERMISSIONS REGISTRY
// ─────────────────────────────────────────────

const PERMISSIONS = {
  // Platform-level (SuperAdmin only)
  PLATFORM_ACCESS:        "platform:access",
  PLATFORM_MANAGE_ORGS:   "platform:manage_orgs",
  PLATFORM_MANAGE_USERS:  "platform:manage_users",
  PLATFORM_VIEW_LOGS:     "platform:view_logs",

  // Organization
  ORG_CREATE:             "org:create",
  ORG_READ:               "org:read",
  ORG_UPDATE:             "org:update",
  ORG_DELETE:             "org:delete",
  ORG_MANAGE_SETTINGS:    "org:manage_settings",

  // Team Members
  TEAM_INVITE:            "team:invite",
  TEAM_VIEW:              "team:view",
  TEAM_REMOVE:            "team:remove",
  TEAM_MANAGE_ROLES:      "team:manage_roles",

  // Clients
  CLIENT_CREATE:          "client:create",
  CLIENT_READ:            "client:read",
  CLIENT_UPDATE:          "client:update",
  CLIENT_DELETE:          "client:delete",
  CLIENT_ASSIGN:          "client:assign",

  // Checklists
  CHECKLIST_CREATE:       "checklist:create",
  CHECKLIST_READ:         "checklist:read",
  CHECKLIST_UPDATE:       "checklist:update",
  CHECKLIST_DELETE:       "checklist:delete",

  // Document Requests
  DOC_REQUEST_CREATE:     "doc_request:create",
  DOC_REQUEST_READ:       "doc_request:read",
  DOC_REQUEST_UPDATE:     "doc_request:update",

  // Documents
  DOC_UPLOAD:             "doc:upload",
  DOC_READ:               "doc:read",
  DOC_APPROVE:            "doc:approve",
  DOC_REJECT:             "doc:reject",
  DOC_DELETE:             "doc:delete",

  // Notifications
  NOTIFICATION_READ:      "notification:read",
  NOTIFICATION_SEND:      "notification:send",
};

// ─────────────────────────────────────────────
// ROLE → PERMISSIONS MAPPING
// ─────────────────────────────────────────────

const ROLE_PERMISSIONS = {
  SUPERADMIN: Object.values(PERMISSIONS), // All permissions

  OWNER: [
    PERMISSIONS.ORG_READ,
    PERMISSIONS.ORG_UPDATE,
    PERMISSIONS.ORG_MANAGE_SETTINGS,
    PERMISSIONS.TEAM_INVITE,
    PERMISSIONS.TEAM_VIEW,
    PERMISSIONS.TEAM_REMOVE,
    PERMISSIONS.TEAM_MANAGE_ROLES,
    PERMISSIONS.CLIENT_CREATE,
    PERMISSIONS.CLIENT_READ,
    PERMISSIONS.CLIENT_UPDATE,
    PERMISSIONS.CLIENT_DELETE,
    PERMISSIONS.CLIENT_ASSIGN,
    PERMISSIONS.CHECKLIST_CREATE,
    PERMISSIONS.CHECKLIST_READ,
    PERMISSIONS.CHECKLIST_UPDATE,
    PERMISSIONS.CHECKLIST_DELETE,
    PERMISSIONS.DOC_REQUEST_CREATE,
    PERMISSIONS.DOC_REQUEST_READ,
    PERMISSIONS.DOC_REQUEST_UPDATE,
    PERMISSIONS.DOC_UPLOAD,
    PERMISSIONS.DOC_READ,
    PERMISSIONS.DOC_APPROVE,
    PERMISSIONS.DOC_REJECT,
    PERMISSIONS.DOC_DELETE,
    PERMISSIONS.NOTIFICATION_READ,
    PERMISSIONS.NOTIFICATION_SEND,
  ],

  ADMIN: [
    PERMISSIONS.ORG_READ,
    PERMISSIONS.TEAM_INVITE,
    PERMISSIONS.TEAM_VIEW,
    PERMISSIONS.CLIENT_CREATE,
    PERMISSIONS.CLIENT_READ,
    PERMISSIONS.CLIENT_UPDATE,
    PERMISSIONS.CLIENT_ASSIGN,
    PERMISSIONS.CHECKLIST_CREATE,
    PERMISSIONS.CHECKLIST_READ,
    PERMISSIONS.CHECKLIST_UPDATE,
    PERMISSIONS.DOC_REQUEST_CREATE,
    PERMISSIONS.DOC_REQUEST_READ,
    PERMISSIONS.DOC_REQUEST_UPDATE,
    PERMISSIONS.DOC_UPLOAD,
    PERMISSIONS.DOC_READ,
    PERMISSIONS.DOC_APPROVE,
    PERMISSIONS.DOC_REJECT,
    PERMISSIONS.NOTIFICATION_READ,
    PERMISSIONS.NOTIFICATION_SEND,
  ],

  EMPLOYEE: [
    PERMISSIONS.ORG_READ,
    PERMISSIONS.TEAM_VIEW,
    PERMISSIONS.CLIENT_READ,
    PERMISSIONS.CHECKLIST_READ,
    PERMISSIONS.CHECKLIST_UPDATE,
    PERMISSIONS.DOC_REQUEST_READ,
    PERMISSIONS.DOC_UPLOAD,
    PERMISSIONS.DOC_READ,
    PERMISSIONS.NOTIFICATION_READ,
  ],

  CLIENT: [
    PERMISSIONS.DOC_UPLOAD,
    PERMISSIONS.DOC_READ,
    PERMISSIONS.CHECKLIST_READ,
    PERMISSIONS.DOC_REQUEST_READ,
    PERMISSIONS.NOTIFICATION_READ,
  ],
};

// ─────────────────────────────────────────────
// RBAC FUNCTIONS
// ─────────────────────────────────────────────

/**
 * Check if a role has a specific permission
 * @param {string} role
 * @param {string} permission
 * @returns {boolean}
 */
function hasPermission(role, permission) {
  if (!role || !permission) return false;
  const perms = ROLE_PERMISSIONS[role] || [];
  return perms.includes(permission);
}

/**
 * Check if user has permission (from user object)
 * @param {object} user - { role, id }
 * @param {string} permission
 * @returns {boolean}
 */
function can(user, permission) {
  if (!user) return false;
  return hasPermission(user.role, permission);
}

/**
 * Assert permission — throws if denied
 * @param {object} user
 * @param {string} permission
 */
function assert(user, permission) {
  if (!can(user, permission)) {
    const err = new Error(`Access denied: '${permission}' required`);
    err.statusCode = 403;
    throw err;
  }
}

/**
 * Get all permissions for a role
 * @param {string} role
 * @returns {string[]}
 */
function getPermissions(role) {
  return ROLE_PERMISSIONS[role] || [];
}

/**
 * Check if a role is equal to or higher than another
 * Hierarchy: SUPERADMIN > OWNER > ADMIN > EMPLOYEE > CLIENT
 */
const ROLE_HIERARCHY = {
  SUPERADMIN: 5,
  OWNER: 4,
  ADMIN: 3,
  EMPLOYEE: 2,
  CLIENT: 1,
};

function isAtLeast(role, minRole) {
  return (ROLE_HIERARCHY[role] || 0) >= (ROLE_HIERARCHY[minRole] || 0);
}

/**
 * Check if user belongs to organization
 * @param {object} user - includes orgMemberships
 * @param {string} orgId
 * @returns {object|null} membership
 */
function getOrgMembership(user, orgId) {
  if (!user?.orgMemberships) return null;
  return user.orgMemberships.find((m) => m.organizationId === orgId && m.isActive) || null;
}

/**
 * Get user's effective role for an organization
 * SuperAdmin always gets SUPERADMIN role regardless of membership
 */
function getEffectiveRole(user, orgId) {
  if (user?.role === "SUPERADMIN") return "SUPERADMIN";
  const membership = getOrgMembership(user, orgId);
  return membership?.role || null;
}

// ─────────────────────────────────────────────
// NEXT.JS MIDDLEWARE HELPERS
// ─────────────────────────────────────────────

/**
 * Create a permission guard for API routes
 * @param {string|string[]} permissions
 * @returns {Function} middleware-style check
 */
function requirePermission(permissions) {
  const perms = Array.isArray(permissions) ? permissions : [permissions];
  return (user) => {
    if (!user) return false;
    return perms.every((p) => can(user, p));
  };
}

module.exports = {
  PERMISSIONS,
  ROLE_PERMISSIONS,
  ROLE_HIERARCHY,
  hasPermission,
  can,
  assert,
  getPermissions,
  isAtLeast,
  getOrgMembership,
  getEffectiveRole,
  requirePermission,
};
