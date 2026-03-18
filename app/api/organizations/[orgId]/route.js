/**
 * GET   /api/organizations/[orgId]
 * PATCH /api/organizations/[orgId]
 */

import prisma from "@/services/db";
import { withOrgAccess } from "@/lib/middleware/auth";
import { ok, notFound, forbidden, validationError, withErrorHandler } from "@/lib/shared/utils/api";
import { PERMISSIONS, can } from "@/services/rbac";
import { z } from "zod";

const updateOrgSchema = z.object({
  name:    z.string().min(1).optional(),
  website: z.string().url().optional().nullable(),
  phone:   z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  logoUrl: z.string().url().optional().nullable(),
  settings: z.record(z.unknown()).optional(),
});

export const GET = withOrgAccess(
  withErrorHandler(async function (request, { params }) {
    const { orgId } = params;
    const org = await prisma.organization.findUnique({
      where: { id: orgId, deletedAt: null },
      include: {
        _count: { select: { members: true, clients: true, checklists: true } },
      },
    });
    if (!org) return notFound("Organization");
    return ok(org);
  })
);

export const PATCH = withOrgAccess(
  withErrorHandler(async function (request, { params }) {
    const { orgId } = params;
    const user = request.user;

    const effectiveUser = { ...user, role: user.effectiveRole };
    if (!can(effectiveUser, PERMISSIONS.ORG_UPDATE)) {
      return forbidden("Only owners and admins can update organization settings");
    }

    const body = await request.json();
    const parsed = updateOrgSchema.safeParse(body);
    if (!parsed.success) return validationError(parsed.error.errors);

    const updated = await prisma.organization.update({
      where: { id: orgId },
      data:  parsed.data,
    });

    return ok(updated);
  })
);
