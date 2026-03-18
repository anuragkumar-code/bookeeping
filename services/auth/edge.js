/**
 * Auth Edge — JWT operations safe for Next.js Edge Runtime
 *
 * This file MUST NOT import anything that uses Node.js built-ins:
 *   ✗ winston, bcryptjs, prisma, fs, crypto (Node), stream
 *   ✓ jose (Web Crypto), next/server
 *
 * Used by: middleware.js (Edge Runtime)
 */

import { SignJWT, jwtVerify } from "jose";

const COOKIE_NAME = process.env.COOKIE_NAME || "bkos_session";

function getSecret() {
  return new TextEncoder().encode(
    process.env.JWT_SECRET || "fallback-secret-change-in-production-min-32chars"
  );
}

/**
 * Verify a JWT token — Edge-safe
 * @param {string} token
 * @returns {Promise<object|null>} payload or null
 */
export async function verifyTokenEdge(token) {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return payload;
  } catch {
    return null;
  }
}

/**
 * Get session from a Next.js Request object — Edge-safe
 */
export async function getSessionEdge(request) {
  const token = request.cookies.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyTokenEdge(token);
}

export { COOKIE_NAME };
