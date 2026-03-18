/**
 * API Utilities
 * Standardized response helpers and error handling
 */

const { NextResponse } = require("next/server");

// ─────────────────────────────────────────────
// RESPONSE HELPERS
// ─────────────────────────────────────────────

function ok(data, status = 200) {
  return NextResponse.json({ success: true, data }, { status });
}

function created(data) {
  return ok(data, 201);
}

function noContent() {
  return new NextResponse(null, { status: 204 });
}

function error(message, status = 400, details = null) {
  return NextResponse.json(
    {
      success: false,
      error: message,
      ...(details && { details }),
    },
    { status }
  );
}

function unauthorized(message = "Unauthorized") {
  return error(message, 401);
}

function forbidden(message = "Access denied") {
  return error(message, 403);
}

function notFound(resource = "Resource") {
  return error(`${resource} not found`, 404);
}

function validationError(details) {
  return error("Validation failed", 422, details);
}

function serverError(message = "Internal server error") {
  return error(message, 500);
}

// ─────────────────────────────────────────────
// ERROR HANDLER WRAPPER
// ─────────────────────────────────────────────

/**
 * Wrap an API handler with error handling
 * @param {Function} handler
 * @returns {Function}
 */
function withErrorHandler(handler) {
  return async function (request, context) {
    try {
      return await handler(request, context);
    } catch (err) {
      if (err.statusCode === 403) return forbidden(err.message);
      if (err.statusCode === 404) return notFound(err.message);
      if (err.statusCode === 401) return unauthorized(err.message);
      if (err.name === "ZodError") {
        return validationError(err.errors);
      }
      console.error("Unhandled API error:", err);
      return serverError(
        process.env.NODE_ENV === "development" ? err.message : "Internal server error"
      );
    }
  };
}

// ─────────────────────────────────────────────
// PAGINATION HELPERS
// ─────────────────────────────────────────────

function getPagination(searchParams) {
  const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
  const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "20")));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

function paginatedResponse(data, total, page, limit) {
  return {
    items: data,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      hasNext: page * limit < total,
      hasPrev: page > 1,
    },
  };
}

module.exports = {
  ok,
  created,
  noContent,
  error,
  unauthorized,
  forbidden,
  notFound,
  validationError,
  serverError,
  withErrorHandler,
  getPagination,
  paginatedResponse,
};
