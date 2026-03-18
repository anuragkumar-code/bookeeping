/**
 * GET  /api/organizations/[orgId]/transactions/[transactionId]/queries
 * POST /api/organizations/[orgId]/transactions/[transactionId]/queries
 */

import { withOrgAccess } from "@/lib/middleware/auth";
import { ok, created, forbidden, notFound, validationError, withErrorHandler } from "@/lib/shared/utils/api";
import { PERMISSIONS, can } from "@/services/rbac";
import * as txService from "@/modules/transaction/service";
import "@/modules/transaction/rbac";
import prisma from "@/services/db";
import { z } from "zod";

const querySchema = z.object({
  clientId: z.string().min(1, "clientId required"),
  question: z.string().min(5, "Question must be at least 5 characters"),
  context:  z.string().optional(),
});

export const GET = withOrgAccess(
  withErrorHandler(async function (request, { params }) {
    const { orgId, transactionId } = params;
    const { searchParams } = request.nextUrl;
    const clientId = searchParams.get("clientId");
    if (!clientId) return validationError([{ message: "clientId required" }]);

    const queries = await prisma.transactionQuery.findMany({
      where: {
        transactionId,
        transaction: { clientId, client: { organizationId: orgId }, deletedAt: null },
      },
      orderBy: { createdAt: "asc" },
      include: {
        createdBy: { select: { id: true, name: true } },
        responses: {
          orderBy: { createdAt: "asc" },
          include: {
            respondedBy: { select: { id: true, name: true, avatarUrl: true } },
          },
        },
      },
    });

    return ok(queries);
  })
);

export const POST = withOrgAccess(
  withErrorHandler(async function (request, { params }) {
    const { orgId, transactionId } = params;
    const user = request.user;

    const effectiveUser = { ...user, role: user.effectiveRole };
    if (!can(effectiveUser, PERMISSIONS.QUERY_CREATE)) {
      return forbidden("Permission denied");
    }

    const body   = await request.json();
    const parsed = querySchema.safeParse(body);
    if (!parsed.success) return validationError(parsed.error.errors);

    const { clientId, question, context } = parsed.data;

    const query = await txService.createQuery({
      transactionId,
      clientId,
      orgId,
      userId: user.id,
      question,
      context,
    });
    if (!query) return notFound("Transaction");

    return created(query);
  })
);
