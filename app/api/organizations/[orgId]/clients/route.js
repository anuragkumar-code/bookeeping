/**
 * GET  /api/organizations/[orgId]/clients  - List clients
 * POST /api/organizations/[orgId]/clients  - Create client
 */

import prisma from "@/services/db";
import { withOrgAccess } from "@/lib/middleware/auth";
import { PERMISSIONS, can } from "@/services/rbac";
import { ok, created, forbidden, validationError, withErrorHandler, getPagination, paginatedResponse } from "@/lib/shared/utils/api";
import { createLogger } from "@/services/logger";
import { z } from "zod";

const log = createLogger("api/clients");

const createClientSchema = z.object({
  name: z.string().min(1, "Client name is required"),
  email: z.string().email("Valid email required"),
  phone: z.string().optional(),
  company: z.string().optional(),
  address: z.string().optional(),
  notes: z.string().optional(),
  assignedUserIds: z.array(z.string()).optional(),
});

export const GET = withOrgAccess(
  withErrorHandler(async function (request, { params }) {
    const user = request.user;
    const org = request.organization;
    const { searchParams } = request.nextUrl;
    const { page, limit, skip } = getPagination(searchParams);
    const search = searchParams.get("search") || "";
    const status = searchParams.get("status"); // "active" | "inactive"

    // Employees only see assigned clients
    const isEmployee = user.effectiveRole === "EMPLOYEE";

    const where = {
      organizationId: org.id,
      deletedAt: null,
      ...(status === "active" && { isActive: true }),
      ...(status === "inactive" && { isActive: false }),
      ...(search && {
        OR: [
          { name: { contains: search, mode: "insensitive" } },
          { email: { contains: search, mode: "insensitive" } },
          { company: { contains: search, mode: "insensitive" } },
        ],
      }),
      ...(isEmployee && {
        clientUsers: {
          some: { userId: user.id },
        },
      }),
    };

    const [clients, total] = await Promise.all([
      prisma.client.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          clientUsers: {
            include: {
              user: { select: { id: true, name: true, email: true, avatarUrl: true } },
            },
          },
          _count: {
            select: { checklists: true, documents: true },
          },
        },
      }),
      prisma.client.count({ where }),
    ]);

    return ok(paginatedResponse(clients, total, page, limit));
  })
);

export const POST = withOrgAccess(
  withErrorHandler(async function (request, { params }) {
    const user = request.user;
    const org = request.organization;

    const effectiveUser = { ...user, role: user.effectiveRole };
    if (!can(effectiveUser, PERMISSIONS.CLIENT_CREATE)) {
      return forbidden("You don't have permission to create clients");
    }

    const body = await request.json();
    const parsed = createClientSchema.safeParse(body);
    if (!parsed.success) return validationError(parsed.error.errors);

    const { name, email, phone, company, address, notes, assignedUserIds = [] } = parsed.data;

    const client = await prisma.client.create({
      data: {
        organizationId: org.id,
        name,
        email,
        phone,
        company,
        address,
        notes,
        isActive: true,
        clientUsers: {
          create: assignedUserIds.map((userId) => ({ userId })),
        },
      },
      include: {
        clientUsers: {
          include: {
            user: { select: { id: true, name: true, email: true } },
          },
        },
      },
    });

    log.info("Client created", { clientId: client.id, orgId: org.id, createdBy: user.id });

    return created(client);
  })
);
