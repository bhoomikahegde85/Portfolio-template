import { portfolio } from "@/data/portfolio";
import type { Experience, Project, Research } from "@/data/types";
import { APPS, DOCK_APPS, type AppId } from "./apps";

/**
 * A read-only virtual filesystem generated from `portfolio.ts`.
 * Used by Finder (browsing) and Terminal (ls / cd / cat / open).
 * Dates are only shown where the portfolio actually has one (role periods,
 * publication and project years) — nothing is invented.
 */

export type FileAction =
  | { type: "app"; app: AppId; focus?: string }
  | { type: "pdf"; title: string; href: string }
  | { type: "url"; href: string };

export type FileExt = "pdf" | "md" | "txt" | "url" | "app";

export interface FsFile {
  kind: "file";
  name: string;
  ext: FileExt;
  description: string;
  text: string;
  action: FileAction;
  /** Human date label, e.g. "Aug 2026 – Present" or "2026". */
  date?: string;
  /** Sortable yyyymm derived from `date`. */
  sortDate?: number;
}

export type FolderEmblem = "doc" | "flask" | "code" | "cap" | "heart" | "person" | "grid" | "star";

export interface FsFolder {
  kind: "folder";
  name: string;
  description: string;
  children: FsNode[];
  /** App that best represents this folder, opened by "Open in app". */
  app?: AppId;
  emptyMessage?: string;
  emblem?: FolderEmblem;
}

export type FsNode = FsFile | FsFolder;

export const KIND_LABEL: Record<FileExt | "folder", string> = {
  folder: "Folder",
  pdf: "PDF document",
  md: "Markdown document",
  txt: "Plain text",
  url: "Web link",
  app: "Application",
};

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** "Aug 2026" → 202608, "2026" → 202600. Present sorts newest. */
export function toSortDate(label?: string): number | undefined {
  if (!label) return undefined;
  const m = /([A-Za-z]{3})?[a-z]*\s*(\d{4})/.exec(label);
  if (!m) return undefined;
  const month = m[1] ? MONTHS.indexOf(m[1].toLowerCase()) + 1 : 0;
  return Number(m[2]) * 100 + month;
}

const slug = (s: string) =>
  s
    .replace(/[,&()/]/g, " ")
    .trim()
    .replace(/\s+/g, "-");

export function experienceText(e: Experience): string {
  const lines = [`${e.role} — ${e.organisation}`, `${e.start} – ${e.end}`, "", ...(e.story ?? [e.summary]).flatMap((p) => [p, ""])];
  for (const b of [...e.responsibilities, ...e.contributions]) lines.push(`• ${b}`);
  if (e.achievements.length) {
    lines.push("", "Achievements:");
    for (const a of e.achievements) lines.push(`★ ${a}`);
  }
  lines.push("", `Stack: ${e.technologies.join(", ")}`);
  return lines.join("\n");
}

export function researchText(r: Research): string {
  const lines = [r.title];
  const meta = [r.venue, r.year, statusLabel(r.status)].filter(Boolean).join(" · ");
  if (meta) lines.push(meta);
  lines.push("", r.abstract);
  if (r.findings.length) {
    lines.push("", "Findings:");
    for (const f of r.findings) lines.push(`[${f.level}] ${f.text}`);
  }
  return lines.join("\n");
}

export function projectText(p: Project): string {
  const lines = [p.title, p.categories.join(" · "), "", p.overview];
  if (p.outcomes?.length) {
    lines.push("", "Outcomes:");
    for (const o of p.outcomes) lines.push(`• ${o}`);
  }
  lines.push("", `Stack: ${p.stack.join(", ")}`);
  for (const l of p.links) lines.push(`${l.label}: ${l.href}`);
  return lines.join("\n");
}

export function statusLabel(s: Research["status"]): string {
  return { published: "Published", accepted: "Accepted", preprint: "Preprint", "in-progress": "Ongoing" }[s];
}

const researchFile = (r: Research): FsFile => ({
  kind: "file",
  name: `${slug(r.shortTitle)}.md`,
  ext: "md",
  description: [r.venue, r.year, statusLabel(r.status)].filter(Boolean).join(" · "),
  text: researchText(r),
  action: { type: "app", app: "research", focus: r.id },
  date: r.year,
  sortDate: toSortDate(r.year),
});

const manuscriptFiles = (list: Research[]): FsFile[] =>
  list.flatMap((r) =>
    r.links
      .filter((l) => l.kind === "pdf")
      .map(
        (l): FsFile => ({
          kind: "file",
          name: `${slug(r.shortTitle)}-manuscript.pdf`,
          ext: "pdf",
          description: l.label,
          text: `${r.venueFull ?? r.title}\nOpen with \`open\` to read the PDF.`,
          action: { type: "pdf", title: `${r.shortTitle} — manuscript`, href: l.href },
          date: r.year,
          sortDate: toSortDate(r.year),
        }),
      ),
  );

export function buildFileSystem(): FsFolder {
  const { profile, experience, research, projects, skills, education, certifications, notes } = portfolio;

  const resumeFile: FsFile = {
    kind: "file",
    name: "Resume.pdf",
    ext: "pdf",
    description: `Curriculum vitae${profile.resume.updated ? ` · updated ${profile.resume.updated}` : ""}`,
    text: `Resume.pdf — open with \`open Resume.pdf\` or \`resume\` to view and download.`,
    action: { type: "pdf", title: "Resume.pdf", href: profile.resume.href },
    date: profile.resume.updated,
    sortDate: toSortDate(profile.resume.updated),
  };

  const publications = research.filter((r) => r.status !== "in-progress");

  return {
    kind: "folder",
    name: profile.shortName,
    description: `${profile.name} — ${profile.title}`,
    app: "about",
    children: [
      {
        kind: "folder",
        name: "About Me",
        description: "Profile, introduction and links",
        app: "about",
        emblem: "person",
        children: [
          {
            kind: "file",
            name: "Profile.md",
            ext: "md",
            description: profile.title,
            text: [profile.name, profile.title, profile.location, "", ...profile.summary].join("\n"),
            action: { type: "app", app: "about" },
          },
          {
            kind: "file",
            name: "Introduction.md",
            ext: "md",
            description: "In my own words",
            text: profile.introduction.join("\n\n"),
            action: { type: "app", app: "about" },
          },
          {
            kind: "file",
            name: "Interests.md",
            ext: "md",
            description: "Current areas of interest",
            text: profile.interests.map((i) => `• ${i}`).join("\n"),
            action: { type: "app", app: "about", focus: "interests" },
          },
          ...profile.links
            .filter((l) => l.kind !== "email")
            .map(
              (l): FsFile => ({
                kind: "file",
                name: `${l.label}.url`,
                ext: "url",
                description: l.handle ?? l.href,
                text: l.href,
                action: { type: "url", href: l.href },
              }),
            ),
          resumeFile,
        ],
      },
      {
        kind: "folder",
        name: "Applications",
        description: `${DOCK_APPS.length} applications`,
        emblem: "grid",
        children: DOCK_APPS.map((id) => ({
          kind: "file",
          name: `${APPS[id].title}.app`,
          ext: "app",
          description: APPS[id].description,
          text: `${APPS[id].title} — ${APPS[id].description}`,
          action: { type: "app", app: id },
        })),
      },
      {
        kind: "folder",
        name: "Experience",
        description: `${experience.length} roles`,
        app: "experience",
        children: experience.map((e) => ({
          kind: "file",
          name: `${slug(e.organisation)}.md`,
          ext: "md",
          description: `${e.role} · ${e.start} – ${e.end}`,
          text: experienceText(e),
          action: { type: "app", app: "experience", focus: e.id },
          date: `${e.start} – ${e.end}`,
          sortDate: toSortDate(e.start),
        })),
      },
      {
        kind: "folder",
        name: "Research",
        description: `${research.length} papers and studies`,
        app: "research",
        emblem: "flask",
        children: [...research.map(researchFile), ...manuscriptFiles(research)],
      },
      {
        kind: "folder",
        name: "Projects",
        description: `${projects.length} projects`,
        app: "projects",
        emblem: "code",
        children: projects.map((p) => ({
          kind: "file",
          name: `${slug(p.title.split(" using ")[0].split(" for ")[0])}.md`,
          ext: "md",
          description: p.categories.join(" · "),
          text: projectText(p),
          action: { type: "app", app: "projects", focus: p.id },
          date: p.year,
          sortDate: toSortDate(p.year),
        })),
      },
      {
        kind: "folder",
        name: "Education",
        description: `${education.length} institution${education.length === 1 ? "" : "s"}`,
        app: "about",
        emblem: "cap",
        children: education.map((ed) => ({
          kind: "file",
          name: `${slug(ed.institution)}.md`,
          ext: "md",
          description: `${ed.degree}, ${ed.field}`,
          text: [
            `${ed.institution}${ed.location ? `, ${ed.location}` : ""}`,
            `${ed.degree}, ${ed.field}`,
            `${ed.start} – ${ed.end}`,
            "",
            ...ed.highlights.map((h) => `• ${h}`),
          ].join("\n"),
          action: { type: "app", app: "about", focus: "education" },
          date: `${ed.start} – ${ed.end}`,
          sortDate: toSortDate(ed.start),
        })),
      },
      {
        kind: "folder",
        name: "Certifications",
        description: certifications.length ? `${certifications.length} certifications` : "Empty",
        emptyMessage: "No certifications are listed yet.",
        emblem: "star",
        children: certifications.map((c) => ({
          kind: "file",
          name: `${slug(c.name)}${c.href ? ".url" : ".txt"}`,
          ext: c.href ? "url" : "txt",
          description: [c.issuer, c.year].filter(Boolean).join(" · "),
          text: [c.name, c.issuer, c.year].filter(Boolean).join("\n"),
          action: c.href ? { type: "url", href: c.href } : { type: "app", app: "about" },
          date: c.year,
          sortDate: toSortDate(c.year),
        })),
      },
      {
        kind: "folder",
        name: "Skills",
        description: `${skills.length} categories`,
        app: "skills",
        children: skills.map((c) => ({
          kind: "file",
          name: `${slug(c.name)}.md`,
          ext: "md",
          description: `${c.skills.length} skills`,
          text: [c.name, c.description, "", ...c.skills.map((s) => `• ${s.name}`)].join("\n"),
          action: { type: "app", app: "skills", focus: c.id },
        })),
      },
      {
        kind: "folder",
        name: "Beyond Work",
        description: "Notes — Beyond the Algorithm",
        app: "notes",
        emblem: "heart",
        children: notes.map((n) => ({
          kind: "file",
          name: `${slug(n.title)}.md`,
          ext: "md",
          description: n.placeholder ? `${n.kicker} · still being written` : n.kicker,
          text: [n.title, "", ...n.body, ...(n.items ?? []).map((i) => `• ${i}`)].join("\n"),
          action: { type: "app", app: "notes", focus: n.id },
        })),
      },
      {
        kind: "folder",
        name: "Publications",
        description: `${publications.length} papers`,
        app: "research",
        emblem: "doc",
        children: [...publications.map(researchFile), ...manuscriptFiles(publications)],
      },
      resumeFile,
    ],
  };
}

export const fileSystem = buildFileSystem();

/** Resolve a path (array of names, excluding the root) to a node. */
export function resolvePath(path: string[], root: FsFolder = fileSystem): FsNode | null {
  let node: FsNode = root;
  for (const part of path) {
    if (node.kind !== "folder") return null;
    const next: FsNode | undefined = node.children.find((c) => c.name.toLowerCase() === part.toLowerCase());
    if (!next) return null;
    node = next;
  }
  return node;
}

/** Flatten every node with its path, for search. */
export function walk(root: FsFolder = fileSystem): { node: FsNode; path: string[] }[] {
  const out: { node: FsNode; path: string[] }[] = [];
  const visit = (folder: FsFolder, path: string[]) => {
    for (const child of folder.children) {
      const p = [...path, child.name];
      out.push({ node: child, path: p });
      if (child.kind === "folder") visit(child, p);
    }
  };
  visit(root, []);
  return out;
}
