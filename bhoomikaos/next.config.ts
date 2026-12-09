import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  // No floating Next.js badge in the desktop, even in development.
  devIndicators: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // The classic one-page portfolio lives in public/recruiter and is Recruiter Mode.
  async rewrites() {
    return [
      { source: "/recruiter", destination: "/recruiter/index.html" },
      { source: "/recruiter/research", destination: "/recruiter/research.html" },
    ];
  },
  // Old classic-site URLs keep working.
  async redirects() {
    return [
      { source: "/research", destination: "/recruiter/research", permanent: true },
      { source: "/research.html", destination: "/recruiter/research", permanent: true },
      { source: "/assets/resume.pdf", destination: "/resume.pdf", permanent: true },
      { source: "/assets/manuscript.pdf", destination: "/canine-eeg-manuscript.pdf", permanent: true },
      { source: "/assets/profile.jpg", destination: "/profile.jpg", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          // SAMEORIGIN (not DENY) so the in-app PDF viewer can frame /resume.pdf.
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
        ],
      },
      {
        source: "/:file(resume.pdf|canine-eeg-manuscript.pdf|profile.jpg|icon.svg)",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
    ];
  },
};

export default nextConfig;
