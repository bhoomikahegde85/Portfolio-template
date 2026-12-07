"use client";

import { ArrowUpRight, Briefcase, FlaskConical, Shapes, X } from "lucide-react";
import { useState } from "react";
import { portfolio } from "@/data/portfolio";
import type { EvidenceRef } from "@/data/types";
import { useWindows } from "@/store/windows";
import { SearchField, SidebarItem, SidebarSection, SplitView, Toolbar } from "@/components/ui/AppLayout";
import { cx } from "@/components/ui/primitives";
import { useWindowContext } from "@/components/desktop/WindowFrame";
import type { AppProps } from "@/components/desktop/AppContent";

export function describeEvidence(ref: EvidenceRef): { title: string; subtitle: string } | null {
  if (ref.type === "experience") {
    const e = portfolio.experience.find((x) => x.id === ref.id);
    return e ? { title: `${e.role} · ${e.organisation}`, subtitle: e.summary } : null;
  }
  if (ref.type === "project") {
    const p = portfolio.projects.find((x) => x.id === ref.id);
    return p ? { title: p.title, subtitle: p.overview } : null;
  }
  const r = portfolio.research.find((x) => x.id === ref.id);
  return r ? { title: r.title, subtitle: r.abstract } : null;
}

const EVIDENCE_ICON = { experience: Briefcase, project: Shapes, research: FlaskConical };
const EVIDENCE_APP = { experience: "experience", project: "projects", research: "research" } as const;
const CAT_COLORS = ["#6f55e6", "#1f7ae8", "#25a85a", "#f08a12", "#e0457a", "#0aa5b8", "#8e8e93"];

export default function Skills({ payload }: AppProps) {
  return <SkillsView key={payload.nonce} focus={payload.focus} />;
}

function SkillsView({ focus }: { focus?: string }) {
  const { compact } = useWindowContext();
  const { skills } = portfolio;
  const [catFocus, skillFocus] = (focus ?? "").split("::");
  const [category, setCategory] = useState<string>(skills.some((c) => c.id === catFocus) ? catFocus : "all");
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<{ cat: string; name: string } | null>(skillFocus ? { cat: catFocus, name: skillFocus } : null);

  const q = query.trim().toLowerCase();
  const shown = skills.filter((c) => category === "all" || c.id === category);
  const activeSkill = active ? skills.find((c) => c.id === active.cat)?.skills.find((s) => s.name === active.name) : undefined;

  const sidebar = (
    <SidebarSection title="Categories">
      <SidebarItem label="All Skills" selected={category === "all"} onClick={() => setCategory("all")} trailing={<span className="text-[11px] text-faint">{skills.reduce((n, c) => n + c.skills.length, 0)}</span>} />
      {skills.map((c, i) => (
        <SidebarItem
          key={c.id}
          icon={<span className="block h-2.5 w-2.5 rounded-[3px]" style={{ background: CAT_COLORS[i % CAT_COLORS.length] }} />}
          label={c.name}
          selected={category === c.id}
          onClick={() => setCategory(c.id)}
          trailing={<span className="text-[11px] text-faint">{c.skills.length}</span>}
        />
      ))}
    </SidebarSection>
  );

  return (
    <SplitView sidebar={sidebar} sidebarWidth={210} showSidebar={!compact}>
      <Toolbar title={category === "all" ? "All Skills" : skills.find((c) => c.id === category)?.name} subtitle="Click a skill to see where I used it">
        <SearchField value={query} onChange={setQuery} className="w-44" placeholder="Filter" label="Filter skills" />
      </Toolbar>
      <div className="relative flex min-h-0 flex-1">
        <div className="scroll-area min-w-0 flex-1 overflow-y-auto px-5 py-4">
          {shown.map((c) => {
            const i = skills.indexOf(c);
            const visible = c.skills.filter((s) => !q || s.name.toLowerCase().includes(q) || c.name.toLowerCase().includes(q));
            if (!visible.length) return null;
            return (
              <section key={c.id} aria-labelledby={`sk-${c.id}`} className="mb-5">
                <h3 id={`sk-${c.id}`} className="flex items-baseline gap-2 text-[13px] font-semibold">
                  <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: CAT_COLORS[i % CAT_COLORS.length] }} />
                  {c.name}
                  <span className="font-normal text-faint">{c.description}</span>
                </h3>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {visible.map((s) => {
                    const isActive = active?.cat === c.id && active.name === s.name;
                    return (
                      <li key={s.name}>
                        <button
                          type="button"
                          aria-pressed={isActive}
                          onClick={() => setActive(isActive ? null : { cat: c.id, name: s.name })}
                          className={cx(
                            "inline-flex h-[26px] items-center gap-1.5 rounded-[6px] px-2.5 text-[12.5px] transition-colors",
                            isActive ? "bg-accent text-accent-contrast" : "bg-control shadow-[0_0_0_0.5px_var(--control-border),0_0.5px_1.5px_rgba(0,0,0,0.1)] hover:brightness-[0.97]",
                          )}
                        >
                          {s.name}
                          <span className={cx("text-[11px] tabular-nums", isActive ? "opacity-75" : "text-faint")} aria-label={`${s.evidence.length} sources`}>
                            {s.evidence.length}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
          <p className="text-[11.5px] text-faint">Each skill links to the work where I used it.</p>
        </div>

        {activeSkill && active && (
          <aside
            aria-label={`Evidence for ${activeSkill.name}`}
            className={cx("scroll-area overflow-y-auto border-line bg-[var(--window-alt)] p-4", compact ? "absolute inset-x-0 bottom-0 max-h-[60%] border-t shadow-pop" : "w-[280px] shrink-0 border-l")}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold text-faint">Demonstrated in</p>
                <h3 className="text-[15px] font-semibold">{activeSkill.name}</h3>
              </div>
              <button type="button" aria-label="Close" onClick={() => setActive(null)} className="flex h-6 w-6 items-center justify-center rounded-full text-faint hover:bg-hover">
                <X size={14} aria-hidden="true" />
              </button>
            </div>
            <ul className="mt-3 space-y-2">
              {activeSkill.evidence.map((ref) => {
                const d = describeEvidence(ref);
                if (!d) return null;
                const Icon = EVIDENCE_ICON[ref.type];
                return (
                  <li key={`${ref.type}-${ref.id}`}>
                    <button
                      type="button"
                      onClick={() => useWindows.getState().open(EVIDENCE_APP[ref.type], { focus: ref.id })}
                      className="group w-full rounded-[8px] bg-window p-3 text-left shadow-[0_0_0_0.5px_var(--line-strong)] hover:shadow-[0_0_0_1px_var(--accent)]"
                    >
                      <span className="flex items-center gap-1.5 text-[11px] font-medium capitalize text-faint">
                        <Icon size={12} aria-hidden="true" /> {ref.type}
                        <ArrowUpRight size={12} className="ml-auto opacity-0 group-hover:opacity-100" aria-hidden="true" />
                      </span>
                      <span className="mt-1 block text-[13px] font-semibold leading-snug">{d.title}</span>
                      <span className="mt-1 line-clamp-3 block text-[12px] leading-relaxed text-muted">{d.subtitle}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>
        )}
      </div>
    </SplitView>
  );
}
