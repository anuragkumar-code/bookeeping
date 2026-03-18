/**
 * POST /api/auth/logout
 */

import { clearSessionCookie } from "@/services/auth";
import { ok } from "@/lib/shared/utils/api";

export async function POST(request) {
  const response = ok({ message: "Logged out successfully" });
  clearSessionCookie(response);
  return response;
}
