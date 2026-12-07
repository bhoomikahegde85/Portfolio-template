import type { MetadataRoute } from "next";
import { portfolio } from "@/data/portfolio";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = portfolio.profile.siteUrl.replace(/\/$/, "");
  return [
    { url: `${base}/`, changeFrequency: "monthly", priority: 1 },
    { url: `${base}/recruiter`, changeFrequency: "monthly", priority: 0.9 },
    { url: `${base}/recruiter/research`, changeFrequency: "yearly", priority: 0.6 },
  ];
}
