"use client";

import { AnimatePresence, motion } from "framer-motion";
import { BriefcaseBusiness, Copy, Download, Keyboard, LayoutGrid, Link2, Monitor, Rows3, Search, SunMoon, UserRound } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { runAction } from "@/lib/actions";
import { SPRING_POP } from "@/lib/motion";
import { GROUP_ORDER, search, searchIndex, type CommandId, type SearchItem } from "@/lib/search";
import { useUI } from "@/store/ui";
import { AppIcon } from "@/components/icons/AppIcons";
import { cx } from "@/components/ui/primitives";

const COMMAND_ICONS: Record<CommandId, typeof Search> = {
  "toggle-theme": SunMoon,
  recruiter: BriefcaseBusiness,
  "download-resume": Download,
  "copy-email": Copy,
  "show-desktop": Monitor,
  welcome: UserRound,
  shortcuts: Keyboard,
  "mission-control": Rows3,
  launchpad: LayoutGrid,
};

function ResultIcon({ item, size = 22 }: { item: SearchItem; size?: number }) {
  if (item.action.type === "command") {
    if (item.action.command === "download-resume") return <AppIcon id="resume" size={size} />;
    if (item.action.command === "recruiter") return <AppIcon id="recruiter" size={size} />;
    if (item.action.command === "launchpad") return <AppIcon id="launchpad" size={size} />;
    const I = COMMAND_ICONS[item.action.command];
    return (
      <span className="flex items-center justify-center rounded-[6px] bg-[rgba(0,0,0,0.08)] dark:bg-[rgba(255,255,255,0.12)]" style={{ width: size, height: size }}>
        <I size={size * 0.6} aria-hidden="true" />
      </span>
    );
  }
  if (item.action.type === "url") {
    return (
      <span className="flex items-center justify-center rounded-[6px] bg-[#2f7cf6] text-white" style={{ width: size, height: size }}>
        <Link2 size={size * 0.6} aria-hidden="true" />
      </span>
    );
  }
  return item.icon ? <AppIcon id={item.icon} size={size} /> : null;
}

/** Floating Spotlight bar near the top centre; no full-screen dimming. */
export function Spotlight() {
  const open = useUI((s) => s.spotlightOpen);
  const setSpotlight = useUI((s) => s.setSpotlight);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  const results = useMemo(() => (query.trim() ? search(query, 40) : []), [query]);
  const suggestions = useMemo(() => {
    const idx = searchIndex();
    return [...idx.filter((i) => i.group === "Applications"), ...idx.filter((i) => ["cmd:recruiter", "cmd:resume", "cmd:email"].includes(i.id))];
  }, []);

  const grouped = useMemo(() => {
    const groups = new Map<string, SearchItem[]>();
    for (const g of GROUP_ORDER) groups.set(g, []);
    for (const r of results) groups.get(r.group)!.push(r);
    const ordered = [...groups.entries()].filter(([, v]) => v.length);
    if (results[0]) ordered.sort(([a], [b]) => (a === results[0].group ? -1 : b === results[0].group ? 1 : 0));
    return ordered;
  }, [results]);

  const flat = useMemo(() => grouped.flatMap(([, items]) => items), [grouped]);
  const current = flat[active];

  useEffect(() => {
    if (open) {
      returnFocus.current = document.activeElement as HTMLElement;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reset on open
      setQuery("");
      setActive(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    } else {
      const el = returnFocus.current;
      requestAnimationFrame(() => {
        if (document.activeElement === document.body) el?.focus?.();
      });
    }
  }, [open]);

  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const choose = (item: SearchItem | undefined) => {
    if (!item) return;
    setSpotlight(false);
    runAction(item.action);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, flat.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      choose(flat[active]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setSpotlight(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[9600]" onPointerDown={(e) => e.target === e.currentTarget && setSpotlight(false)}>
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Spotlight search"
            className="material-hud absolute left-1/2 top-[19vh] w-[min(680px,calc(100vw-32px))] -translate-x-1/2 overflow-hidden rounded-[13px] text-ink"
            style={{ boxShadow: "0 0 0 0.5px rgba(0,0,0,0.25), inset 0 0 0 0.5px var(--glass-edge), 0 24px 60px rgba(0,0,0,0.3)" }}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.12 } }}
            transition={SPRING_POP}
          >
            <div className="flex h-[52px] items-center gap-3 px-4">
              <Search size={21} strokeWidth={1.8} className="shrink-0 text-faint" aria-hidden="true" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActive(0);
                }}
                onKeyDown={onKeyDown}
                placeholder="Spotlight Search"
                aria-label="Search the portfolio"
                role="combobox"
                aria-expanded={flat.length > 0}
                aria-controls="spotlight-results"
                aria-activedescendant={current ? `sr-${current.id}` : undefined}
                autoComplete="off"
                spellCheck={false}
                className="h-full flex-1 bg-transparent text-[22px] font-light tracking-[-0.01em] text-ink outline-none placeholder:text-faint focus-visible:[box-shadow:none]"
              />
            </div>

            {!query.trim() ? (
              <div className="border-t border-line px-3 pb-3 pt-2.5">
                <p className="px-1 pb-2 text-[11px] font-semibold text-faint">Suggestions</p>
                <div className="grid grid-cols-5 gap-1 sm:grid-cols-7">
                  {suggestions.map((item) => (
                    <button key={item.id} type="button" onClick={() => choose(item)} className="flex flex-col items-center gap-1 rounded-[8px] p-1.5 hover:bg-hover" title={item.subtitle}>
                      <ResultIcon item={item} size={40} />
                      <span className="w-full truncate text-center text-[11px]">{item.title}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : flat.length === 0 ? (
              <p className="border-t border-line px-4 py-6 text-center text-[13px] text-muted">No results for “{query}”.</p>
            ) : (
              <div className="flex max-h-[min(400px,52vh)] border-t border-line">
                <div ref={listRef} id="spotlight-results" role="listbox" aria-label="Results" className="scroll-area min-w-0 flex-[1.1] overflow-y-auto p-1.5">
                  {grouped.map(([group, items]) => (
                    <div key={group} role="group" aria-label={group}>
                      <div className="px-2 pb-0.5 pt-1.5 text-[11px] font-semibold text-faint">{group}</div>
                      {items.map((item) => {
                        const i = flat.indexOf(item);
                        const isActive = i === active;
                        return (
                          <div
                            key={item.id}
                            id={`sr-${item.id}`}
                            role="option"
                            aria-selected={isActive}
                            data-index={i}
                            onPointerMove={() => active !== i && setActive(i)}
                            onClick={() => choose(item)}
                            className={cx("flex h-[30px] cursor-default items-center gap-2 rounded-[6px] px-2", isActive ? "bg-accent text-accent-contrast" : "")}
                          >
                            <ResultIcon item={item} size={20} />
                            <span className="min-w-0 flex-1 truncate text-[13px]">{item.title}</span>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
                {current && (
                  <div className="hidden w-[46%] shrink-0 flex-col items-center border-l border-line p-5 text-center sm:flex">
                    <ResultIcon item={current} size={64} />
                    <p className="mt-3 text-[14px] font-semibold leading-snug">{current.title}</p>
                    <p className="mt-1 text-[12px] text-muted">{current.subtitle}</p>
                    <p className="mt-auto pt-4 text-[11px] text-faint">{current.action.type === "url" ? "Press Return to open link" : "Press Return to open"}</p>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
