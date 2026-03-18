/**
 * Logger — Isomorphic, Edge-Runtime safe
 *
 * Architecture:
 *  - Edge Runtime (middleware.js, edge API routes): lightweight console wrapper
 *  - Node.js Runtime (API routes, services): full Winston with daily rotation
 *
 * Why this is needed:
 *  Winston uses Node.js built-ins (fs, os, stream, crypto) unavailable in the
 *  Next.js Edge Runtime. Importing Winston at module-level in any edge-bundled
 *  file crashes the build. This module detects the runtime and picks the right
 *  backend — callers always get the same { info, warn, error, debug } interface.
 */

// ─────────────────────────────────────────────
// RUNTIME DETECTION
// ─────────────────────────────────────────────

function isNodeRuntime() {
  return (
    typeof process !== "undefined" &&
    typeof process.versions !== "undefined" &&
    typeof process.versions.node !== "undefined" &&
    typeof globalThis.EdgeRuntime === "undefined"
  );
}

// ─────────────────────────────────────────────
// CONSOLE LOGGER  (Edge-safe fallback)
// ─────────────────────────────────────────────

function makeConsoleLogger(moduleName) {
  const prefix = moduleName ? `[${moduleName}]` : "";
  const fmt = (lvl, msg, meta) => {
    const ts      = new Date().toISOString();
    const metaStr = meta && Object.keys(meta).length ? " " + JSON.stringify(meta) : "";
    return `${ts} ${lvl.toUpperCase()} ${prefix} ${msg}${metaStr}`;
  };
  return {
    info:  (msg, meta) => console.log(fmt("info",  msg, meta)),
    warn:  (msg, meta) => console.warn(fmt("warn",  msg, meta)),
    error: (msg, meta) => console.error(fmt("error", msg, meta)),
    debug: (msg, meta) => console.debug(fmt("debug", msg, meta)),
    child: (m)         => makeConsoleLogger(m?.module || moduleName),
  };
}

// ─────────────────────────────────────────────
// WINSTON LOGGER  (Node.js only — lazy-loaded)
// ─────────────────────────────────────────────

let _winston = null;

function getWinston() {
  if (_winston) return _winston;

  const winston  = require("winston");
  const IS_PROD  = process.env.NODE_ENV === "production";
  const LOG_LEVEL = process.env.LOG_LEVEL || "debug";
  const LOG_DIR   = process.env.LOG_DIR   || "./logs";

  const { combine, timestamp, printf, colorize, errors, json } = winston.format;

  const devFmt = printf(({ level, message, timestamp: ts, stack, module: mod, ...meta }) => {
    const p       = mod ? `[${mod}]` : "";
    const metaStr = Object.keys(meta).length ? `\n  ${JSON.stringify(meta, null, 2)}` : "";
    return `${ts} ${level} ${p}: ${stack || message}${metaStr}`;
  });

  const prodFmt = combine(timestamp(), errors({ stack: true }), json());
  const devFmtC = combine(
    colorize({ all: true }),
    timestamp({ format: "HH:mm:ss" }),
    errors({ stack: true }),
    devFmt
  );

  const transports = [
    new winston.transports.Console({
      format: IS_PROD ? prodFmt : devFmtC,
      silent: process.env.NODE_ENV === "test",
    }),
  ];

  if (IS_PROD) {
    try {
      const DRF = require("winston-daily-rotate-file");
      const shared = { datePattern: "YYYY-MM-DD", zippedArchive: true, maxSize: "20m", maxFiles: "30d", dirname: LOG_DIR, format: prodFmt };
      transports.push(
        new DRF({ ...shared, filename: "app-%DATE%.log",   level: "info"  }),
        new DRF({ ...shared, filename: "error-%DATE%.log", level: "error" })
      );
    } catch { /* file transport optional */ }
  }

  _winston = winston.createLogger({ level: LOG_LEVEL, transports, exitOnError: false });
  return _winston;
}

// ─────────────────────────────────────────────
// PUBLIC API
// ─────────────────────────────────────────────

/**
 * createLogger(moduleName) → logger
 * Safe to call from any runtime (Edge or Node).
 */
function createLogger(moduleName) {
  if (!isNodeRuntime()) return makeConsoleLogger(moduleName);
  return getWinston().child({ module: moduleName || "app" });
}

/** Root logger — prefer createLogger("my-module") for labelled output. */
const logger = {
  info:  (msg, meta) => createLogger("root").info(msg, meta),
  warn:  (msg, meta) => createLogger("root").warn(msg, meta),
  error: (msg, meta) => createLogger("root").error(msg, meta),
  debug: (msg, meta) => createLogger("root").debug(msg, meta),
};

module.exports = { logger, createLogger };
