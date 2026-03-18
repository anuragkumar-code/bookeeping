/**
 * GET /api/auth/me
 */

import { withAuth } from "@/lib/middleware/auth";
import { ok } from "@/lib/shared/utils/api";

export const GET = withAuth(async function (request) {
  const user = request.user;

  return ok({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatarUrl: user.avatarUrl,
    emailVerified: user.emailVerified,
    organizations: user.orgMemberships.map((m) => ({
      id: m.organization.id,
      name: m.organization.name,
      slug: m.organization.slug,
      role: m.role,
    })),
  });
});
