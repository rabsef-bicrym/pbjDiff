import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Tell Next.js to not bundle LanceDB - it has native dependencies
  serverExternalPackages: ['@lancedb/lancedb'],
};

export default nextConfig;
