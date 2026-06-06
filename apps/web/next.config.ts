import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
  transpilePackages: [
    "@clerk/nextjs",
    "@job-outbound/types",
    "@job-outbound/config",
    "@job-outbound/validation",
    "@job-outbound/db",
    "@job-outbound/ui",
    "@job-outbound/core",
    "@job-outbound/integrations",
  ],
};

export default nextConfig;
