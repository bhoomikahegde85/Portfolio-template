"use client";

import { ChevronLeft, Folder, PenLine } from "lucide-react";
import { useState } from "react";
import { portfolio } from "@/data/portfolio";
import { SearchField, SidebarItem, SidebarSection, SplitView, Toolbar, ToolbarButton } from "@/components/ui/AppLayout";
import { cx } from "@/components/ui/primitives";
import { useWindowContext } from "@/components/desktop/WindowFrame";
import type { AppProps } from "@/components/desktop/AppContent";

type FolderId = "all" | "written" | "drafts";

export default function Notes({ payload }: AppProps) {
  return <NotesView key={payload.nonce} focus={payload.focus} />;
}

/** Notes-style three panes: folders, note list, reading pane. */
function NotesView({ focus }: { focus?: string }) {
  const { compact } = useWindowContext();
  const { notes } = portfolio;
  const [folder, setFolder] = useState<FolderId>("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<string | null>(notes.find((n) => n.id === focus)?.id ?? (compact ? null : notes[0]?.id ?? null));

  const inFolder = notes.filter((n) => (folder === "all" ? true : folder === "drafts" ? n.placeholder : !n.placeholder));
  const q = query.trim().toLowerCase();
  const list = inFolder.filter((n) => !q || [n.title, n.kicker, ...n.body, ...(n.items ?? [])].join(" ").toLowerCase().includes(q));
  const current = notes.find((n) => n.id === selected);

  const sidebar = (
    <SidebarSection title="Beyond the Algorithm">
      {(
        [
          ["all", "All Notes", notes.length],
          ["written", "Notes", notes.filter((n) => !n.placeholder).length],
          ["drafts", "Drafts", notes.filter((n) => n.placeholder).length],
        ] as [FolderId, string, number][]
      ).map(([id, label, count]) => (
        <SidebarItem
          key={id}
          icon={<Folder size={15} className="text-[#d9a400]" />}
          label={label}
          selected={folder === id}
          onClick={() => setFolder(id)}
          trailing={<span className="text-[11px] tabular-nums text-faint">{count}</span>}
        />
      ))}
    </SidebarSection>
  );

  const showList = !compact || !current;
  const showReader = !compact || !!current;

  return (
    <SplitView sidebar={sidebar} sidebarWidth={180} showSidebar={!compact}>
      <div className="flex min-h-0 flex-1">
        {showList && (
          <div className={cx("flex min-h-0 flex-col border-r border-line", compact ? "w-full border-r-0" : "w-[250px] shrink-0")}>
            <Toolbar title={folder === "drafts" ? "Drafts" : folder === "written" ? "Notes" : "All Notes"} subtitle={`${list.length} note${list.length === 1 ? "" : "s"}`} />
            <div className="border-b border-line px-2.5 py-2">
              <SearchField value={query} onChange={setQuery} label="Search notes" />
            </div>
            <ul className="scroll-area min-h-0 flex-1 overflow-y-auto p-1.5" aria-label="Notes">
              {list.map((n) => {
                const isSel = selected === n.id;
                return (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => setSelected(n.id)}
                      aria-current={isSel ? "true" : undefined}
                      className={cx("w-full rounded-[7px] px-3 py-2 text-left", isSel ? "bg-[#ffd95c] dark:bg-[#8a6d00]" : "hover:bg-hover")}
                    >
                      <span className="block truncate text-[13px] font-semibold">{n.title}</span>
                      <span className={cx("block truncate text-[12px]", isSel ? "text-[#4d3d00] dark:text-[#ffe9a3]" : "text-faint")}>
                        {n.placeholder ? "Draft, still being written" : n.body[0]}
                      </span>
                    </button>
                  </li>
                );
              })}
              {list.length === 0 && <li className="px-3 py-4 text-[12px] text-faint">No notes match.</li>}
            </ul>
          </div>
        )}
        {showReader && (
          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            <Toolbar
              leading={
                compact ? (
                  <ToolbarButton label="All notes" onClick={() => setSelected(null)}>
                    <ChevronLeft size={18} />
                  </ToolbarButton>
                ) : null
              }
            >
              {current?.placeholder ? (
                <span className="flex items-center gap-1 text-[12px] text-faint">
                  <PenLine size={13} aria-hidden="true" /> Draft
                </span>
              ) : null}
            </Toolbar>
            {current ? (
              <article className="scroll-area min-h-0 flex-1 overflow-y-auto bg-window" aria-labelledby={`note-${current.id}`}>
                <div className="mx-auto max-w-[620px] px-8 pb-12 pt-5 max-sm:px-5">
                  <p className="text-center text-[11.5px] text-faint">{current.kicker}</p>
                  <h1 id={`note-${current.id}`} className="mt-4 text-[24px] font-bold leading-tight tracking-[-0.015em]">
                    {current.title}
                  </h1>
                  <div className={cx("mt-3 space-y-3 text-[15px] leading-[1.6]", current.placeholder && "text-muted")}>
                    {current.body.map((p) => (
                      <p key={p}>{p}</p>
                    ))}
                  </div>
                  {current.items?.length ? (
                    <ul className="mt-3 list-disc space-y-1 pl-5 text-[15px] leading-[1.6] marker:text-[#d9a400]">
                      {current.items.map((it) => (
                        <li key={it}>{it}</li>
                      ))}
                    </ul>
                  ) : null}
                  {current.placeholder && (
                    <p className="mt-6 rounded-[8px] border border-dashed border-line-strong px-3 py-2 text-[12.5px] text-faint">
                      This note is a placeholder and will be written soon.
                    </p>
                  )}
                </div>
              </article>
            ) : (
              <div className="flex flex-1 items-center justify-center text-[13px] text-faint">No note selected</div>
            )}
          </div>
        )}
      </div>
    </SplitView>
  );
}
