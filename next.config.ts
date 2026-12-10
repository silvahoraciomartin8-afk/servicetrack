import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // La app es 100% dinámica (datos por usuario), por eso no usamos Cache Components.
  cacheComponents: false,
  serverExternalPackages: ["@react-pdf/renderer"],
  images: {
    remotePatterns: [{ protocol: "https", hostname: "*.supabase.co" }],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
