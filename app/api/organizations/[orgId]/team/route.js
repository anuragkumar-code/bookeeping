/**
 * GET  /api/organizations/[orgId]/team       - List members
 * POST /api/organizations/[orgId]/team/invite - Invite member
 */

import prisma from "@/services/db";
import { withOrgAccess } from "@/lib/middleware/auth";
import { PERMISSIONS, can } from "@/services/rbac";
import { ok, created, forbidden, validationError, withErrorHandler } from "@/lib/shared/utils/api";
import { createLogger } from "@/services/logger";
import { z } from "zod";

const log = createLogger("api/team");

export const GET = withOrgAccess(
  withErrorHandler(async function (request, { params }) {
    const { orgId } = params;

    const members = await prisma.organizationMember.findMany({
      where: { organizationId: orgId, isActive: true },
      include: {
        user: {
          select: {
            id: true, name: true, email: true,
            avatarUrl: true, role: true, lastLoginAt: true,
            isActive: true, createdAt: true,
          },
        },
      },
      orderBy: { joinedAt: "asc" },
    });

    return ok(members);
  })
);

const inviteSchema = z.object({
  email: z.string().email("Valid email required"),
  role: z.enum(["ADMIN", "EMPLOYEE"]),
  name: z.string().min(1).optional(),
});

export const POST = withOrgAccess(
  withErrorHandler(async function (request, { params }) {
    const { orgId } = params;
    const user = request.user;
    const org = request.organization;

    const effectiveUser = { ...user, role: user.effectiveRole };
    if (!can(effectiveUser, PERMISSIONS.TEAM_INVITE)) {
      return forbidden("Permission denied");
    }

    const body = await request.json();
    const parsed = inviteSchema.safeParse(body);
    if (!parsed.success) return validationError(parsed.error.errors);

    const { email, role, name } = parsed.data;
    const normalizedEmail = email.toLowerCase();

    // Create invite token (expires in 7 days)
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const invite = await prisma.invite.create({
      data: {
        organizationId: orgId,
        invitedById: user.id,
        email: normalizedEmail,
        role,
        expiresAt,
        status: "PENDING",
      },
    });

    // TODO: Send invite email via email service
    // await sendInviteEmail({ to: normalizedEmail, name, org, invite, invitedBy: user });

    log.info("Team invite sent", { inviteId: invite.id, email: normalizedEmail, orgId, sentBy: user.id });

    return created({
      invite: {
        id: invite.id,
        email: invite.email,
        role: invite.role,
        token: invite.token,
        expiresAt: invite.expiresAt,
        status: invite.status,
      },
      message: `Invitation sent to ${normalizedEmail}`,
    });
  })
);
