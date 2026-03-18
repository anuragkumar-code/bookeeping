/**
 * GET /api/portal/checklists?clientId=xxx
 * Returns checklists for the authenticated client user
 */

import prisma from "@/services/db";
import { withAuth } from "@/lib/middleware/auth";
import { ok, forbidden, withErrorHandler, getPagination, paginatedResponse } from "@/lib/shared/utils/api";

export const GET = withAuth(
  withErrorHandler(async function (request) {
    const user = request.user;
    const { searchParams } = request.nextUrl;
    const clientId = searchParams.get("clientId");
    const { page, limit, skip } = getPagination(searchParams);

    // Verify this user belongs to the requested clientId
    if (user.role !== "SUPERADMIN") {
      const membership = await prisma.clientUser.findFirst({
        where: { userId: user.id, clientId },
      });
      if (!membership) return forbidden("Access denied to this client's data");
    }

    const where = {
      clientId,
      deletedAt: null,
      status: { not: "ARCHIVED" },
    };

    const [checklists, total] = await Promise.all([
      prisma.checklist.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ year: "desc" }, { month: "desc" }],
        include: {
          items: {
            orderBy: { order: "asc" },
            include: {
              documentType: { select: { id: true, name: true, category: true } },
              documentRequest: {
                select: {
                  id: true,
                  status: true,
                  isRequired: true,
                  rejectionReason: true,
                  dueDate: true,
                  documents: {
                    where: { deletedAt: null },
                    orderBy: { uploadedAt: "desc" },
                    take: 1,
                    select: {
                      id: true,
                      originalName: true,
                      uploadedAt: true,
                      status: true,
                    },
                  },
                },
              },
            },
          },
        },
      }),
      prisma.checklist.count({ where }),
    ]);

    return ok(paginatedResponse(checklists, total, page, limit));
  })
);
