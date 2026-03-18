/**
 * GET /api/portal/queries
 * Client portal: list all pending queries for this client user
 */

import { withAuth } from "@/lib/middleware/auth";
import { ok, forbidden, withErrorHandler } from "@/lib/shared/utils/api";
import * as txService from "@/modules/transaction/service";
import "@/modules/transaction/rbac";
import prisma from "@/services/db";

export const GET = withAuth(
  withErrorHandler(async function (request) {
    const user = request.user;

    if (user.role !== "CLIENT" && user.role !== "SUPERADMIN") {
      return forbidden("Client portal access only");
    }

    // Resolve the client this user belongs to
    const clientUser = await prisma.clientUser.findFirst({
      where: { userId: user.id },
    });
    if (!clientUser) return ok([]);

    const queries = await txService.listPendingQueries({
      clientId: clientUser.clientId,
      userId:   user.id,
    });

    return ok(queries);
  })
);
