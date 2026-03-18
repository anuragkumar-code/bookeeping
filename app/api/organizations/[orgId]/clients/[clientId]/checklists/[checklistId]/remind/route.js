/**
 * POST /api/organizations/[orgId]/clients/[clientId]/checklists/[checklistId]/remind
 * Manually trigger document reminders for a checklist
 */

import prisma from "@/services/db";
import { withOrgAccess } from "@/lib/middleware/auth";
import { ok, notFound, forbidden, withErrorHandler } from "@/lib/shared/utils/api";
import { sendMissingDocumentReminders } from "@/services/notification";
import { PERMISSIONS, can } from "@/services/rbac";

export const POST = withOrgAccess(
  withErrorHandler(async function (request, { params }) {
    const { orgId, clientId, checklistId } = params;
    const user = request.user;

    const effectiveUser = { ...user, role: user.effectiveRole };
    if (!can(effectiveUser, PERMISSIONS.NOTIFICATION_SEND)) {
      return forbidden("Permission denied");
    }

    // Verify the checklist belongs to this org/client
    const checklist = await prisma.checklist.findFirst({
      where: { id: checklistId, clientId, organizationId: orgId, deletedAt: null },
    });
    if (!checklist) return notFound("Checklist");

    const result = await sendMissingDocumentReminders({ checklistId });

    return ok({
      message: `Reminders sent to ${result?.sent || 0} recipients`,
      missingCount: result?.missingCount || 0,
    });
  })
);
