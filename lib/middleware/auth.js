/**
 * Auth Middleware
 * Validates JWT session and enriches request with user context
 */

const { getSession } = require("../../services/auth");
const prisma = require("../../services/db");
const { unauthorized, forbidden } = require("../shared/utils/api");
const { getEffectiveRole, can } = require("../../services/rbac");
const { createLogger } = require("../../services/logger");

const log = createLogger("auth-middleware");

/**
 * Load full user with org memberships from session
 */
async function loadUserFromSession(session) {
  if (!session?.userId) return null;

  const user = await prisma.user.findUnique({
    where: { id: session.userId, isActive: true, deletedAt: null },
    include: {
      orgMemberships: {
        where: { isActive: true },
        include: { organization: true },
      },
    },
  });

  return user;
}

/**
 * withAuth — wraps a handler, injects user into request.user
 * Optionally requires a specific permission or role
 *
 * @param {Function} handler
 * @param {object} options
 * @param {string} [options.permission] - Required permission
 * @param {string} [options.minRole] - Minimum role level
 * @param {boolean} [options.orgRequired] - Must belong to an organization
 */
function withAuth(handler, options = {}) {
  return async function (request, context) {
    try {
      const session = await getSession(request);

      if (!session) {
        return unauthorized("Please log in to continue");
      }

      const user = await loadUserFromSession(session);

      if (!user) {
        return unauthorized("Session invalid or user not found");
      }

      // Attach user to request
      request.user = user;

      // Resolve organization context from URL or header
      const orgSlug =
        request.nextUrl?.searchParams.get("orgSlug") ||
        request.headers.get("x-org-slug") ||
        session.orgSlug;

      if (orgSlug) {
        const org = await prisma.organization.findUnique({
          where: { slug: orgSlug, deletedAt: null },
        });

        if (org) {
          request.organization = org;
          // Set effective role for this org
          request.user.effectiveRole = getEffectiveRole(user, org.id);
        }
      } else {
        request.user.effectiveRole = user.role;
      }

      // Check permission if required
      if (options.permission) {
        const userForPerm = {
          ...user,
          role: request.user.effectiveRole || user.role,
        };
        if (!can(userForPerm, options.permission)) {
          log.warn("Permission denied", {
            userId: user.id,
            required: options.permission,
            userRole: userForPerm.role,
          });
          return forbidden("You don't have permission to perform this action");
        }
      }

      return handler(request, context);
    } catch (err) {
      log.error("Auth middleware error", { error: err.message });
      return unauthorized("Authentication failed");
    }
  };
}

/**
 * withSuperAdmin — only allows SUPERADMIN role
 */
function withSuperAdmin(handler) {
  return withAuth(
    async function (request, context) {
      if (request.user.role !== "SUPERADMIN") {
        return forbidden("SuperAdmin access required");
      }
      return handler(request, context);
    }
  );
}

/**
 * withOrgAccess — ensures user belongs to the org in context
 */
function withOrgAccess(handler, options = {}) {
  return withAuth(async function (request, context) {
    const { orgId } = context?.params || {};

    if (!orgId && !request.organization?.id) {
      return forbidden("Organization context required");
    }

    const targetOrgId = orgId || request.organization?.id;

    // SuperAdmin can access any org
    if (request.user.role === "SUPERADMIN") {
      if (!request.organization && targetOrgId) {
        request.organization = await prisma.organization.findUnique({
          where: { id: targetOrgId },
        });
      }
      return handler(request, context);
    }

    // Check org membership
    const membership = request.user.orgMemberships?.find(
      (m) => m.organizationId === targetOrgId && m.isActive
    );

    if (!membership) {
      return forbidden("You are not a member of this organization");
    }

    request.user.effectiveRole = membership.role;
    if (!request.organization) {
      request.organization = membership.organization;
    }

    return handler(request, context);
  }, options);
}

module.exports = { withAuth, withSuperAdmin, withOrgAccess, loadUserFromSession };
