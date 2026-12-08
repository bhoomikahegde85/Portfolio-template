"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { portfolio } from "@/data/portfolio";
import { useWindows } from "@/store/windows";
import { PushButton, Segmented, SidebarSection, SplitView, Toolbar, ToolbarButton } from "@/components/ui/AppLayout";
import { cx } from "@/components/ui/primitives";
import { useWindowContext } from "@/components/desktop/WindowFrame";
import type { AppProps } from "@/components/desktop/AppContent";
import type { AppId } from "@/lib/apps";

/**
 * Calendar of real career milestones. The portfolio only records months
 * (roles) or years (publications, education), so events are placed at that
 * precision — never on an invented day.
 */

type CalendarKind = "work" | "research" | "education";

interface Milestone {
  id: string;
  title: string;
  kind: CalendarKind;
  year: number;
  /** 0-11, or null when only the year is known. */
  month: number | null;
  open: { app: AppId; focus?: string };
}

const CAL: Record<CalendarKind, { label: string; color: string }> = {
  work: { label: "Work", color: "#0a84ff" },
  research: { label: "Research", color: "#af52de" },
  education: { label: "Education", color: "#34c759" },
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const LONG_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function parse(label: string): { year: number; month: number | null } | null {
  const m = /(?:([A-Za-z]{3})[a-z]*\s+)?(\d{4})/.exec(label);
  if (!m) return null;
  const month = m[1] ? MONTHS.findIndex((x) => x.toLowerCase() === m[1].toLowerCase()) : -1;
  return { year: Number(m[2]), month: month >= 0 ? month : null };
}

function buildMilestones(): Milestone[] {
  const out: Milestone[] = [];
  for (const e of portfolio.experience) {
    const s = parse(e.start);
    if (s) out.push({ id: `${e.id}-start`, title: `Started: ${e.role}, ${e.organisation}`, kind: e.kind === "teaching" ? "education" : "work", ...s, open: { app: "experience", focus: e.id } });
    const end = e.end !== "Present" ? parse(e.end) : null;
    if (end) out.push({ id: `${e.id}-end`, title: `Finished: ${e.role}, ${e.organisation}`, kind: e.kind === "teaching" ? "education" : "work", ...end, open: { app: "experience", focus: e.id } });
  }
  for (const r of portfolio.research) {
    if (!r.year) continue;
    const verb = r.status === "published" ? "Published" : r.status === "accepted" ? "Accepted" : r.status === "preprint" ? "Preprint" : "In progress";
    out.push({ id: `${r.id}-pub`, title: `${verb}: ${r.shortTitle}${r.venue && r.venue.length < 12 ? ` (${r.venue})` : ""}`, kind: "research", year: Number(r.year), month: null, open: { app: "research", focus: r.id } });
  }
  for (const ed of portfolio.education) {
    out.push({ id: `${ed.id}-start`, title: `Began ${ed.degree} at ${ed.institution}`, kind: "education", year: Number(ed.start), month: null, open: { app: "about", focus: "education" } });
    out.push({ id: `${ed.id}-end`, title: `${ed.degree} completed, ${ed.institution}`, kind: "education", year: Number(ed.end), month: null, open: { app: "about", focus: "education" } });
  }
  return out.sort((a, b) => b.year * 12 + (b.month ?? -1) - (a.year * 12 + (a.month ?? -1)));
}

export default function Calendar(/* eslint-disable-line @typescript-eslint/no-unused-vars */ _props: AppProps) {
  const { compact } = useWindowContext();
  const [today, setToday] = useState<Date | null>(null);
  const [cursor, setCursor] = useState<{ y: number; m: number } | null>(null);
  const [view, setView] = useState<"month" | "year">("month");
  const [enabled, setEnabled] = useState<Record<CalendarKind, boolean>>({ work: true, research: true, education: true });
  const milestones = useMemo(() => buildMilestones(), []);

  useEffect(() => {
    const now = new Date();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the visitor's date is only known on the client
    setToday(now);
    setCursor({ y: now.getFullYear(), m: now.getMonth() });
  }, []);

  if (!today || !cursor) return null;

  const visible = milestones.filter((m) => enabled[m.kind]);
  const monthEvents = visible.filter((m) => m.year === cursor.y && m.month === cursor.m);
  const yearEvents = visible.filter((m) => m.year === cursor.y);
  const shift = (d: number) =>
    setCursor((c) => {
      if (!c) return c;
      if (view === "year") return { y: c.y + d, m: c.m };
      const t = c.y * 12 + c.m + d;
      return { y: Math.floor(t / 12), m: ((t % 12) + 12) % 12 };
    });

  const open = (m: Milestone) => useWindows.getState().open(m.open.app, m.open.focus ? { focus: m.open.focus } : {});

  // Month grid starting Monday.
  const first = new Date(cursor.y, cursor.m, 1);
  const offset = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(cursor.y, cursor.m + 1, 0).getDate();
  const cells = Array.from({ length: 42 }, (_, i) => {
    const d = new Date(cursor.y, cursor.m, i - offset + 1);
    return { d, inMonth: d.getMonth() === cursor.m };
  });
  const isToday = (d: Date) => d.toDateString() === today.toDateString();

  const sidebar = (
    <>
      <SidebarSection title="Calendars">
        {(Object.keys(CAL) as CalendarKind[]).map((k) => (
          <li key={k}>
            <label className="flex h-[26px] items-center gap-2 rounded-[6px] px-2 text-[13px] hover:bg-hover">
              <input
                type="checkbox"
                checked={enabled[k]}
                onChange={(e) => setEnabled((s) => ({ ...s, [k]: e.target.checked }))}
                className="h-[14px] w-[14px] rounded-[4px]"
                style={{ accentColor: CAL[k].color }}
              />
              {CAL[k].label}
            </label>
          </li>
        ))}
      </SidebarSection>
      <SidebarSection title="All milestones">
        {visible.map((m) => (
          <li key={m.id}>
            <button type="button" onClick={() => setCursor({ y: m.year, m: m.month ?? cursor.m })} className="flex w-full gap-2 rounded-[6px] px-2 py-1 text-left hover:bg-hover">
              <span className="mt-[5px] h-2 w-2 shrink-0 rounded-full" style={{ background: CAL[m.kind].color }} />
              <span className="min-w-0">
                <span className="block text-[12px] leading-snug">{m.title}</span>
                <span className="block text-[11px] text-faint">{m.month !== null ? `${MONTHS[m.month]} ${m.year}` : m.year}</span>
              </span>
            </button>
          </li>
        ))}
      </SidebarSection>
    </>
  );

  return (
    <SplitView sidebar={sidebar} sidebarWidth={250} showSidebar={!compact}>
      <Toolbar
        title={view === "month" ? `${(compact ? MONTHS : LONG_MONTHS)[cursor.m]} ${cursor.y}` : String(cursor.y)}
        leading={
          <div className="flex items-center">
            <ToolbarButton label="Previous" onClick={() => shift(-1)}>
              <ChevronLeft size={16} />
            </ToolbarButton>
            <ToolbarButton label="Next" onClick={() => shift(1)}>
              <ChevronRight size={16} />
            </ToolbarButton>
          </div>
        }
      >
        <PushButton onClick={() => setCursor({ y: today.getFullYear(), m: today.getMonth() })}>Today</PushButton>
        <Segmented
          size="sm"
          label="Calendar view"
          value={view}
          onChange={setView}
          options={[
            { value: "month", label: "Month" },
            { value: "year", label: "Year" },
          ]}
        />
      </Toolbar>

      {view === "month" ? (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex min-h-[38px] flex-wrap items-center gap-1.5 border-b border-line px-3 py-1.5">
            {monthEvents.length ? (
              monthEvents.map((m) => (
                <button key={m.id} type="button" onClick={() => open(m)} className="flex items-center gap-1.5 rounded-[5px] px-2 py-0.5 text-[12px] font-medium" style={{ background: `${CAL[m.kind].color}22`, color: "var(--text)" }}>
                  <span className="h-2 w-2 rounded-full" style={{ background: CAL[m.kind].color }} />
                  {m.title}
                </button>
              ))
            ) : (
              <span className="text-[12px] text-faint">I log milestones by month, and nothing landed in this one.</span>
            )}
          </div>
          <div className="grid grid-cols-7 border-b border-line text-right text-[11px] font-medium text-faint">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
              <div key={d} className="px-2 py-1">
                {d}
              </div>
            ))}
          </div>
          <div className="grid min-h-0 flex-1 grid-cols-7 grid-rows-6" aria-label={`${LONG_MONTHS[cursor.m]} ${cursor.y}`}>
            {cells.map(({ d, inMonth }, i) => (
              <div key={i} className={cx("border-b border-r border-line px-1.5 py-1 text-right", i % 7 >= 5 && "bg-[var(--surface-sunken)]")}>
                <span
                  className={cx(
                    "inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-full px-1 text-[12px] tabular-nums",
                    isToday(d) ? "bg-[#ff3b30] font-semibold text-white" : inMonth ? "text-ink" : "text-faint opacity-60",
                  )}
                >
                  {d.getDate() === 1 && !inMonth ? `${MONTHS[d.getMonth()]} 1` : d.getDate()}
                </span>
              </div>
            ))}
          </div>
          <p className="sr-only">{daysInMonth} days</p>
        </div>
      ) : (
        <div className="scroll-area min-h-0 flex-1 overflow-y-auto p-4">
          <div className="grid grid-cols-3 gap-3 lg:grid-cols-4">
            {MONTHS.map((name, mi) => {
              const ev = visible.filter((m) => m.year === cursor.y && m.month === mi);
              const current = today.getFullYear() === cursor.y && today.getMonth() === mi;
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => {
                    setCursor({ y: cursor.y, m: mi });
                    setView("month");
                  }}
                  className="rounded-[10px] p-3 text-left ring-[0.5px] ring-line hover:bg-hover"
                >
                  <span className={cx("text-[13px] font-semibold", current && "text-[#ff3b30]")}>{LONG_MONTHS[mi]}</span>
                  <span className="mt-1.5 flex min-h-3 flex-wrap gap-1">
                    {ev.map((m) => (
                      <span key={m.id} className="h-2 w-2 rounded-full" style={{ background: CAL[m.kind].color }} title={m.title} />
                    ))}
                  </span>
                </button>
              );
            })}
          </div>
          <h3 className="mt-5 text-[12px] font-semibold text-faint">During {cursor.y}</h3>
          <ul className="mt-2 space-y-1">
            {yearEvents.length ? (
              yearEvents.map((m) => (
                <li key={m.id}>
                  <button type="button" onClick={() => open(m)} className="flex w-full items-center gap-2 rounded-[6px] px-2 py-1.5 text-left text-[13px] hover:bg-hover">
                    <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: CAL[m.kind].color }} />
                    <span className="flex-1">{m.title}</span>
                    <span className="text-[12px] text-faint">{m.month !== null ? MONTHS[m.month] : "Year"}</span>
                  </button>
                </li>
              ))
            ) : (
              <li className="px-2 text-[13px] text-faint">No milestones recorded for {cursor.y}.</li>
            )}
          </ul>
        </div>
      )}
    </SplitView>
  );
}
