/**
 * Storage Service
 * Abstraction layer supporting local filesystem and S3
 */

const fs = require("fs");
const path = require("path");
const { createLogger } = require("../logger");

const log = createLogger("storage");
const PROVIDER = process.env.STORAGE_PROVIDER || "local";
const LOCAL_PATH = process.env.STORAGE_LOCAL_PATH || "./uploads";

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function sanitizeFilename(name) {
  return name
    .replace(/[^a-zA-Z0-9.\-_]/g, "_")
    .replace(/_{2,}/g, "_")
    .toLowerCase();
}

function generateStoragePath(orgId, clientId, filename) {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const ext = path.extname(filename);
  const base = path.basename(filename, ext);
  const unique = `${Date.now()}-${Math.random().toString(36).substr(2, 8)}`;
  const safe = sanitizeFilename(`${base}-${unique}${ext}`);
  return `${orgId}/${clientId}/${year}/${month}/${safe}`;
}

// ─────────────────────────────────────────────
// LOCAL STORAGE PROVIDER
// ─────────────────────────────────────────────

const localProvider = {
  async upload(buffer, storagePath, mimeType) {
    const fullPath = path.join(LOCAL_PATH, storagePath);
    ensureDir(path.dirname(fullPath));
    fs.writeFileSync(fullPath, buffer);
    const url = `${process.env.NEXT_PUBLIC_UPLOADS_URL || "/uploads"}/${storagePath}`;
    log.info("File uploaded locally", { path: fullPath });
    return { storagePath, storageUrl: url };
  },

  async delete(storagePath) {
    const fullPath = path.join(LOCAL_PATH, storagePath);
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
      log.info("File deleted", { path: fullPath });
    }
  },

  async getUrl(storagePath) {
    return `${process.env.NEXT_PUBLIC_UPLOADS_URL || "/uploads"}/${storagePath}`;
  },
};

// ─────────────────────────────────────────────
// S3 STORAGE PROVIDER (stub — add AWS SDK in prod)
// ─────────────────────────────────────────────

const s3Provider = {
  async upload(buffer, storagePath, mimeType) {
    // TODO: Implement with @aws-sdk/client-s3
    // const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3");
    // const client = new S3Client({ region: process.env.AWS_REGION });
    // await client.send(new PutObjectCommand({
    //   Bucket: process.env.AWS_S3_BUCKET,
    //   Key: storagePath,
    //   Body: buffer,
    //   ContentType: mimeType,
    // }));
    throw new Error("S3 provider not implemented. Add @aws-sdk/client-s3 package.");
  },

  async delete(storagePath) {
    throw new Error("S3 provider not implemented.");
  },

  async getUrl(storagePath) {
    return `https://${process.env.AWS_S3_BUCKET}.s3.${process.env.AWS_REGION}.amazonaws.com/${storagePath}`;
  },
};

// ─────────────────────────────────────────────
// UNIFIED STORAGE INTERFACE
// ─────────────────────────────────────────────

const provider = PROVIDER === "s3" ? s3Provider : localProvider;

/**
 * Upload a file
 * @param {Buffer} buffer
 * @param {string} orgId
 * @param {string} clientId
 * @param {string} originalName
 * @param {string} mimeType
 * @returns {Promise<{storagePath: string, storageUrl: string}>}
 */
async function uploadFile(buffer, orgId, clientId, originalName, mimeType) {
  const storagePath = generateStoragePath(orgId, clientId, originalName);
  return provider.upload(buffer, storagePath, mimeType);
}

/**
 * Delete a file
 */
async function deleteFile(storagePath) {
  return provider.delete(storagePath);
}

/**
 * Get a public URL for a file
 */
async function getFileUrl(storagePath) {
  return provider.getUrl(storagePath);
}

const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/gif",
  "image/webp",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/csv",
  "text/plain",
];

const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25MB

function validateFile(file) {
  const errors = [];
  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    errors.push(`File type '${file.type}' is not allowed`);
  }
  if (file.size > MAX_FILE_SIZE) {
    errors.push(`File size exceeds maximum allowed size of 25MB`);
  }
  return errors;
}

module.exports = {
  uploadFile,
  deleteFile,
  getFileUrl,
  validateFile,
  generateStoragePath,
  ALLOWED_MIME_TYPES,
  MAX_FILE_SIZE,
};
