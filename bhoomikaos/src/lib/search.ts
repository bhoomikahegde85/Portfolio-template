import { portfolio } from "@/data/portfolio";
import { APPS, type AppId } from "./apps";
import { statusLabel } from "./filesystem";

export type CommandId =
  | "toggle-theme"
  | "recruiter"
  | "download-resume"
  | "copy-email"
  | "show-desktop"
  | "welcome"
  | "shortcuts"
  | "mission-control"
  | "launchpad";

export type SearchAction =
  | { type: "app"; app: AppId; focus?: string }
  | { type: "pdf"; title: string; href: string }
  | { type: "url"; href: string }
  | { type: "command"; command: CommandId };

export type SearchGroup =
  | "Applications"
  | "Actions"
  | "Experience"
  | "Research"
  | "Projects"
  | "Skills"
  | "Education"
  | "Notes"
  | "Links";

export interface SearchItem {
  id: string;
  title: string;
  subtitle: string;
  group: SearchGroup;
  haystack: string;
  action: SearchAction;
  icon?: AppId;
}

export const GROUP_ORDER: SearchGroup[] = [
  "Applications",
  "Actions",
  "Experience",
  "Research",
  "Projects",
  "Skills",
  "Education",
  "Notes",
  "Links",
];

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9@.+#]+/g, " ")
    .trim();

function item(
  id: string,
  group: SearchGroup,
  title: string,
  subtitle: string,
  extra: string[],
  action: SearchAction,
  icon?: AppId,
): SearchItem {
  return { id, group, title, subtitle, haystack: norm([title, subtitle, ...extra].join(" ")), action, icon };
}

export function buildSearchIndex(): SearchItem[] {
  const { profile, experience, research, projects, skills, education, notes } = portfolio;
  const items: SearchItem[] = [];

  for (const app of Object.values(APPS)) {
    if (!app.inDock) continue;
    items.push(item(`app:${app.id}`, "Applications", app.title, app.description, app.keywords, { type: "app", app: app.id }, app.id));
  }

  items.push(
    item("cmd:recruiter", "Actions", "Recruiter Mode", "A clean, one-page professional profile", ["recruiter", "hiring", "cv", "summary", "professional"], { type: "command", command: "recruiter" }),
    item("cmd:resume", "Actions", "Download Resume", profile.resume.fileName, ["cv", "pdf", "resume", "download"], { type: "command", command: "download-resume" }),
    item("cmd:theme", "Actions", "Toggle Light / Dark", "Switch appearance", ["dark mode", "light mode", "appearance", "theme"], { type: "command", command: "toggle-theme" }),
    item("cmd:email", "Actions", "Copy Email Address", profile.email, ["email", "contact", "copy"], { type: "command", command: "copy-email" }),
    item("cmd:desktop", "Actions", "Show Desktop", "Minimise all windows", ["hide", "minimise", "minimize", "clear"], { type: "command", command: "show-desktop" }),
    item("cmd:welcome", "Actions", "About Bhoomika", "Open the introduction window", ["intro", "hello", "start", "welcome"], { type: "command", command: "welcome" }),
    item("cmd:mission", "Actions", "Mission Control", "See all open windows", ["windows", "overview", "expose"], { type: "command", command: "mission-control" }),
    item("cmd:launchpad", "Actions", "Launchpad", "All applications", ["apps", "applications", "grid"], { type: "command", command: "launchpad" }),
    item("cmd:shortcuts", "Actions", "Keyboard Shortcuts", "All shortcuts", ["keys", "hotkeys", "help"], { type: "command", command: "shortcuts" }),
  );

  for (const e of experience) {
    items.push(
      item(`exp:${e.id}`, "Experience", `${e.role} · ${e.organisation}`, `${e.start} – ${e.end}`,
        [e.summary, ...e.responsibilities, ...e.contributions, ...e.achievements, ...e.technologies],
        { type: "app", app: "experience", focus: e.id }, "experience"),
    );
  }

  for (const r of research) {
    items.push(
      item(`res:${r.id}`, "Research", r.title, [r.venue, r.year, statusLabel(r.status)].filter(Boolean).join(" · "),
        [r.abstract, r.shortTitle, ...r.methodology, ...r.findings.map((f) => f.text), ...r.technologies],
        { type: "app", app: "research", focus: r.id }, "research"),
    );
  }

  for (const p of projects) {
    items.push(
      item(`proj:${p.id}`, "Projects", p.title, p.categories.join(" · "),
        [p.overview, p.problem ?? "", ...p.approach, ...p.stack, ...(p.outcomes ?? [])],
        { type: "app", app: "projects", focus: p.id }, "projects"),
    );
  }

  for (const c of skills) {
    items.push(item(`skillcat:${c.id}`, "Skills", c.name, c.description, c.skills.map((s) => s.name), { type: "app", app: "skills", focus: c.id }, "skills"));
    for (const s of c.skills) {
      items.push(item(`skill:${c.id}:${s.name}`, "Skills", s.name, c.name, [], { type: "app", app: "skills", focus: `${c.id}::${s.name}` }, "skills"));
    }
  }

  for (const ed of education) {
    items.push(
      item(`edu:${ed.id}`, "Education", ed.institution, `${ed.degree}, ${ed.field} · ${ed.start} – ${ed.end}`,
        ed.highlights, { type: "app", app: "about", focus: "education" }, "about"),
    );
  }

  for (const n of notes) {
    items.push(item(`note:${n.id}`, "Notes", n.title, n.kicker, [...n.body, ...(n.items ?? [])], { type: "app", app: "notes", focus: n.id }, "notes"));
  }

  for (const l of profile.links) {
    items.push(item(`link:${l.id}`, "Links", l.label, l.handle ?? l.href, [l.kind], { type: "url", href: l.href }, "contact"));
  }

  return items;
}

let cached: SearchItem[] | null = null;
export const searchIndex = () => (cached ??= buildSearchIndex());

/**
 * Lightweight ranked search: every query token must appear in the item.
 * Title matches and word-prefix matches rank higher.
 */
export function search(query: string, limit = 40, index: SearchItem[] = searchIndex()): SearchItem[] {
  const q = norm(query);
  if (!q) return [];
  const tokens = q.split(" ").filter(Boolean);
  const scored: { item: SearchItem; score: number }[] = [];

  for (const it of index) {
    const title = norm(it.title);
    let score = 0;
    let ok = true;
    for (const t of tokens) {
      const inTitle = title.indexOf(t);
      const inHay = it.haystack.indexOf(t);
      if (inHay === -1) {
        ok = false;
        break;
      }
      if (inTitle === 0) score += 12;
      else if (inTitle > 0 && title[inTitle - 1] === " ") score += 9;
      else if (inTitle > 0) score += 5;
      else if (inHay === 0 || it.haystack[inHay - 1] === " ") score += 3;
      else score += 1;
    }
    if (!ok) continue;
    if (title === q) score += 20;
    if (it.group === "Applications") score += 2;
    scored.push({ item: it, score });
  }

  return scored
    .sort((a, b) => b.score - a.score || a.item.title.length - b.item.title.length)
    .slice(0, limit)
    .map((s) => s.item);
}
