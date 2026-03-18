/**
 * POST /api/organizations/[orgId]/transactions/[transactionId]/queries/[queryId]/close
 * Bookkeeper closes/resolves a query
 */

import { withOrgAccess } from "@/lib/middleware/auth";
import { ok, notFound, forbidden, withErrorHandler } from "@/lib/shared/utils/api";
import { PERMISSIONS, can } from "@/services/rbac";
import * as txService from "@/modules/transaction/service";
import "@/modules/transaction/rbac";

export const POST = withOrgAccess(
  withErrorHandler(async function (request, { params }) {
    const { orgId, transactionId, queryId } = params;
    const user = request.user;

    const effectiveUser = { ...user, role: user.effectiveRole };
    if (!can(effectiveUser, PERMISSIONS.QUERY_CLOSE)) {
      return forbidden("Permission denied");
    }

    const closed = await txService.closeQuery({ queryId, transactionId, orgId, userId: user.id });
    if (!closed) return notFound("Query");

    return ok({ message: "Query closed", query: closed });
  })
);
