/**
 * POST /api/organizations/[orgId]/transactions/[transactionId]/flag
 * Flag a transaction as unclear and create an initial query
 */

import { withOrgAccess } from "@/lib/middleware/auth";
import { ok, notFound, forbidden, validationError, withErrorHandler } from "@/lib/shared/utils/api";
import { PERMISSIONS, can } from "@/services/rbac";
import * as txService from "@/modules/transaction/service";
import "@/modules/transaction/rbac";
import { z } from "zod";

const flagSchema = z.object({
  clientId: z.string().min(1, "clientId required"),
  question: z.string().min(5, "Question must be at least 5 characters"),
  context:  z.string().optional(),
});

export const POST = withOrgAccess(
  withErrorHandler(async function (request, { params }) {
    const { orgId, transactionId } = params;
    const user = request.user;

    const effectiveUser = { ...user, role: user.effectiveRole };
    if (!can(effectiveUser, PERMISSIONS.TRANSACTION_FLAG)) {
      return forbidden("Permission denied: cannot flag transactions");
    }

    const body   = await request.json();
    const parsed = flagSchema.safeParse(body);
    if (!parsed.success) return validationError(parsed.error.errors);

    const { clientId, question, context } = parsed.data;

    const result = await txService.flagTransaction({
      transactionId,
      clientId,
      orgId,
      userId: user.id,
      question,
      context,
    });
    if (!result) return notFound("Transaction");

    return ok(result);
  })
);
