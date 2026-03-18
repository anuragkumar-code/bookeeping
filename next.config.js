/** @type {import('next').NextConfig} */
const nextConfig = {
  // Tell Next.js to bundle these for the Node.js runtime only (not edge)
  // Key changed from experimental.serverComponentsExternalPackages in Next 14.1+
  serverExternalPackages: ["@prisma/client", "bcryptjs", "winston", "winston-daily-rotate-file"],

  async rewrites() {
    if (process.env.NODE_ENV === "development") {
      return [
        { source: "/uploads/:path*", destination: "/api/serve-file/:path*" },
      ];
    }
    return [];
  },

  images: {
    remotePatterns: [{ protocol: "https", hostname: "**.amazonaws.com" }],
  },

  webpack(config, { isServer }) {
    if (!isServer) {
      // Prevent Node.js-only modules from being bundled for the browser/edge
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs:     false,
        net:    false,
        tls:    false,
        crypto: false,
        os:     false,
        path:   false,
        stream: false,
      };
    }
    return config;
  },
};

module.exports = nextConfig;
