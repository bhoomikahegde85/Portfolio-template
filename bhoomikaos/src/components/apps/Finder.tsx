"use client";

import { ArrowUpDown, ChevronLeft, ChevronRight, Clock, FileText, Folder, Heart, LayoutGrid, List, UserRound, AppWindow, GraduationCap, FlaskConical, Briefcase, Code2, BookOpen, Award, Waypoints } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { portfolio } from "@/data/portfolio";
import { fileSystem, KIND_LABEL, resolvePath, walk, type FsFolder, type FsNode } from "@/lib/filesystem";
import { runAction } from "@/lib/actions";
import { APPS } from "@/lib/apps";
import { usePreferences } from "@/store/preferences";
import { useUI } from "@/store/ui";
import { useWindows } from "@/store/windows";
import { AppIcon } from "@/components/icons/AppIcons";
import { DocumentIcon, FolderIcon } from "@/components/icons/FileIcons";
import { PushButton, SearchField, Segmented, SidebarItem, SidebarSection, SplitView, Toolbar, ToolbarButton } from "@/components/ui/AppLayout";
import { cx, EmptyState } from "@/components/ui/primitives";
import { useWindowContext } from "@/components/desktop/WindowFrame";
import type { AppProps } from "@/components/desktop/AppContent";

type Entry = { node: FsNode; path: string[] };
type SortKey = "name" | "kind" | "date";

const SIDEBAR_ICONS: Record<string, ReactNode> = {
  "About Me": <UserRound size={15} />,
  Applications: <AppWindow size={15} />,
  Experience: <Briefcase size={15} />,
  Research: <FlaskConical size={15} />,
  Projects: <Code2 size={15} />,
  Education: <GraduationCap size={15} />,
  "Beyond Work": <Heart size={15} />,
  Publications: <BookOpen size={15} />,
  Skills: <Waypoints size={15} />,
  Certifications: <Award size={15} />,
};

export function NodeIcon({ node, size = 64 }: { node: FsNode; size?: number }) {
  const folderColor = usePreferences((s) => s.folderColor);
  if (node.kind === "folder") return <FolderIcon size={size} color={folderColor} emblem={node.emblem} />;
  if (node.ext === "app" && node.action.type === "app") return <AppIcon id={node.action.app} size={size} />;
  if (node.ext === "pdf") return <AppIcon id="resume" size={size} />;
  return <DocumentIcon size={size} ext={node.ext} />;
}

function kindOf(node: FsNode) {
  return node.kind === "folder" ? KIND_LABEL.folder : KIND_LABEL[node.ext];
}

function initialPath(focus?: string): { path: string[]; selected: string | null } {
  if (!focus) return { path: [], selected: null };
  const parts = focus.split("/").filter(Boolean);
  const node = resolvePath(parts);
  if (!node) return { path: [], selected: null };
  if (node.kind === "folder") return { path: parts, selected: null };
  return { path: parts.slice(0, -1), selected: parts.join("/") };
}

export default function Finder({ payload }: AppProps) {
  return <FinderView key={payload.nonce} focus={payload.focus} />;
}

function FinderView({ focus }: { focus?: string }) {
  const { compact } = useWindowContext();
  const init = initialPath(focus);
  const [history, setHistory] = useState<string[][]>([init.path]);
  const [cursor, setCursor] = useState(0);
  const [selected, setSelected] = useState<string | null>(init.selected);
  const [view, setView] = useState<"grid" | "list">(compact ? "list" : "grid");
  const [sort, setSort] = useState<SortKey>("name");
  const [query, setQuery] = useState("");

  const path = history[cursor];
  const folder = (resolvePath(path) as FsFolder | null) ?? fileSystem;

  const navigate = (next: string[]) => {
    setHistory((h) => [...h.slice(0, cursor + 1), next]);
    setCursor((c) => c + 1);
    setSelected(null);
    setQuery("");
  };

  const searching = query.trim().length > 0;
  const items: Entry[] = useMemo(() => {
    const q = query.trim().toLowerCase();
    const base = q
      ? walk().filter(({ node }) => `${node.name} ${node.description} ${node.kind === "file" ? node.text : ""}`.toLowerCase().includes(q))
      : folder.children.map((node) => ({ node, path: [...path, node.name] }));
    const sorted = [...base];
    if (sort === "name") sorted.sort((a, b) => a.node.name.localeCompare(b.node.name, undefined, { numeric: true }));
    if (sort === "kind") sorted.sort((a, b) => kindOf(a.node).localeCompare(kindOf(b.node)) || a.node.name.localeCompare(b.node.name));
    if (sort === "date")
      sorted.sort((a, b) => ((b.node.kind === "file" ? b.node.sortDate : 0) ?? 0) - ((a.node.kind === "file" ? a.node.sortDate : 0) ?? 0));
    // Folders first, like Finder's default.
    if (sort === "name") sorted.sort((a, b) => Number(b.node.kind === "folder") - Number(a.node.kind === "folder"));
    return sorted;
  }, [query, folder, path, sort]);

  const selectedEntry = items.find((i) => i.path.join("/") === selected);

  const activate = (entry: Entry) => {
    if (entry.node.kind === "folder") navigate(entry.path);
    else runAction(entry.node.action);
  };

  const openSort = (e: React.MouseEvent) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    useUI.getState().openContextMenu(r.left, r.bottom + 4, [
      { heading: "Sort By" },
      { label: "Name", checked: sort === "name", onSelect: () => setSort("name") },
      { label: "Kind", checked: sort === "kind", onSelect: () => setSort("kind") },
      { label: "Date", checked: sort === "date", onSelect: () => setSort("date") },
    ]);
  };

  const fav = ["About Me", "Applications", "Experience", "Research", "Projects", "Education", "Beyond Work"];
  const more = ["Skills", "Certifications"];
  const sidebar = (
    <>
      <SidebarSection title="Favourites">
        {fav.map((name) => (
          <SidebarItem key={name} icon={SIDEBAR_ICONS[name]} label={name} selected={!searching && path.join("/") === name} onClick={() => navigate([name])} />
        ))}
      </SidebarSection>
      <SidebarSection title="Documents">
        <SidebarItem icon={<FileText size={15} />} label="Resume.pdf" onClick={() => runAction({ type: "pdf", title: "Resume.pdf", href: portfolio.profile.resume.href })} />
        <SidebarItem icon={SIDEBAR_ICONS.Publications} label="Publications" selected={!searching && path.join("/") === "Publications"} onClick={() => navigate(["Publications"])} />
      </SidebarSection>
      <SidebarSection title="Locations">
        <SidebarItem icon={<Clock size={15} />} label="Bhoomika" selected={!searching && path.length === 0} onClick={() => navigate([])} />
        {more.map((name) => (
          <SidebarItem key={name} icon={SIDEBAR_ICONS[name]} label={name} selected={!searching && path.join("/") === name} onClick={() => navigate([name])} />
        ))}
      </SidebarSection>
    </>
  );

  const title = searching ? `Searching “${query}”` : path.length ? path[path.length - 1] : "Bhoomika";

  return (
    <SplitView sidebar={sidebar} sidebarWidth={196} showSidebar={!compact}>
      <Toolbar
        title={title}
        leading={
          <div className="flex items-center">
            <ToolbarButton label="Back" disabled={cursor === 0} onClick={() => { setCursor((c) => c - 1); setSelected(null); }}>
              <ChevronLeft size={18} />
            </ToolbarButton>
            <ToolbarButton label="Forward" disabled={cursor >= history.length - 1} onClick={() => { setCursor((c) => c + 1); setSelected(null); }}>
              <ChevronRight size={18} />
            </ToolbarButton>
          </div>
        }
      >
        {!compact && (
          <Segmented
            size="sm"
            label="View"
            value={view}
            onChange={setView}
            options={[
              { value: "grid", label: <LayoutGrid size={14} aria-label="Icons" />, title: "as Icons" },
              { value: "list", label: <List size={14} aria-label="List" />, title: "as List" },
            ]}
          />
        )}
        <button type="button" onClick={openSort} aria-label="Sort" title="Sort by" className="flex h-7 items-center gap-1 rounded-[6px] px-1.5 text-muted hover:bg-hover hover:text-ink">
          <ArrowUpDown size={15} aria-hidden="true" />
        </button>
        <SearchField value={query} onChange={setQuery} className={compact ? "w-32" : "w-44"} label="Search files" />
      </Toolbar>

      <div className="flex min-h-0 flex-1">
        <div className="scroll-area min-w-0 flex-1 overflow-y-auto" onClick={(e) => e.target === e.currentTarget && setSelected(null)}>
          {items.length === 0 ? (
            <EmptyState title={searching ? "No Results" : "Folder is empty"}>{searching ? "Try a different search." : folder.emptyMessage}</EmptyState>
          ) : view === "grid" ? (
            <ul className="grid grid-cols-[repeat(auto-fill,minmax(104px,1fr))] gap-x-2 gap-y-3 p-4" aria-label="Files" onClick={(e) => e.target === e.currentTarget && setSelected(null)}>
              {items.map((entry) => {
                const key = entry.path.join("/");
                const isSel = selected === key;
                return (
                  <li key={key} className="flex justify-center">
                    <button
                      type="button"
                      onClick={() => (compact ? activate(entry) : setSelected(key))}
                      onDoubleClick={() => activate(entry)}
                      onKeyDown={(e) => e.key === "Enter" && activate(entry)}
                      title={entry.node.name}
                      aria-pressed={isSel}
                      className="group flex w-[100px] flex-col items-center gap-1 rounded-[6px] outline-none focus-visible:shadow-none"
                    >
                      <span className={cx("flex h-[70px] w-[76px] items-center justify-center rounded-[6px]", isSel && "bg-[var(--selection-inactive)]")}>
                        <NodeIcon node={entry.node} size={60} />
                      </span>
                      <span
                        className={cx(
                          "line-clamp-2 max-w-full break-words rounded-[4px] px-1 text-center text-[12px] leading-[15px] group-focus-visible:ring-2 group-focus-visible:ring-[var(--accent)]",
                          isSel ? "bg-accent text-accent-contrast" : "text-ink",
                        )}
                      >
                        {entry.node.name}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <table className="w-full table-fixed border-collapse text-left text-[13px]">
              <thead className="sticky top-0 z-10 bg-window text-[11.5px] text-faint">
                <tr className="border-b border-line">
                  {(
                    [
                      ["name", "Name", "w-[52%] pl-4"],
                      ["date", "Date", "w-[22%]"],
                      ["kind", "Kind", ""],
                    ] as [SortKey, string, string][]
                  ).map(([k, label, cls]) => (
                    <th key={k} className={cx("py-1 font-medium", cls)}>
                      <button type="button" onClick={() => setSort(k)} className={cx("hover:text-ink", sort === k && "font-semibold text-ink")}>
                        {label}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((entry, i) => {
                  const key = entry.path.join("/");
                  const isSel = selected === key;
                  const date = entry.node.kind === "file" ? entry.node.date : undefined;
                  return (
                    <tr
                      key={key}
                      className={cx(isSel ? "bg-accent text-accent-contrast" : i % 2 ? "bg-[var(--surface-sunken)]" : "")}
                      onClick={() => (compact ? activate(entry) : setSelected(key))}
                      onDoubleClick={() => activate(entry)}
                    >
                      <td className="py-[3px] pl-4">
                        <button type="button" className="flex w-full items-center gap-2 text-left outline-none" onKeyDown={(e) => e.key === "Enter" && activate(entry)} onFocus={() => setSelected(key)}>
                          <NodeIcon node={entry.node} size={18} />
                          <span className="truncate">{searching ? entry.path.join(" › ") : entry.node.name}</span>
                        </button>
                      </td>
                      <td className={cx("truncate py-[3px] pr-2 tabular-nums", !isSel && "text-faint")}>{date ?? "—"}</td>
                      <td className={cx("truncate py-[3px] pr-3", !isSel && "text-faint")}>{kindOf(entry.node)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {!compact && selectedEntry && <PreviewPane entry={selectedEntry} onOpen={() => activate(selectedEntry)} />}
      </div>

      {/* Path bar + status bar */}
      <div className="flex h-[26px] shrink-0 items-center gap-1 border-t border-line bg-window px-3 text-[11.5px] text-faint">
        <nav aria-label="Path" className="flex min-w-0 items-center gap-0.5">
          {[{ name: "Bhoomika", p: [] as string[] }, ...path.map((n, i) => ({ name: n, p: path.slice(0, i + 1) }))].map((c, i) => (
            <span key={c.p.join("/") || "root"} className="flex min-w-0 items-center">
              {i > 0 && <ChevronRight size={11} className="mx-0.5 shrink-0" aria-hidden="true" />}
              <button type="button" onClick={() => navigate(c.p)} className="flex items-center gap-1 truncate rounded px-1 hover:text-ink">
                <Folder size={11} aria-hidden="true" />
                {c.name}
              </button>
            </span>
          ))}
        </nav>
        <span className="ml-auto shrink-0">
          {items.length} item{items.length === 1 ? "" : "s"}
        </span>
      </div>
    </SplitView>
  );
}

function PreviewPane({ entry, onOpen }: { entry: Entry; onOpen: () => void }) {
  const { node } = entry;
  const app = node.kind === "folder" ? node.app : undefined;
  const date = node.kind === "file" ? node.date : undefined;
  return (
    <aside aria-label="Preview" className="scroll-area hidden w-60 shrink-0 overflow-y-auto border-l border-line p-4 lg:block">
      <div className="flex justify-center py-2">
        <NodeIcon node={node} size={88} />
      </div>
      <h3 className="mt-2 break-words text-center text-[13px] font-semibold">{node.name}</h3>
      <p className="mt-0.5 text-center text-[11.5px] text-faint">{kindOf(node)}</p>
      <dl className="mt-4 space-y-1 border-t border-line pt-3 text-[11.5px]">
        <div className="flex justify-between gap-3">
          <dt className="text-faint">Description</dt>
          <dd className="text-right">{node.description}</dd>
        </div>
        {date && (
          <div className="flex justify-between gap-3">
            <dt className="text-faint">Date</dt>
            <dd className="text-right tabular-nums">{date}</dd>
          </div>
        )}
      </dl>
      {node.kind === "file" && node.ext !== "app" && (
        <pre className="mt-3 max-h-48 overflow-hidden whitespace-pre-wrap rounded-[6px] bg-[var(--surface-sunken)] p-2.5 font-sans text-[11px] leading-relaxed text-muted [mask-image:linear-gradient(to_bottom,black_70%,transparent)]">
          {node.text}
        </pre>
      )}
      <div className="mt-4 flex flex-col gap-1.5">
        <PushButton primary onClick={onOpen}>
          Open
        </PushButton>
        {app && <PushButton onClick={() => useWindows.getState().open(app)}>Open in {APPS[app].title}</PushButton>}
      </div>
    </aside>
  );
}
