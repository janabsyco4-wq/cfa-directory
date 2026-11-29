import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Photos skip Vercel's image optimizer (it has a monthly limit); see lib/imageLoader.ts.
    loader: "custom",
    loaderFile: "./lib/imageLoader.ts",
    remotePatterns: [
      {
        protocol: "https",
        hostname: "i.pravatar.cc",
      },
      {
        protocol: "https",
        hostname: "ui-avatars.com",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
    formats: ["image/avif", "image/webp"],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 3600,
  },
  compress: true,
  poweredByHeader: false,
  reactStrictMode: true,
  devIndicators: false,
  // Fonts and artwork read from disk by the card, certificate, notification and form renderers.
  outputFileTracingIncludes: {
    "/api/cards/*": ["./assets/**/*"],
    "/api/certificates/*": ["./assets/**/*"],
    "/api/notifications/*": ["./assets/**/*"],
    "/api/admin/forms/*": ["./assets/**/*"],
  },
  // The vector PDF writer loads its own files at runtime, so it runs from node_modules unbundled.
  serverExternalPackages: ["pdfkit", "svg-to-pdfkit"],
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
  // The service worker must always be checked for a new version; the Android app reads assetlinks.json.
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
        ],
      },
      {
        // The Android app offered to visitors (copied here by android/sign.ps1).
        source: "/download/CFA-Pakistan.apk",
        headers: [
          { key: "Content-Type", value: "application/vnd.android.package-archive" },
          { key: "Content-Disposition", value: 'attachment; filename="CFA-Pakistan.apk"' },
          { key: "Cache-Control", value: "public, max-age=0, must-revalidate" },
        ],
      },
      {
        source: "/.well-known/assetlinks.json",
        headers: [{ key: "Content-Type", value: "application/json" }],
      },
    ];
  },
};

export default nextConfig;
