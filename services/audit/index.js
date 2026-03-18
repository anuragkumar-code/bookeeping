/**
 * Audit Log Service
 * Records all significant actions for compliance and debugging
 */

const prisma = require("../db");
const { createLogger } = require("../logger");
const log = createLogger("audit");

/**
 * Record an audit event
 *
 * @param {object} opts
 * @param {string} opts.action      - e.g. "client.created", "document.approved"
 * @param {string} opts.resource    - e.g. "client", "document"
 * @param {string} [opts.resourceId]
 * @param {string} [opts.userId]
 * @param {string} [opts.orgId]
 * @param {object} [opts.metadata]
 * @param {string} [opts.ipAddress]
 */
async function record({ action, resource, resourceId, userId, orgId, metadata = {}, ipAddress }) {
  try {
    await prisma.auditLog.create({
      data: {
        action,
        resource,
        resourceId,
        userId:         userId || null,
        organizationId: orgId  || null,
        metadata,
        ipAddress:      ipAddress || null,
      },
    });
    log.info("Audit", { action, resource, resourceId, userId, orgId });
  } catch (err) {
    // Audit log failures should never break the main flow
    log.error("Audit log write failed", { action, error: err.message });
  }
}

// Shorthand constants for common actions
const ACTIONS = {
  // Auth
  USER_LOGIN:          "user.login",
  USER_LOGOUT:         "user.logout",
  USER_SIGNUP:         "user.signup",
  // Org
  ORG_CREATED:         "org.created",
  ORG_UPDATED:         "org.updated",
  ORG_DELETED:         "org.deleted",
  // Clients
  CLIENT_CREATED:      "client.created",
  CLIENT_UPDATED:      "client.updated",
  CLIENT_DELETED:      "client.deleted",
  // Team
  MEMBER_INVITED:      "team.invited",
  MEMBER_REMOVED:      "team.removed",
  INVITE_ACCEPTED:     "invite.accepted",
  // Checklists
  CHECKLIST_CREATED:   "checklist.created",
  CHECKLIST_UPDATED:   "checklist.updated",
  // Documents
  DOC_UPLOADED:        "document.uploaded",
  DOC_APPROVED:        "document.approved",
  DOC_REJECTED:        "document.rejected",
  DOC_DELETED:         "document.deleted",
  // Reminders
  REMINDER_SENT:       "reminder.sent",
  // SuperAdmin
  SA_ORG_TOGGLED:      "superadmin.org.toggled",
  SA_USER_TOGGLED:     "superadmin.user.toggled",
};

module.exports = { record, ACTIONS };
