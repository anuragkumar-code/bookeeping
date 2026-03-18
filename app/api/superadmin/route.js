/**
 * SuperAdmin API Routes
 * GET /api/superadmin/overview  - Platform stats
 * GET /api/superadmin/orgs      - All organizations
 * GET /api/superadmin/users     - All users
 */

import prisma from "@/services/db";
import { withSuperAdmin } from "@/lib/middleware/auth";
import { ok, withErrorHandler, getPagination, paginatedResponse } from "@/lib/shared/utils/api";
import { createLogger } from "@/services/logger";

const log = createLogger("api/superadmin");

export const GET = withSuperAdmin(
  withErrorHandler(async function (request) {
    const { searchParams } = request.nextUrl;
    const endpoint = searchParams.get("endpoint") || "overview";

    if (endpoint === "overview") {
      const [
        totalOrgs,
        activeOrgs,
        totalUsers,
        totalClients,
        totalDocuments,
        recentOrgs,
      ] = await Promise.all([
        prisma.organization.count({ where: { deletedAt: null } }),
        prisma.organization.count({ where: { deletedAt: null, isActive: true } }),
        prisma.user.count({ where: { deletedAt: null, role: { not: "SUPERADMIN" } } }),
        prisma.client.count({ where: { deletedAt: null } }),
        prisma.document.count({ where: { deletedAt: null } }),
        prisma.organization.findMany({
          where: { deletedAt: null },
          orderBy: { createdAt: "desc" },
          take: 5,
          include: {
            _count: { select: { members: true, clients: true } },
          },
        }),
      ]);

      return ok({
        stats: { totalOrgs, activeOrgs, totalUsers, totalClients, totalDocuments },
        recentOrgs,
      });
    }

    if (endpoint === "orgs") {
      const { page, limit, skip } = getPagination(searchParams);
      const search = searchParams.get("search") || "";

      const where = {
        deletedAt: null,
        ...(search && {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { slug: { contains: search, mode: "insensitive" } },
          ],
        }),
      };

      const [orgs, total] = await Promise.all([
        prisma.organization.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: "desc" },
          include: {
            _count: { select: { members: true, clients: true, checklists: true } },
            members: {
              where: { role: "OWNER", isActive: true },
              include: { user: { select: { id: true, name: true, email: true } } },
              take: 1,
            },
          },
        }),
        prisma.organization.count({ where }),
      ]);

      return ok(paginatedResponse(orgs, total, page, limit));
    }

    if (endpoint === "users") {
      const { page, limit, skip } = getPagination(searchParams);
      const search = searchParams.get("search") || "";
      const role = searchParams.get("role");

      const where = {
        deletedAt: null,
        ...(role && { role }),
        ...(search && {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { email: { contains: search, mode: "insensitive" } },
          ],
        }),
      };

      const [users, total] = await Promise.all([
        prisma.user.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: "desc" },
          select: {
            id: true, name: true, email: true, role: true,
            isActive: true, emailVerified: true, lastLoginAt: true, createdAt: true,
            _count: { select: { orgMemberships: true } },
          },
        }),
        prisma.user.count({ where }),
      ]);

      return ok(paginatedResponse(users, total, page, limit));
    }

    return ok({ message: "SuperAdmin API" });
  })
);
