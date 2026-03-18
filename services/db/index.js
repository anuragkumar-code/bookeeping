/**
 * Prisma Client Singleton
 * Prevents multiple instances in development (hot reload)
 */

const { PrismaClient } = require("@prisma/client");
const { logger } = require("../logger");

const globalForPrisma = globalThis;

const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: [
      { level: "query", emit: "event" },
      { level: "error", emit: "event" },
      { level: "warn", emit: "event" },
    ],
  });

// Log slow queries in development
if (process.env.NODE_ENV === "development") {
  prisma.$on("query", (e) => {
    if (e.duration > 200) {
      logger.warn("Slow query detected", {
        query: e.query,
        duration: `${e.duration}ms`,
      });
    }
  });
}

prisma.$on("error", (e) => {
  logger.error("Prisma error", { message: e.message });
});

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

module.exports = prisma;
