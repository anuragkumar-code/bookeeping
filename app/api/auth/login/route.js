/**
 * POST /api/auth/login
 */

import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import prisma from "@/services/db";
import { createToken, setSessionCookie } from "@/services/auth";
import { createLogger } from "@/services/logger";
import { ok, unauthorized, validationError, withErrorHandler } from "@/lib/shared/utils/api";
import { z } from "zod";

const log = createLogger("api/auth/login");

const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export const POST = withErrorHandler(async function (request) {
  const body = await request.json();
  const parsed = loginSchema.safeParse(body);

  if (!parsed.success) {
    return validationError(parsed.error.errors);
  }

  const { email, password } = parsed.data;

  const user = await prisma.user.findUnique({
    where: { email: email.toLowerCase(), deletedAt: null },
    include: {
      orgMemberships: {
        where: { isActive: true },
        include: { organization: { select: { id: true, name: true, slug: true } } },
      },
    },
  });

  if (!user || !user.isActive) {
    return unauthorized("Invalid email or password");
  }

  const passwordMatch = await bcrypt.compare(password, user.passwordHash);
  if (!passwordMatch) {
    log.warn("Failed login attempt", { email });
    return unauthorized("Invalid email or password");
  }

  // Create session token
  const tokenPayload = {
    userId: user.id,
    role: user.role,
    email: user.email,
  };

  // Add primary org context if available
  if (user.orgMemberships.length > 0) {
    tokenPayload.orgSlug = user.orgMemberships[0].organization.slug;
  }

  const { token, expiresAt } = await createToken(tokenPayload);

  // Update last login
  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  log.info("User logged in", { userId: user.id, role: user.role });

  const response = ok({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatarUrl: user.avatarUrl,
      organizations: user.orgMemberships.map((m) => ({
        id: m.organization.id,
        name: m.organization.name,
        slug: m.organization.slug,
        role: m.role,
      })),
    },
  });

  await setSessionCookie(response, token, expiresAt);
  return response;
});
