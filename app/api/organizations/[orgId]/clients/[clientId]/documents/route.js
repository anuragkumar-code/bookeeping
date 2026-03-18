/**
 * GET  /api/organizations/[orgId]/clients/[clientId]/documents
 * POST /api/organizations/[orgId]/clients/[clientId]/documents  (upload)
 */

import prisma from "@/services/db";
import { withOrgAccess } from "@/lib/middleware/auth";
import { PERMISSIONS, can } from "@/services/rbac";
import { ok, created, forbidden, validationError, serverError, withErrorHandler, getPagination, paginatedResponse } from "@/lib/shared/utils/api";
import { uploadFile, validateFile } from "@/services/storage";
import { createLogger } from "@/services/logger";

const log = createLogger("api/documents");

export const GET = withOrgAccess(
  withErrorHandler(async function (request, { params }) {
    const { orgId, clientId } = params;
    const { searchParams } = request.nextUrl;
    const { page, limit, skip } = getPagination(searchParams);
    const status = searchParams.get("status");
    const requestId = searchParams.get("requestId");

    const where = {
      clientId,
      deletedAt: null,
      ...(status && { status }),
      ...(requestId && { documentRequestId: requestId }),
    };

    const [documents, total] = await Promise.all([
      prisma.document.findMany({
        where,
        skip,
        take: limit,
        orderBy: { uploadedAt: "desc" },
        include: {
          uploadedBy: { select: { id: true, name: true, email: true, avatarUrl: true } },
          approvedBy: { select: { id: true, name: true } },
          documentRequest: {
            include: {
              documentType: { select: { name: true, category: true } },
            },
          },
        },
      }),
      prisma.document.count({ where }),
    ]);

    return ok(paginatedResponse(documents, total, page, limit));
  })
);

export const POST = withOrgAccess(
  withErrorHandler(async function (request, { params }) {
    const { orgId, clientId } = params;
    const user = request.user;

    const effectiveUser = { ...user, role: user.effectiveRole };
    if (!can(effectiveUser, PERMISSIONS.DOC_UPLOAD)) {
      return forbidden("Permission denied");
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const documentRequestId = formData.get("documentRequestId");
    const tags = formData.get("tags") ? JSON.parse(formData.get("tags")) : [];
    const notes = formData.get("notes") || null;

    if (!file) return validationError([{ message: "File is required" }]);

    // Validate file
    const fileErrors = validateFile({ type: file.type, size: file.size });
    if (fileErrors.length > 0) return validationError(fileErrors.map((e) => ({ message: e })));

    // Verify client belongs to org
    const client = await prisma.client.findFirst({
      where: { id: clientId, organizationId: orgId, deletedAt: null },
    });
    if (!client) return forbidden("Client not found");

    const buffer = Buffer.from(await file.arrayBuffer());

    let storagePath, storageUrl;
    try {
      const result = await uploadFile(buffer, orgId, clientId, file.name, file.type);
      storagePath = result.storagePath;
      storageUrl = result.storageUrl;
    } catch (err) {
      log.error("File upload failed", { error: err.message });
      return serverError("File upload failed. Please try again.");
    }

    const document = await prisma.document.create({
      data: {
        clientId,
        documentRequestId: documentRequestId || null,
        uploadedById: user.id,
        fileName: file.name.replace(/[^a-zA-Z0-9.\-_]/g, "_"),
        originalName: file.name,
        fileSize: file.size,
        mimeType: file.type,
        storagePath,
        storageUrl,
        tags,
        notes,
        status: "UPLOADED",
      },
      include: {
        uploadedBy: { select: { id: true, name: true, email: true } },
        documentRequest: {
          include: { documentType: true },
        },
      },
    });

    // Update the document request status
    if (documentRequestId) {
      await prisma.documentRequest.update({
        where: { id: documentRequestId },
        data: { status: "UPLOADED" },
      });
    }

    log.info("Document uploaded", {
      documentId: document.id,
      clientId,
      orgId,
      uploadedBy: user.id,
      fileSize: file.size,
    });

    return created(document);
  })
);
