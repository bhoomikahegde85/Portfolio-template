"use client";

import { ChevronDown, ChevronLeft, ChevronRight, Files, GitBranch, Search, Settings, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { portfolio } from "@/data/portfolio";
import type { Experience } from "@/data/types";
import { useUI } from "@/store/ui";
import { useWindows } from "@/store/windows";
import { cx } from "@/components/ui/primitives";
import { useWindowContext } from "@/components/desktop/WindowFrame";
import type { AppProps } from "@/components/desktop/AppContent";

/**
 * Experience, opened as a project in a code editor: an explorer of role files,
 * tabs, line numbers, Markdown syntax colours, a minimap and a status bar.
 * Every file is generated from `portfolio.experience`.
 */

/* ───────────── Theme (a dark editor palette) ───────────── */
const C = {
  bg: "#1f1f1f",
  side: "#181818",
  border: "#2b2b2b",
  text: "#cccccc",
  dim: "#9d9d9d",
  gutter: "#6e7681",
  accent: "#0078d4",
  key: "#9cdcfe",
  str: "#ce9178",
  num: "#b5cea8",
  head: "#569cd6",
  punct: "#808080",
  list: "#6796e6",
  sel: "#04395e",
};

type LineKind = "fm-delim" | "fm" | "h1" | "h2" | "li" | "p" | "blank" | "json";
interface Line {
  text: string;
  kind: LineKind;
}
interface EditorFile {
  path: string;
  name: string;
  lang: "Markdown" | "JSON";
  folder: string[];
  expId?: string;
  lines: Line[];
}

const GROUPS: { kind: Experience["kind"]; folder: string }[] = [
  { kind: "full-time", folder: "full-time" },
  { kind: "internship", folder: "internships" },
  { kind: "teaching", folder: "teaching" },
];

const fileName = (e: Experience) =>
  `${e.organisation
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")}.md`;

function roleFile(e: Experience, folder: string): EditorFile {
  const L: Line[] = [];
  const push = (text: string, kind: LineKind) => L.push({ text, kind });
  push("---", "fm-delim");
  push(`role: ${e.role}`, "fm");
  push(`company: ${e.organisation}`, "fm");
  push(`period: ${e.start} – ${e.end}`, "fm");
  push(`type: ${e.kind}`, "fm");
  push(`stack: [${e.technologies.join(", ")}]`, "fm");
  push("---", "fm-delim");
  push("", "blank");
  push(`# ${e.role} @ ${e.organisation}`, "h1");
  push("", "blank");
  for (const para of e.story ?? [e.summary]) {
    push(para, "p");
    push("", "blank");
  }
  const section = (title: string, items: string[]) => {
    if (!items.length) return;
    push(`## ${title}`, "h2");
    push("", "blank");
    for (const it of items) push(`- ${it}`, "li");
    push("", "blank");
  };
  section("What I owned", e.responsibilities);
  section("What I built", e.contributions);
  section("Highlights", e.achievements);
  while (L.length && L[L.length - 1].kind === "blank") L.pop();
  return { path: `experience/${folder}/${fileName(e)}`, name: fileName(e), lang: "Markdown", folder: ["experience", folder], expId: e.id, lines: L };
}

function buildFiles(): EditorFile[] {
  const { experience, profile } = portfolio;
  const readme: Line[] = [
    { text: "# Experience", kind: "h1" },
    { text: "", kind: "blank" },
    ...profile.summary.flatMap((p) => [
      { text: p, kind: "p" as LineKind },
      { text: "", kind: "blank" as LineKind },
    ]),
    { text: "## Roles", kind: "h2" },
    { text: "", kind: "blank" },
    ...experience.map((e) => ({ text: `- ${e.role} @ ${e.organisation} (${e.start} – ${e.end})`, kind: "li" as LineKind })),
    { text: "", kind: "blank" },
    { text: "Open a file in the explorer to read about a role.", kind: "p" },
  ];
  const stack = JSON.stringify(Object.fromEntries(experience.map((e) => [e.organisation, e.technologies])), null, 2)
    .split("\n")
    .map((text) => ({ text, kind: "json" as LineKind }));
  return [
    { path: "README.md", name: "README.md", lang: "Markdown", folder: [], lines: readme },
    ...GROUPS.flatMap((g) => experience.filter((e) => e.kind === g.kind).map((e) => roleFile(e, g.folder))),
    { path: "stack.json", name: "stack.json", lang: "JSON", folder: [], lines: stack },
  ];
}

/* ───────────── Syntax colouring ───────────── */

function withNumbers(text: string, base: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(`[^`]+`)|(Recall@\d|\b\d[\d,.]*(?:K\+|\+|%)?)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(<span key={i++} style={{ color: base }}>{text.slice(last, m.index)}</span>);
    out.push(<span key={i++} style={{ color: m[1] ? C.str : C.num }}>{m[0]}</span>);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(<span key={i++} style={{ color: base }}>{text.slice(last)}</span>);
  return out;
}

function renderLine(line: Line): ReactNode {
  const t = line.text;
  switch (line.kind) {
    case "blank":
      return "​";
    case "fm-delim":
      return <span style={{ color: C.punct }}>{t}</span>;
    case "fm": {
      const i = t.indexOf(":");
      const val = t.slice(i + 1).trim();
      return (
        <>
          <span style={{ color: C.key }}>{t.slice(0, i)}</span>
          <span style={{ color: C.punct }}>: </span>
          {val.startsWith("[") ? (
            <>
              <span style={{ color: "#ffd700" }}>[</span>
              <span style={{ color: C.str }}>{val.slice(1, -1)}</span>
              <span style={{ color: "#ffd700" }}>]</span>
            </>
          ) : (
            <span style={{ color: C.str }}>{val}</span>
          )}
        </>
      );
    }
    case "h1":
    case "h2":
      return <span style={{ color: C.head, fontWeight: 700 }}>{t}</span>;
    case "li":
      return (
        <>
          <span style={{ color: C.list }}>-</span>
          {withNumbers(t.slice(1), C.text)}
        </>
      );
    case "json": {
      const parts: ReactNode[] = [];
      const re = /("(?:[^"\\]|\\.)*")(\s*:)?|([{}[\],])/g;
      let last = 0;
      let m: RegExpExecArray | null;
      let k = 0;
      while ((m = re.exec(t))) {
        if (m.index > last) parts.push(<span key={k++}>{t.slice(last, m.index)}</span>);
        if (m[1]) {
          parts.push(<span key={k++} style={{ color: m[2] ? C.key : C.str }}>{m[1]}</span>);
          if (m[2]) parts.push(<span key={k++} style={{ color: C.text }}>{m[2]}</span>);
        } else parts.push(<span key={k++} style={{ color: m[3] === "[" || m[3] === "]" ? "#da70d6" : "#ffd700" }}>{m[3]}</span>);
        last = m.index + m[0].length;
      }
      parts.push(<span key={k++}>{t.slice(last)}</span>);
      return parts;
    }
    default:
      return withNumbers(t, C.text);
  }
}

const minimapColor = (k: LineKind) => (k === "h1" || k === "h2" ? C.head : k === "fm" || k === "json" ? C.key : k === "li" ? "#8b8b8b" : "#6b6b6b");

function FileBadge({ lang }: { lang: EditorFile["lang"] }) {
  return (
    <span className="w-4 shrink-0 text-center font-mono text-[10px] font-bold" style={{ color: lang === "JSON" ? "#cbcb41" : "#519aba" }}>
      {lang === "JSON" ? "{}" : "M↓"}
    </span>
  );
}

/* ───────────── App ───────────── */

export default function ExperienceApp({ payload }: AppProps) {
  return <Editor key={payload.nonce} focus={payload.focus} />;
}

function Editor({ focus }: { focus?: string }) {
  const { compact } = useWindowContext();
  const files = useMemo(() => buildFiles(), []);
  const byPath = useMemo(() => new Map(files.map((f) => [f.path, f])), [files]);
  const firstRole = files.find((f) => f.expId === portfolio.experience[0]?.id)?.path;
  const focused = focus ? files.find((f) => f.expId === focus)?.path : undefined;
  const initial = focused ?? (compact ? null : firstRole ?? "README.md");

  const [view, setView] = useState<"explorer" | "search">("explorer");
  const [tabs, setTabs] = useState<string[]>(initial ? Array.from(new Set(["README.md", initial])) : []);
  const [active, setActive] = useState<string | null>(initial);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [cursorLine, setCursorLine] = useState(1);
  const [query, setQuery] = useState("");
  const [scroll, setScroll] = useState({ top: 0, height: 1, client: 1 });
  const editorRef = useRef<HTMLDivElement>(null);

  const file = active ? byPath.get(active) : undefined;

  const open = (path: string, line = 1) => {
    setTabs((t) => (t.includes(path) ? t : [...t, path]));
    setActive(path);
    setCursorLine(line);
    requestAnimationFrame(() => {
      const el = editorRef.current;
      if (!el) return;
      const target = el.querySelector<HTMLElement>(`[data-line="${line}"]`);
      el.scrollTop = target && line > 1 ? Math.max(0, target.offsetTop - 80) : 0;
    });
  };

  const closeTab = (path: string) => {
    const next = tabs.filter((p) => p !== path);
    setTabs(next);
    if (active === path) setActive(next[next.length - 1] ?? null);
  };

  useEffect(() => {
    const el = editorRef.current;
    if (el) setScroll({ top: el.scrollTop, height: el.scrollHeight, client: el.clientHeight });
  }, [active]);

  const q = query.trim().toLowerCase();
  const results = useMemo(() => {
    if (q.length < 2) return [];
    return files
      .map((f) => ({ f, hits: f.lines.map((l, i) => ({ l, n: i + 1 })).filter(({ l }) => l.text.toLowerCase().includes(q)) }))
      .filter((r) => r.hits.length);
  }, [q, files]);

  const toggle = (k: string) =>
    setCollapsed((s) => {
      const n = new Set(s);
      if (n.has(k)) n.delete(k);
      else n.add(k);
      return n;
    });

  const row =
    "flex h-[22px] w-full items-center gap-1 pr-2 text-left text-[13px] hover:bg-[#2a2d2e] focus-visible:shadow-none focus-visible:outline focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-[#0078d4]";
  const fileRow = (f: EditorFile, depth: number) => (
    <button
      key={f.path}
      type="button"
      onClick={() => open(f.path)}
      className={row}
      style={{ paddingLeft: 8 + depth * 12, background: active === f.path ? C.sel : undefined, color: C.text }}
      aria-current={active === f.path ? "true" : undefined}
    >
      <span className="w-4 shrink-0" />
      <FileBadge lang={f.lang} />
      <span className="truncate">{f.name}</span>
    </button>
  );
  const folderRow = (key: string, label: string, depth: number) => (
    <button key={key} type="button" onClick={() => toggle(key)} aria-expanded={!collapsed.has(key)} className={row} style={{ paddingLeft: 8 + depth * 12, color: C.text }}>
      {collapsed.has(key) ? <ChevronRight size={14} className="shrink-0" /> : <ChevronDown size={14} className="shrink-0" />}
      <span className="truncate">{label}</span>
    </button>
  );

  const paneTitle = (t: string) => (
    <p className="flex h-[35px] items-center px-5 text-[11px] font-medium uppercase tracking-wide" style={{ color: C.dim }}>
      {t}
    </p>
  );

  const explorer = (
    <div>
      {paneTitle("Explorer")}
      {folderRow("root", "BHOOMIKA", 0)}
      {!collapsed.has("root") && (
        <>
          {folderRow("experience", "experience", 1)}
          {!collapsed.has("experience") &&
            GROUPS.map((g) => {
              const inGroup = files.filter((f) => f.folder[1] === g.folder);
              if (!inGroup.length) return null;
              const key = `experience/${g.folder}`;
              return (
                <div key={key}>
                  {folderRow(key, g.folder, 2)}
                  {!collapsed.has(key) && inGroup.map((f) => fileRow(f, 3))}
                </div>
              );
            })}
          {fileRow(byPath.get("README.md")!, 1)}
          {fileRow(byPath.get("stack.json")!, 1)}
        </>
      )}
    </div>
  );

  const searchPane = (
    <div>
      {paneTitle("Search")}
      <div className="px-3 pb-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search"
          aria-label="Search all files"
          className="h-[26px] w-full rounded-[2px] px-2 text-[13px] outline-none focus-visible:shadow-none"
          style={{ background: "#313131", color: C.text, border: `1px solid ${query ? C.accent : "#3c3c3c"}` }}
        />
        {q.length >= 2 && (
          <p className="mt-2 text-[12px]" style={{ color: C.dim }}>
            {results.reduce((n, r) => n + r.hits.length, 0)} results in {results.length} files
          </p>
        )}
      </div>
      {results.map(({ f, hits }) => (
        <div key={f.path}>
          <div className="flex h-[22px] items-center gap-1 px-3 text-[13px]" style={{ color: C.text }}>
            <FileBadge lang={f.lang} /> {f.name}
            <span className="ml-auto rounded-full px-1.5 text-[11px]" style={{ background: "#616161", color: "#fff" }}>
              {hits.length}
            </span>
          </div>
          {hits.slice(0, 8).map(({ l, n }) => {
            const i = l.text.toLowerCase().indexOf(q);
            const start = Math.max(0, i - 24);
            return (
              <button key={n} type="button" onClick={() => open(f.path, n)} className="block w-full truncate py-[2px] pl-8 pr-3 text-left text-[12.5px] hover:bg-[#2a2d2e]" style={{ color: C.dim }}>
                {start > 0 ? "…" : ""}
                {l.text.slice(start, i)}
                <mark style={{ background: "rgba(234,92,0,0.4)", color: C.text }}>{l.text.slice(i, i + q.length)}</mark>
                {l.text.slice(i + q.length, i + 80)}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );

  const showSidebar = !compact || !active;
  const showEditor = !compact || !!active;
  const heading = file ? [...file.lines.slice(0, cursorLine)].reverse().find((l) => l.kind === "h1" || l.kind === "h2") : undefined;
  const thumb = scroll.height > scroll.client ? { top: (scroll.top / scroll.height) * 100, h: (scroll.client / scroll.height) * 100 } : null;

  return (
    <div className="flex h-full min-h-0 flex-col" style={{ background: C.bg, color: C.text }}>
      {/* Title bar with the command centre */}
      <div data-drag-region className="relative flex h-[35px] shrink-0 items-center justify-center border-b" style={{ background: C.side, borderColor: C.border }}>
        {compact ? (
          <span className="text-[12px]" style={{ color: C.dim }}>
            bhoomika — experience
          </span>
        ) : (
          <button
            type="button"
            onClick={() => useUI.getState().setSpotlight(true)}
            className="flex h-[22px] w-[min(380px,46%)] items-center justify-center gap-2 rounded-[6px] text-[12px] focus-visible:shadow-none"
            style={{ background: "#2a2a2a", border: "1px solid #3c3c3c", color: C.dim }}
          >
            <Search size={12} aria-hidden="true" /> bhoomika — experience
          </button>
        )}
      </div>

      <div className="flex min-h-0 flex-1">
        {!compact && (
          <nav aria-label="Activity bar" className="flex w-12 shrink-0 flex-col items-center border-r" style={{ background: C.side, borderColor: C.border }}>
            {(
              [
                ["explorer", "Explorer", Files],
                ["search", "Search", Search],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                aria-label={label}
                title={label}
                aria-pressed={view === id}
                onClick={() => setView(id)}
                className="relative flex h-12 w-12 items-center justify-center hover:text-white focus-visible:shadow-none"
                style={{ color: view === id ? "#ffffff" : "#868686" }}
              >
                {view === id && <span className="absolute left-0 top-0 h-full w-[2px] bg-white" />}
                <Icon size={22} strokeWidth={1.5} aria-hidden="true" />
              </button>
            ))}
            <div className="flex-1" />
            <button
              type="button"
              aria-label="Open System Settings"
              title="Settings"
              onClick={() => useWindows.getState().open("settings")}
              className="flex h-12 w-12 items-center justify-center hover:text-white focus-visible:shadow-none"
              style={{ color: "#868686" }}
            >
              <Settings size={21} strokeWidth={1.5} aria-hidden="true" />
            </button>
          </nav>
        )}

        {showSidebar && (
          <aside className={cx("scroll-area overflow-y-auto border-r", compact ? "w-full" : "w-[240px] shrink-0")} style={{ background: C.side, borderColor: C.border }}>
            {view === "search" && !compact ? searchPane : explorer}
          </aside>
        )}

        {showEditor && (
          <div className="flex min-w-0 flex-1 flex-col">
            <div role="tablist" aria-label="Open files" className="scroll-area flex h-[35px] shrink-0 overflow-x-auto" style={{ background: C.side }}>
              {compact && (
                <button type="button" aria-label="Back to explorer" onClick={() => setActive(null)} className="flex w-9 shrink-0 items-center justify-center" style={{ color: C.text }}>
                  <ChevronLeft size={18} />
                </button>
              )}
              {tabs.map((p) => {
                const f = byPath.get(p)!;
                const isActive = p === active;
                return (
                  <div
                    key={p}
                    role="tab"
                    aria-selected={isActive}
                    className="group flex shrink-0 items-center gap-1.5 border-r pl-3 pr-1.5 text-[13px]"
                    style={{ background: isActive ? C.bg : C.side, color: isActive ? "#ffffff" : C.dim, borderColor: C.border, boxShadow: isActive ? `inset 0 1px 0 ${C.accent}` : undefined }}
                  >
                    <button type="button" onClick={() => open(p)} className="flex items-center gap-1.5 focus-visible:shadow-none">
                      <FileBadge lang={f.lang} />
                      {f.name}
                    </button>
                    <button
                      type="button"
                      aria-label={`Close ${f.name}`}
                      onClick={() => closeTab(p)}
                      className={cx("flex h-5 w-5 items-center justify-center rounded hover:bg-[#3c3c3c] focus-visible:shadow-none", !isActive && "opacity-0 group-hover:opacity-100")}
                    >
                      <X size={14} aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
              <div className="flex-1" />
            </div>

            {file ? (
              <>
                <nav aria-label="Breadcrumbs" className="flex h-[22px] shrink-0 items-center gap-1 overflow-hidden px-4 text-[12.5px]" style={{ color: C.dim }}>
                  {[...file.folder, file.name].map((seg, i) => (
                    <span key={i} className="flex shrink-0 items-center gap-1">
                      {i > 0 && <ChevronRight size={12} aria-hidden="true" />}
                      {seg}
                    </span>
                  ))}
                  {heading && (
                    <span className="flex min-w-0 items-center gap-1">
                      <ChevronRight size={12} aria-hidden="true" />
                      <span className="truncate">{heading.text}</span>
                    </span>
                  )}
                </nav>
                <div className="relative min-h-0 flex-1">
                  <div
                    ref={editorRef}
                    onScroll={(e) => setScroll({ top: e.currentTarget.scrollTop, height: e.currentTarget.scrollHeight, client: e.currentTarget.clientHeight })}
                    className="scroll-area h-full overflow-y-auto pb-[30vh] font-mono text-[13px] leading-[20px]"
                    aria-label={`${file.name} contents`}
                  >
                    {file.lines.map((l, i) => {
                      const n = i + 1;
                      const cur = n === cursorLine;
                      return (
                        <div key={i} data-line={n} onClick={() => setCursorLine(n)} className="flex cursor-text" style={{ background: cur ? "rgba(255,255,255,0.04)" : undefined }}>
                          <span className={cx("shrink-0 select-none text-right", compact ? "w-9 pr-2" : "w-[58px] pr-5")} style={{ color: cur ? C.text : C.gutter }}>
                            {n}
                          </span>
                          <span className={cx("min-w-0 flex-1 whitespace-pre-wrap break-words", compact ? "pr-3" : "pr-[92px]")}>{renderLine(l)}</span>
                        </div>
                      );
                    })}
                  </div>
                  {!compact && (
                    <div
                      aria-hidden="true"
                      className="absolute right-[14px] top-0 h-full w-[64px] cursor-pointer"
                      onClick={(e) => {
                        const r = e.currentTarget.getBoundingClientRect();
                        const el = editorRef.current;
                        if (el) el.scrollTop = ((e.clientY - r.top) / r.height) * el.scrollHeight - el.clientHeight / 2;
                      }}
                    >
                      <div className="pt-1">
                        {file.lines.map((l, i) => (
                          <div key={i} className="h-[3px]">
                            {l.text && <div className="h-[2px] rounded-[1px] opacity-60" style={{ width: Math.min(60, Math.max(4, l.text.length * 0.55)), background: minimapColor(l.kind) }} />}
                          </div>
                        ))}
                      </div>
                      {thumb && <div className="absolute inset-x-0" style={{ top: `${thumb.top}%`, height: `${thumb.h}%`, background: "rgba(121,121,121,0.2)" }} />}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 text-[13px]" style={{ color: C.dim }}>
                <p>No file open.</p>
                <button type="button" onClick={() => open("README.md")} className="hover:underline" style={{ color: "#3794ff" }}>
                  Open README.md
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <footer className="flex h-[22px] shrink-0 items-center gap-3 px-2 text-[12px] text-white" style={{ background: C.accent }}>
        <span className="flex items-center gap-1">
          <GitBranch size={13} aria-hidden="true" /> main
        </span>
        <span className="hidden sm:inline">{portfolio.experience.length} roles</span>
        <span className="ml-auto">{file ? `Ln ${cursorLine}, Col 1` : ""}</span>
        <span className="hidden sm:inline">Spaces: 2</span>
        <span className="hidden sm:inline">UTF-8</span>
        <span>{file?.lang ?? ""}</span>
      </footer>
    </div>
  );
}
