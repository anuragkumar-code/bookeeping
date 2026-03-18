/**
 * POST /api/portal/queries/[queryId]/respond
 * Client submits a response to a transaction query
 */

import { withAuth } from "@/lib/middleware/auth";
import { ok, forbidden, notFound, validationError, withErrorHandler } from "@/lib/shared/utils/api";
import * as txService from "@/modules/transaction/service";
import "@/modules/transaction/rbac";
import prisma from "@/services/db";
import { z } from "zod";

const respondSchema = z.object({
  responseText: z.string().min(1, "Response cannot be empty").max(2000, "Response too long"),
});

export const POST = withAuth(
  withErrorHandler(async function (request, { params }) {
    const { queryId } = params;
    const user = request.user;

    if (user.role !== "CLIENT" && user.role !== "SUPERADMIN") {
      return forbidden("Client portal access only");
    }

    const body   = await request.json();
    const parsed = respondSchema.safeParse(body);
    if (!parsed.success) return validationError(parsed.error.errors);

    // Resolve client membership
    const clientUser = await prisma.clientUser.findFirst({
      where: { userId: user.id },
    });
    if (!clientUser) return forbidden("Not associated with any client");

    const response = await txService.submitResponse({
      queryId,
      clientId:     clientUser.clientId,
      userId:       user.id,
      responseText: parsed.data.responseText,
    });
    if (!response) return notFound("Query not found or already answered");

    return ok(response);
  })
);
