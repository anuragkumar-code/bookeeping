/**
 * GET    /api/organizations/[orgId]/clients/[clientId]
 * PATCH  /api/organizations/[orgId]/clients/[clientId]
 * DELETE /api/organizations/[orgId]/clients/[clientId]
 */

import prisma from "@/services/db";
import { withOrgAccess } from "@/lib/middleware/auth";
import { PERMISSIONS, can } from "@/services/rbac";
import { ok, notFound, forbidden, validationError, withErrorHandler } from "@/lib/shared/utils/api";
import { createLogger } from "@/services/logger";
import { z } from "zod";

const log = createLogger("api/clients/[id]");

const updateClientSchema = z.object({
  name: z.string().min(1).optional(),
  email: z.string().email().optional(),
  phone: z.string().optional().nullable(),
  company: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  isActive: z.boolean().optional(),
});

async function getClientWithAccess(orgId, clientId, userId, effectiveRole) {
  const client = await prisma.client.findFirst({
    where: { id: clientId, organizationId: orgId, deletedAt: null },
    include: {
      clientUsers: {
        include: {
          user: { select: { id: true, name: true, email: true, avatarUrl: true, role: true } },
        },
      },
      checklists: {
        where: { deletedAt: null },
        orderBy: { createdAt: "desc" },
        take: 5,
      },
      _count: {
        select: { documents: true, checklists: true },
      },
    },
  });

  if (!client) return null;

  // Employees can only see assigned clients
  if (effectiveRole === "EMPLOYEE") {
    const isAssigned = client.clientUsers.some((cu) => cu.userId === userId);
    if (!isAssigned) return null;
  }

  return client;
}

export const GET = withOrgAccess(
  withErrorHandler(async function (request, { params }) {
    const { orgId, clientId } = params;
    const user = request.user;

    const client = await getClientWithAccess(orgId, clientId, user.id, user.effectiveRole);
    if (!client) return notFound("Client");

    return ok(client);
  })
);

export const PATCH = withOrgAccess(
  withErrorHandler(async function (request, { params }) {
    const { orgId, clientId } = params;
    const user = request.user;

    const effectiveUser = { ...user, role: user.effectiveRole };
    if (!can(effectiveUser, PERMISSIONS.CLIENT_UPDATE)) {
      return forbidden("Permission denied");
    }

    const client = await getClientWithAccess(orgId, clientId, user.id, user.effectiveRole);
    if (!client) return notFound("Client");

    const body = await request.json();
    const parsed = updateClientSchema.safeParse(body);
    if (!parsed.success) return validationError(parsed.error.errors);

    const updated = await prisma.client.update({
      where: { id: clientId },
      data: parsed.data,
      include: {
        clientUsers: {
          include: { user: { select: { id: true, name: true, email: true } } },
        },
      },
    });

    log.info("Client updated", { clientId, updatedBy: user.id });
    return ok(updated);
  })
);

export const DELETE = withOrgAccess(
  withErrorHandler(async function (request, { params }) {
    const { orgId, clientId } = params;
    const user = request.user;

    const effectiveUser = { ...user, role: user.effectiveRole };
    if (!can(effectiveUser, PERMISSIONS.CLIENT_DELETE)) {
      return forbidden("Permission denied");
    }

    const client = await prisma.client.findFirst({
      where: { id: clientId, organizationId: orgId, deletedAt: null },
    });
    if (!client) return notFound("Client");

    // Soft delete
    await prisma.client.update({
      where: { id: clientId },
      data: { deletedAt: new Date(), isActive: false },
    });

    log.info("Client deleted (soft)", { clientId, deletedBy: user.id });
    return ok({ message: "Client deleted successfully" });
  })
);
