import type { Metadata, Viewport } from "next";
import { portfolio } from "@/data/portfolio";
import { PREFERENCES_KEY } from "@/store/preferences";
import "./globals.css";

const { profile } = portfolio;

export const metadata: Metadata = {
  metadataBase: new URL(profile.siteUrl),
  title: {
    default: `${profile.name} — ${profile.title}`,
    template: `%s · ${profile.name}`,
  },
  description: profile.tagline,
  applicationName: "BhoomikaOS",
  authors: [{ name: profile.name, url: profile.siteUrl }],
  keywords: [
    "Machine Learning Engineer",
    "ML Researcher",
    "Retrieval",
    "Representation Learning",
    "EEG",
    "DeFi credit scoring",
    profile.name,
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "profile",
    title: `${profile.name} — ${profile.title}`,
    description: profile.tagline,
    url: "/",
    siteName: "BhoomikaOS",
    images: profile.photo ? [{ url: profile.photo, width: 400, height: 400, alt: profile.name }] : undefined,
  },
  twitter: {
    card: "summary",
    title: `${profile.name} — ${profile.title}`,
    description: profile.tagline,
  },
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#000000" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

/**
 * Applies the saved theme and motion preference before first paint, so the
 * page never flashes the wrong appearance. Reads only localStorage.
 */
const bootScript = `(function(){try{var s=JSON.parse(localStorage.getItem(${JSON.stringify(
  PREFERENCES_KEY,
)})||"{}").state||{};var t=s.theme||"dark";var d=t==="dark"||(t==="system"&&matchMedia("(prefers-color-scheme: dark)").matches);var c=document.documentElement.classList;if(d)c.add("dark");if(s.motion==="reduced")c.add("reduce-motion");if(s.motion==="full")c.add("force-motion");if(location.pathname==="/")c.add("os-locked");var w=s.wallpaper||"pink";if(w==="earth"||w==="midnight"){c.add("wallpaper-dark");c.add("wallpaper-mid");}}catch(e){}})();`;

const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: profile.name,
  jobTitle: profile.title,
  url: profile.siteUrl,
  email: `mailto:${profile.email}`,
  address: { "@type": "PostalAddress", addressLocality: profile.location },
  alumniOf: portfolio.education.map((e) => ({ "@type": "CollegeOrUniversity", name: e.institution })),
  sameAs: profile.links.filter((l) => l.kind !== "email").map((l) => l.href),
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className="h-full antialiased"
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
        />
      </head>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
