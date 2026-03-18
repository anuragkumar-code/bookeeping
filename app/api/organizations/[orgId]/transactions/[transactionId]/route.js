/**
 * GET    /api/organizations/[orgId]/transactions/[transactionId]
 * PATCH  /api/organizations/[orgId]/transactions/[transactionId]
 * DELETE /api/organizations/[orgId]/transactions/[transactionId]
 */

import { withOrgAccess } from "@/lib/middleware/auth";
import { ok, notFound, forbidden, validationError, withErrorHandler } from "@/lib/shared/utils/api";
import { PERMISSIONS, can } from "@/services/rbac";
import * as txService from "@/modules/transaction/service";
import "@/modules/transaction/rbac";
import { z } from "zod";

const updateSchema = z.object({
  date:        z.string().datetime().optional(),
  amount:      z.number().optional(),
  description: z.string().min(1).optional(),
  reference:   z.string().optional().nullable(),
  category:    z.string().optional().nullable(),
  notes:       z.string().optional().nullable(),
  status:      z.enum(["CLEAR", "UNCLEAR", "RESOLVED"]).optional(),
});

export const GET = withOrgAccess(
  withErrorHandler(async function (request, { params }) {
    const { orgId, transactionId } = params;
    const { searchParams } = request.nextUrl;
    const clientId = searchParams.get("clientId");

    if (!clientId) return validationError([{ message: "clientId query param required" }]);

    const tx = await txService.getTransaction({ transactionId, clientId, orgId });
    if (!tx) return notFound("Transaction");

    return ok(tx);
  })
);

export const PATCH = withOrgAccess(
  withErrorHandler(async function (request, { params }) {
    const { orgId, transactionId } = params;
    const user = request.user;

    const effectiveUser = { ...user, role: user.effectiveRole };
    if (!can(effectiveUser, PERMISSIONS.TRANSACTION_UPDATE)) {
      return forbidden("Permission denied");
    }

    const body   = await request.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) return validationError(parsed.error.errors);

    const clientId = body.clientId;
    if (!clientId) return validationError([{ message: "clientId required in body" }]);

    const updated = await txService.updateTransaction({
      transactionId,
      clientId,
      orgId,
      data: parsed.data,
    });
    if (!updated) return notFound("Transaction");

    return ok(updated);
  })
);

export const DELETE = withOrgAccess(
  withErrorHandler(async function (request, { params }) {
    const { orgId, transactionId } = params;
    const user = request.user;

    const effectiveUser = { ...user, role: user.effectiveRole };
    if (!can(effectiveUser, PERMISSIONS.TRANSACTION_DELETE)) {
      return forbidden("Permission denied");
    }

    const { searchParams } = request.nextUrl;
    const clientId = searchParams.get("clientId");
    if (!clientId) return validationError([{ message: "clientId query param required" }]);

    const deleted = await txService.deleteTransaction({ transactionId, clientId, orgId });
    if (!deleted) return notFound("Transaction");

    return ok({ message: "Transaction deleted" });
  })
);
