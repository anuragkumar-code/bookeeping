/**
 * GET /api/organizations/[orgId]/documents
 * Lists documents across all clients in an organization
 */

import prisma from "@/services/db";
import { withOrgAccess } from "@/lib/middleware/auth";
import { ok, withErrorHandler, getPagination, paginatedResponse } from "@/lib/shared/utils/api";

export const GET = withOrgAccess(
  withErrorHandler(async function (request, { params }) {
    const { orgId } = params;
    const user = request.user;
    const { searchParams } = request.nextUrl;
    const { page, limit, skip } = getPagination(searchParams);
    const status = searchParams.get("status");

    // Build client filter (employees only see assigned clients)
    const isEmployee = user.effectiveRole === "EMPLOYEE";
    const clientFilter = isEmployee
      ? {
          client: {
            organizationId: orgId,
            deletedAt: null,
            clientUsers: { some: { userId: user.id } },
          },
        }
      : {
          client: { organizationId: orgId, deletedAt: null },
        };

    const where = {
      ...clientFilter,
      deletedAt: null,
      ...(status && { status }),
    };

    const [documents, total] = await Promise.all([
      prisma.document.findMany({
        where,
        skip,
        take: limit,
        orderBy: { uploadedAt: "desc" },
        include: {
          client: { select: { id: true, name: true } },
          uploadedBy: { select: { id: true, name: true, email: true, avatarUrl: true } },
          approvedBy: { select: { id: true, name: true } },
          documentRequest: {
            include: { documentType: { select: { name: true, category: true } } },
          },
        },
      }),
      prisma.document.count({ where }),
    ]);

    return ok(paginatedResponse(documents, total, page, limit));
  })
);
