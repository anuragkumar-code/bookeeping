/**
 * GET  /api/invites/[token]   — Preview invite info
 * POST /api/invites/[token]   — Accept invite (creates account if needed)
 */

import prisma from "@/services/db";
import bcrypt from "bcryptjs";
import { createToken, setSessionCookie } from "@/services/auth";
import { ok, notFound, error, validationError, withErrorHandler } from "@/lib/shared/utils/api";
import { createLogger } from "@/services/logger";
import { z } from "zod";

const log = createLogger("api/invites");

const acceptSchema = z.object({
  name:     z.string().min(2, "Name required"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

async function getValidInvite(token) {
  const invite = await prisma.invite.findUnique({
    where: { token },
    include: {
      organization: { select: { id: true, name: true, slug: true } },
      invitedBy:    { select: { id: true, name: true } },
    },
  });

  if (!invite)                            return { invite: null, err: "Invite not found" };
  if (invite.status !== "PENDING")        return { invite: null, err: "This invite has already been used or revoked" };
  if (new Date(invite.expiresAt) < new Date()) return { invite: null, err: "This invite has expired" };

  return { invite, err: null };
}

export const GET = withErrorHandler(async function (request, { params }) {
  const { token } = params;
  const { invite, err } = await getValidInvite(token);
  if (err) return error(err, 400);

  return ok({
    email:        invite.email,
    role:         invite.role,
    organization: invite.organization,
    invitedBy:    invite.invitedBy,
    expiresAt:    invite.expiresAt,
  });
});

export const POST = withErrorHandler(async function (request, { params }) {
  const { token } = params;
  const { invite, err } = await getValidInvite(token);
  if (err) return error(err, 400);

  const body = await request.json();
  const parsed = acceptSchema.safeParse(body);
  if (!parsed.success) return validationError(parsed.error.errors);

  const { name, password } = parsed.data;
  const passwordHash = await bcrypt.hash(password, 12);

  // Check if user already exists
  let user = await prisma.user.findUnique({ where: { email: invite.email } });

  if (user) {
    // Existing user — just add to org
    await prisma.organizationMember.upsert({
      where: {
        organizationId_userId: {
          organizationId: invite.organization.id,
          userId: user.id,
        },
      },
      update: { isActive: true, role: invite.role },
      create: {
        organizationId: invite.organization.id,
        userId:         user.id,
        role:           invite.role,
        isActive:       true,
      },
    });
  } else {
    // New user — create account and membership
    user = await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          name,
          email:        invite.email,
          passwordHash,
          role:         invite.role,
          isActive:     true,
          emailVerified: false,
        },
      });
      await tx.organizationMember.create({
        data: {
          organizationId: invite.organization.id,
          userId:         newUser.id,
          role:           invite.role,
          isActive:       true,
        },
      });
      return newUser;
    });
  }

  // Mark invite as accepted
  await prisma.invite.update({
    where: { id: invite.id },
    data:  { status: "ACCEPTED", acceptedAt: new Date() },
  });

  // Create session
  const { token: sessionToken, expiresAt } = await createToken({
    userId:  user.id,
    role:    user.role,
    email:   user.email,
    orgSlug: invite.organization.slug,
  });

  log.info("Invite accepted", {
    inviteId: invite.id,
    userId:   user.id,
    orgId:    invite.organization.id,
  });

  const response = ok({
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
    organization: invite.organization,
  });

  await setSessionCookie(response, sessionToken, expiresAt);
  return response;
});
