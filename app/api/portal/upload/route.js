/**
 * POST /api/portal/upload?clientId=xxx&orgId=yyy
 * Client self-upload endpoint
 */

import prisma from "@/services/db";
import { withAuth } from "@/lib/middleware/auth";
import { created, forbidden, validationError, serverError, withErrorHandler } from "@/lib/shared/utils/api";
import { uploadFile, validateFile } from "@/services/storage";
import { createLogger } from "@/services/logger";

const log = createLogger("api/portal/upload");

export const POST = withAuth(
  withErrorHandler(async function (request) {
    const user = request.user;
    const { searchParams } = request.nextUrl;
    const clientId = searchParams.get("clientId");
    const orgId    = searchParams.get("orgId");

    // Verify client membership
    if (user.role !== "SUPERADMIN") {
      const membership = await prisma.clientUser.findFirst({
        where: { userId: user.id, clientId },
      });
      if (!membership) return forbidden("Access denied");
    }

    const formData = await request.formData();
    const file     = formData.get("file");
    const documentRequestId = formData.get("documentRequestId") || null;

    if (!file) return validationError([{ message: "File is required" }]);

    const fileErrors = validateFile({ type: file.type, size: file.size });
    if (fileErrors.length > 0) return validationError(fileErrors.map((e) => ({ message: e })));

    const buffer = Buffer.from(await file.arrayBuffer());

    let storagePath, storageUrl;
    try {
      const result = await uploadFile(buffer, orgId, clientId, file.name, file.type);
      storagePath = result.storagePath;
      storageUrl  = result.storageUrl;
    } catch (err) {
      log.error("Portal upload failed", { error: err.message, clientId, userId: user.id });
      return serverError("File upload failed. Please try again.");
    }

    const document = await prisma.document.create({
      data: {
        clientId,
        documentRequestId,
        uploadedById: user.id,
        fileName:     file.name.replace(/[^a-zA-Z0-9.\-_]/g, "_"),
        originalName: file.name,
        fileSize:     file.size,
        mimeType:     file.type,
        storagePath,
        storageUrl,
        tags:   [],
        status: "UPLOADED",
      },
    });

    // Update document request status
    if (documentRequestId) {
      await prisma.documentRequest.update({
        where:  { id: documentRequestId },
        data:   { status: "UPLOADED" },
      });
    }

    log.info("Client uploaded document via portal", {
      documentId: document.id,
      clientId,
      userId: user.id,
    });

    return created({ id: document.id, status: document.status });
  })
);
