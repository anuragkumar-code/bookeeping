/**
 * PATCH /api/superadmin/orgs/[orgId]
 * Toggle org active status
 */

import prisma from "@/services/db";
import { withSuperAdmin } from "@/lib/middleware/auth";
import { ok, notFound, withErrorHandler } from "@/lib/shared/utils/api";
import { createLogger } from "@/services/logger";

const log = createLogger("api/superadmin/orgs");

export const PATCH = withSuperAdmin(
  withErrorHandler(async function (request, { params }) {
    const { orgId } = params;
    const body = await request.json();

    const org = await prisma.organization.findUnique({ where: { id: orgId } });
    if (!org) return notFound("Organization");

    const updated = await prisma.organization.update({
      where: { id: orgId },
      data: { isActive: body.isActive },
    });

    log.info("Org toggled by superadmin", { orgId, isActive: body.isActive, by: request.user.id });
    return ok(updated);
  })
);
