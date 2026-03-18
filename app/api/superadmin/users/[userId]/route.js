/**
 * PATCH /api/superadmin/users/[userId]
 * Activate / suspend a user
 */

import prisma from "@/services/db";
import { withSuperAdmin } from "@/lib/middleware/auth";
import { ok, notFound, forbidden, withErrorHandler } from "@/lib/shared/utils/api";
import { createLogger } from "@/services/logger";

const log = createLogger("api/superadmin/users");

export const PATCH = withSuperAdmin(
  withErrorHandler(async function (request, { params }) {
    const { userId } = params;
    const body = await request.json();

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return notFound("User");
    if (user.role === "SUPERADMIN") return forbidden("Cannot modify another SuperAdmin");

    const updated = await prisma.user.update({
      where: { id: userId },
      data: { isActive: body.isActive },
      select: {
        id: true, name: true, email: true,
        role: true, isActive: true,
      },
    });

    log.info("User toggled by superadmin", { userId, isActive: body.isActive, by: request.user.id });
    return ok(updated);
  })
);
