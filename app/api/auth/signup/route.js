/**
 * POST /api/auth/signup
 */

import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import prisma from "@/services/db";
import { createToken, setSessionCookie } from "@/services/auth";
import { createLogger } from "@/services/logger";
import { created, error, validationError, withErrorHandler } from "@/lib/shared/utils/api";
import { z } from "zod";

const log = createLogger("api/auth/signup");

const signupSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
  organizationName: z.string().min(2, "Organization name required").optional(),
});

export const POST = withErrorHandler(async function (request) {
  const body = await request.json();
  const parsed = signupSchema.safeParse(body);

  if (!parsed.success) {
    return validationError(parsed.error.errors);
  }

  const { name, email, password, organizationName } = parsed.data;
  const normalizedEmail = email.toLowerCase();

  // Check existing user
  const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } });
  if (existing) {
    return error("An account with this email already exists", 409);
  }

  const passwordHash = await bcrypt.hash(password, 12);

  let user;
  let org;

  if (organizationName) {
    // Create org + owner in transaction
    const slug = organizationName
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      + "-" + Date.now().toString(36);

    const result = await prisma.$transaction(async (tx) => {
      const newUser = await tx.user.create({
        data: {
          name,
          email: normalizedEmail,
          passwordHash,
          role: "OWNER",
          emailVerified: false,
        },
      });

      const newOrg = await tx.organization.create({
        data: {
          name: organizationName,
          slug,
          members: {
            create: {
              userId: newUser.id,
              role: "OWNER",
              isActive: true,
            },
          },
        },
      });

      return { newUser, newOrg };
    });

    user = result.newUser;
    org = result.newOrg;
  } else {
    user = await prisma.user.create({
      data: {
        name,
        email: normalizedEmail,
        passwordHash,
        role: "EMPLOYEE",
      },
    });
  }

  const tokenPayload = {
    userId: user.id,
    role: user.role,
    email: user.email,
    ...(org && { orgSlug: org.slug }),
  };

  const { token, expiresAt } = await createToken(tokenPayload);

  log.info("New user registered", { userId: user.id, role: user.role });

  const response = created({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
    organization: org ? { id: org.id, name: org.name, slug: org.slug } : null,
  });

  await setSessionCookie(response, token, expiresAt);
  return response;
});
