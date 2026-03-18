/**
 * GET /api/portal/me
 * Returns the client context for the logged-in CLIENT user
 */

import prisma from "@/services/db";
import { withAuth } from "@/lib/middleware/auth";
import { ok, forbidden, notFound, withErrorHandler } from "@/lib/shared/utils/api";

export const GET = withAuth(
  withErrorHandler(async function (request) {
    const user = request.user;

    if (user.role !== "CLIENT" && user.role !== "SUPERADMIN") {
      return forbidden("Client portal access only");
    }

    const clientUser = await prisma.clientUser.findFirst({
      where: { userId: user.id },
      include: {
        client: {
          select: {
            id: true,
            name: true,
            organizationId: true,
            organization: { select: { id: true, name: true, slug: true } },
          },
        },
      },
    });

    if (!clientUser) return notFound("Client profile");

    return ok({
      clientId: clientUser.clientId,
      organizationId: clientUser.client.organizationId,
      client: clientUser.client,
      isPrimary: clientUser.isPrimary,
    });
  })
);
