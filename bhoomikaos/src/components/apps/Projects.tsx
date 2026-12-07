"use client";

import { ChevronLeft, ExternalLink, FileCode2, FlaskConical } from "lucide-react";
import { useState } from "react";
import { portfolio } from "@/data/portfolio";
import type { Project, ProjectCategory } from "@/data/types";
import { runAction } from "@/lib/actions";
import { useWindows } from "@/store/windows";
import { PushButton, PushLink, SidebarItem, SidebarSection, SplitView, Toolbar, ToolbarButton } from "@/components/ui/AppLayout";
import { cx, EmptyState, Tag } from "@/components/ui/primitives";
import { useWindowContext } from "@/components/desktop/WindowFrame";
import type { AppProps } from "@/components/desktop/AppContent";

const CATEGORY_ORDER: ProjectCategory[] = ["Machine Learning", "Artificial Intelligence", "Research", "Software Engineering", "Data Engineering"];

export default function Projects({ payload }: AppProps) {
  return <ProjectsView key={payload.nonce} focus={payload.focus} />;
}

/** Developer workspace: navigator on the left, a README-style editor pane on the right. */
function ProjectsView({ focus }: { focus?: string }) {
  const { compact } = useWindowContext();
  const { projects } = portfolio;
  const categories = CATEGORY_ORDER.filter((c) => projects.some((p) => p.categories.includes(c)));
  const [filter, setFilter] = useState<ProjectCategory | "All">("All");
  const [selected, setSelected] = useState<string | null>(projects.find((p) => p.id === focus)?.id ?? (compact ? null : projects[0]?.id ?? null));
  const list = projects.filter((p) => filter === "All" || p.categories.includes(filter));
  const current = projects.find((p) => p.id === selected);
  const repo = current?.links.find((l) => !l.href.startsWith("/"));

  const sidebar = (
    <>
      <SidebarSection title="Filter">
        {(["All", ...categories] as const).map((c) => (
          <SidebarItem
            key={c}
            label={c}
            selected={filter === c}
            onClick={() => setFilter(c)}
            trailing={<span className="text-[11px] tabular-nums text-faint">{c === "All" ? projects.length : projects.filter((p) => p.categories.includes(c)).length}</span>}
          />
        ))}
      </SidebarSection>
      <SidebarSection title="Projects">
        {list.length === 0 && <li className="px-2 text-[12px] text-faint">Nothing in this category yet.</li>}
        {list.map((p) => (
          <SidebarItem key={p.id} icon={<FileCode2 size={14} />} label={p.title} detail={[p.year, p.categories[0]].filter(Boolean).join(" · ")} selected={selected === p.id} onClick={() => setSelected(p.id)} />
        ))}
      </SidebarSection>
    </>
  );

  return (
    <SplitView sidebar={sidebar} sidebarWidth={260} showSidebar={!compact || !current} showContent={!compact || !!current}>
      <Toolbar
        title={current?.title ?? "Projects"}
        subtitle={current ? current.categories.join(" · ") : undefined}
        leading={
          compact && current ? (
            <ToolbarButton label="All projects" onClick={() => setSelected(null)}>
              <ChevronLeft size={18} />
            </ToolbarButton>
          ) : null
        }
      >
        {repo && !compact && (
          <PushLink href={repo.href} external primary>
            {repo.label.startsWith("GitHub") ? "Open Repository" : repo.label} <ExternalLink size={12} aria-hidden="true" />
          </PushLink>
        )}
      </Toolbar>
      {current ? <ProjectPane p={current} /> : list.length === 0 ? <EmptyState title="No projects" /> : <div className="flex-1" />}
    </SplitView>
  );
}

function ProjectPane({ p }: { p: Project }) {
  const related = p.relatedResearch ? portfolio.research.find((r) => r.id === p.relatedResearch) : undefined;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex h-[30px] shrink-0 items-end border-b border-line bg-[var(--window-alt)] px-2">
        <span className="flex h-[26px] items-center gap-1.5 rounded-t-[6px] border border-b-0 border-line bg-window px-3 font-mono text-[11.5px]">
          <FileCode2 size={12} className="text-accent" aria-hidden="true" /> README.md
        </span>
      </div>
      <article className="scroll-area min-h-0 flex-1 overflow-y-auto bg-window">
        <div className="mx-auto max-w-[720px] px-8 pb-10 pt-6 max-sm:px-5">
          <h1 className="text-[22px] font-semibold leading-tight tracking-[-0.015em]">{p.title}</h1>
          <p className="mt-1 text-[12.5px] text-faint">{[p.year, ...p.categories].filter(Boolean).join(" · ")}</p>
          <p className="mt-4 text-[14.5px] leading-[1.65]">{p.overview}</p>

          {p.problem && (
            <>
              <H>Problem</H>
              <p className="text-[14px] leading-relaxed">{p.problem}</p>
            </>
          )}
          <Bullets title="Approach" items={p.approach} />

          {p.architecture?.length ? (
            <>
              <H>Architecture</H>
              <ol className="flex flex-wrap items-center gap-y-2 rounded-[8px] bg-[var(--surface-sunken)] p-3 ring-[0.5px] ring-line">
                {p.architecture.map((s, i) => (
                  <li key={s} className="flex items-center">
                    <span className="rounded-[6px] bg-window px-2.5 py-1.5 font-mono text-[11.5px] shadow-[0_0_0_0.5px_var(--line-strong),0_1px_2px_rgba(0,0,0,0.06)]">{s}</span>
                    {i < p.architecture!.length - 1 && (
                      <svg width="22" height="10" viewBox="0 0 22 10" className="mx-0.5 text-faint" aria-hidden="true">
                        <path d="M1 5h18M15 1l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.3" />
                      </svg>
                    )}
                  </li>
                ))}
              </ol>
            </>
          ) : null}

          <H>Stack</H>
          <ul className="flex flex-wrap gap-1.5">
            {p.stack.map((s) => (
              <li key={s}>
                <Tag className="font-mono text-[11.5px]">{s}</Tag>
              </li>
            ))}
          </ul>

          <Bullets title="Implementation" items={p.implementation} />
          <Bullets title="Challenges & learnings" items={p.challenges} />
          <Bullets title="Verified outcomes" items={p.outcomes} />

          <div className="mt-7 flex flex-wrap gap-2">
            {p.links.map((l) =>
              l.href.startsWith("/") && l.href.endsWith(".pdf") ? (
                <PushButton key={l.href} onClick={() => runAction({ type: "pdf", title: l.label, href: l.href })}>
                  {l.label}
                </PushButton>
              ) : (
                <PushLink key={l.href} href={l.href} external>
                  {l.label} <ExternalLink size={12} aria-hidden="true" />
                </PushLink>
              ),
            )}
            {related && (
              <PushButton onClick={() => useWindows.getState().open("research", { focus: related.id })}>
                <FlaskConical size={13} aria-hidden="true" /> {related.shortTitle}
              </PushButton>
            )}
          </div>
        </div>
      </article>
    </div>
  );
}

function H({ children }: { children: React.ReactNode }) {
  return <h2 className={cx("mb-2 mt-6 text-[13px] font-semibold")}>{children}</h2>;
}

function Bullets({ title, items }: { title: string; items?: string[] }) {
  if (!items?.length) return null;
  return (
    <>
      <H>{title}</H>
      <ul className="space-y-1.5">
        {items.map((i) => (
          <li key={i} className="flex gap-2.5 text-[14px] leading-relaxed">
            <span aria-hidden="true" className="mt-[9px] h-[5px] w-[5px] shrink-0 rounded-full bg-[var(--text-faint)]" />
            {i}
          </li>
        ))}
      </ul>
    </>
  );
}
