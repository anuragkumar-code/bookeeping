/**
 * GET /api/document-types
 * Returns all document types (used in checklist creation)
 */

import prisma from "@/services/db";
import { withAuth } from "@/lib/middleware/auth";
import { ok, withErrorHandler } from "@/lib/shared/utils/api";

export const GET = withAuth(
  withErrorHandler(async function () {
    const types = await prisma.documentType.findMany({
      orderBy: [{ category: "asc" }, { name: "asc" }],
    });
    return ok(types);
  })
);
