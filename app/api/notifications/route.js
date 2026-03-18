/**
 * GET   /api/notifications       - List user notifications
 * PATCH /api/notifications/[id]  - Mark as read
 * POST  /api/notifications/read-all - Mark all read
 */

import prisma from "@/services/db";
import { withAuth } from "@/lib/middleware/auth";
import { ok, withErrorHandler, getPagination } from "@/lib/shared/utils/api";

export const GET = withAuth(
  withErrorHandler(async function (request) {
    const user = request.user;
    const { searchParams } = request.nextUrl;
    const { limit, skip } = getPagination(searchParams);
    const unreadOnly = searchParams.get("unread") === "true";

    const where = {
      userId: user.id,
      ...(unreadOnly && { isRead: false }),
    };

    const [notifications, total, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          client: { select: { id: true, name: true } },
        },
      }),
      prisma.notification.count({ where }),
      prisma.notification.count({ where: { userId: user.id, isRead: false } }),
    ]);

    return ok({ notifications, total, unreadCount });
  })
);

export const POST = withAuth(
  withErrorHandler(async function (request) {
    const user = request.user;
    const body = await request.json();

    if (body.action === "read-all") {
      await prisma.notification.updateMany({
        where: { userId: user.id, isRead: false },
        data: { isRead: true, readAt: new Date() },
      });
      return ok({ message: "All notifications marked as read" });
    }

    return ok({ message: "Unknown action" });
  })
);
