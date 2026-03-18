/**
 * GET    /api/organizations/[orgId]/clients/[clientId]/documents/[docId]
 * PATCH  /api/organizations/[orgId]/clients/[clientId]/documents/[docId]  (approve/reject)
 * DELETE /api/organizations/[orgId]/clients/[clientId]/documents/[docId]
 */

import prisma from "@/services/db";
import { withOrgAccess } from "@/lib/middleware/auth";
import { PERMISSIONS, can } from "@/services/rbac";
import { ok, notFound, forbidden, validationError, withErrorHandler } from "@/lib/shared/utils/api";
import { deleteFile } from "@/services/storage";
import { createLogger } from "@/services/logger";
import { z } from "zod";

const log = createLogger("api/documents/[id]");

const updateDocSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED"]).optional(),
  rejectionReason: z.string().optional(),
  notes: z.string().optional(),
  tags: z.array(z.string()).optional(),
});

export const GET = withOrgAccess(
  withErrorHandler(async function (request, { params }) {
    const { clientId, docId } = params;

    const document = await prisma.document.findFirst({
      where: { id: docId, clientId, deletedAt: null },
      include: {
        uploadedBy: { select: { id: true, name: true, email: true, avatarUrl: true } },
        approvedBy: { select: { id: true, name: true } },
        documentRequest: { include: { documentType: true, checklistItem: true } },
        client: { select: { id: true, name: true, organizationId: true } },
      },
    });

    if (!document) return notFound("Document");
    return ok(document);
  })
);

export const PATCH = withOrgAccess(
  withErrorHandler(async function (request, { params }) {
    const { clientId, docId } = params;
    const user = request.user;

    const body = await request.json();
    const parsed = updateDocSchema.safeParse(body);
    if (!parsed.success) return validationError(parsed.error.errors);

    const document = await prisma.document.findFirst({
      where: { id: docId, clientId, deletedAt: null },
    });
    if (!document) return notFound("Document");

    const { status, rejectionReason, notes, tags } = parsed.data;

    // Permission checks
    if (status === "APPROVED" || status === "REJECTED") {
      const effectiveUser = { ...user, role: user.effectiveRole };
      const perm = status === "APPROVED" ? PERMISSIONS.DOC_APPROVE : PERMISSIONS.DOC_REJECT;
      if (!can(effectiveUser, perm)) {
        return forbidden(`Permission denied to ${status.toLowerCase()} documents`);
      }
    }

    const updateData = {
      ...(notes !== undefined && { notes }),
      ...(tags !== undefined && { tags }),
      ...(status && {
        status,
        ...(status === "APPROVED" && { approvedById: user.id, approvedAt: new Date() }),
        ...(status === "REJECTED" && { rejectionReason: rejectionReason || "No reason provided" }),
      }),
    };

    const updated = await prisma.document.update({
      where: { id: docId },
      data: updateData,
      include: {
        uploadedBy: { select: { id: true, name: true } },
        approvedBy: { select: { id: true, name: true } },
      },
    });

    // Sync document request status
    if (document.documentRequestId && status) {
      await prisma.documentRequest.update({
        where: { id: document.documentRequestId },
        data: { status },
      });
    }

    log.info("Document updated", { docId, status, updatedBy: user.id });
    return ok(updated);
  })
);

export const DELETE = withOrgAccess(
  withErrorHandler(async function (request, { params }) {
    const { clientId, docId } = params;
    const user = request.user;

    const effectiveUser = { ...user, role: user.effectiveRole };
    if (!can(effectiveUser, PERMISSIONS.DOC_DELETE)) {
      return forbidden("Permission denied");
    }

    const document = await prisma.document.findFirst({
      where: { id: docId, clientId, deletedAt: null },
    });
    if (!document) return notFound("Document");

    // Soft delete in DB
    await prisma.document.update({
      where: { id: docId },
      data: { deletedAt: new Date() },
    });

    // Delete from storage (best effort)
    try {
      await deleteFile(document.storagePath);
    } catch (e) {
      log.warn("Storage delete failed", { docId, path: document.storagePath });
    }

    log.info("Document deleted", { docId, deletedBy: user.id });
    return ok({ message: "Document deleted" });
  })
);
