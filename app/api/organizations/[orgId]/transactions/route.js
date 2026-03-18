/**
 * GET  /api/organizations/[orgId]/transactions?clientId=&status=&search=&page=
 * POST /api/organizations/[orgId]/transactions
 */

import { withOrgAccess } from "@/lib/middleware/auth";
import { ok, created, validationError, forbidden, withErrorHandler } from "@/lib/shared/utils/api";
import { createLogger } from "@/services/logger";
import * as txService from "@/modules/transaction/service";
import "@/modules/transaction/rbac"; // register transaction permissions
import { PERMISSIONS, can } from "@/services/rbac";
import { z } from "zod";

const log = createLogger("api/transactions");

const createSchema = z.object({
  clientId:    z.string().min(1, "clientId required"),
  date:        z.string().datetime({ message: "Valid ISO date required" }),
  amount:      z.number({ invalid_type_error: "Amount must be a number" }),
  description: z.string().min(1, "Description required"),
  reference:   z.string().optional(),
  category:    z.string().optional(),
  source:      z.enum(["MANUAL", "IMPORT", "QUICKBOOKS", "STRIPE", "BANK_FEED"]).default("MANUAL"),
  notes:       z.string().optional(),
});

export const GET = withOrgAccess(
  withErrorHandler(async function (request, { params }) {
    const { orgId } = params;
    const { searchParams } = request.nextUrl;
    const clientId = searchParams.get("clientId");
    const status   = searchParams.get("status") || "ALL";
    const search   = searchParams.get("search")  || "";
    const page     = Math.max(1, parseInt(searchParams.get("page") || "1"));
    const limit    = Math.min(50, parseInt(searchParams.get("limit") || "20"));

    if (!clientId) return validationError([{ message: "clientId query param is required" }]);

    const result = await txService.listTransactions({ clientId, orgId, status, search, page, limit });
    const stats  = await txService.getTransactionStats({ clientId, orgId });

    return ok({ ...result, stats });
  })
);

export const POST = withOrgAccess(
  withErrorHandler(async function (request, { params }) {
    const { orgId } = params;
    const user = request.user;

    const effectiveUser = { ...user, role: user.effectiveRole };
    if (!can(effectiveUser, PERMISSIONS.TRANSACTION_CREATE)) {
      return forbidden("Permission denied: cannot create transactions");
    }

    const body   = await request.json();
    const parsed = createSchema.safeParse(body);
    if (!parsed.success) return validationError(parsed.error.errors);

    const { clientId, ...data } = parsed.data;

    const tx = await txService.createTransaction({ clientId, orgId, userId: user.id, data });
    log.info("Transaction created via API", { txId: tx.id, orgId, userId: user.id });

    return created(tx);
  })
);
