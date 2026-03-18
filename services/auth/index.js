/**
 * Auth Service — Node.js runtime only
 *
 * For Edge Runtime JWT verification use: services/auth/edge.js
 * This file uses Node-only deps (winston via logger) — never import in middleware.js.
 */

const { SignJWT, jwtVerify } = require("jose");

const COOKIE_NAME = process.env.COOKIE_NAME || "bkos_session";
const EXPIRES_IN  = process.env.JWT_EXPIRES_IN || "7d";

function getSecret() {
  return new TextEncoder().encode(
    process.env.JWT_SECRET || "fallback-secret-change-in-production-min-32chars"
  );
}

function parseDuration(duration) {
  const match = duration.match(/^(\d+)([smhd])$/);
  if (!match) return 7 * 24 * 60 * 60 * 1000;
  const [, value, unit] = match;
  return parseInt(value) * { s: 1000, m: 60000, h: 3600000, d: 86400000 }[unit];
}

/**
 * Create a signed JWT token
 */
async function createToken(payload) {
  const expiresIn = parseDuration(EXPIRES_IN);
  const expiresAt = new Date(Date.now() + expiresIn);
  const token = await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(Math.floor(expiresAt.getTime() / 1000))
    .sign(getSecret());
  return { token, expiresAt };
}

/**
 * Verify a JWT token
 */
async function verifyToken(token) {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return payload;
  } catch {
    return null;
  }
}

/**
 * Set session cookie on a NextResponse object
 */
function setSessionCookie(response, token, expiresAt) {
  response.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure:   process.env.NODE_ENV === "production",
    sameSite: "lax",
    expires:  expiresAt,
    path:     "/",
  });
  return response;
}

/**
 * Clear session cookie
 */
function clearSessionCookie(response) {
  response.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    expires:  new Date(0),
    path:     "/",
  });
  return response;
}

/**
 * Get raw token string from a Next.js Request
 */
function getTokenFromRequest(request) {
  return request.cookies.get(COOKIE_NAME)?.value || null;
}

/**
 * Get verified session payload from a Next.js Request
 */
async function getSession(request) {
  const token = getTokenFromRequest(request);
  if (!token) return null;
  return verifyToken(token);
}

module.exports = {
  createToken,
  verifyToken,
  setSessionCookie,
  clearSessionCookie,
  getTokenFromRequest,
  getSession,
  COOKIE_NAME,
};
