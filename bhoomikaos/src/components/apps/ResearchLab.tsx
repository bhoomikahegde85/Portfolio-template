"use client";

import { BookOpen, ChevronLeft, Database, ExternalLink, FileText, Globe } from "lucide-react";
import { useState } from "react";
import { portfolio } from "@/data/portfolio";
import type { Research, ResearchLink } from "@/data/types";
import { statusLabel } from "@/lib/filesystem";
import { runAction } from "@/lib/actions";
import { PushButton, PushLink, SidebarItem, SidebarSection, SplitView, Toolbar, ToolbarButton } from "@/components/ui/AppLayout";
import { EvidenceBadge, Tag } from "@/components/ui/primitives";
import { useWindowContext } from "@/components/desktop/WindowFrame";
import type { AppProps } from "@/components/desktop/AppContent";
import { DefiFigure, EegNullFigure, EegPipelineFigure } from "./ResearchFigures";

const STATUS_COLOR: Record<Research["status"], string> = {
  published: "#34c759",
  accepted: "#0a84ff",
  preprint: "#ff9f0a",
  "in-progress": "#8e8e93",
};

const LINK_ICON: Record<ResearchLink["kind"], typeof FileText> = { pdf: FileText, dataset: Database, paper: BookOpen, page: Globe, code: ExternalLink };

export function StatusPill({ status }: { status: Research["status"] }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-muted">
      <span className="h-2 w-2 rounded-full" style={{ background: STATUS_COLOR[status] }} />
      {statusLabel(status)}
    </span>
  );
}

export default function ResearchLab({ payload }: AppProps) {
  return <ResearchView key={payload.nonce} focus={payload.focus} />;
}

function ResearchView({ focus }: { focus?: string }) {
  const { compact } = useWindowContext();
  const { research } = portfolio;
  const [selected, setSelected] = useState<string | null>(research.find((r) => r.id === focus)?.id ?? (compact ? null : research[0]?.id ?? null));
  const current = research.find((r) => r.id === selected);

  const sidebar = (
    <>
      <SidebarSection title="Notebook">
        {research.map((r) => (
          <SidebarItem
            key={r.id}
            icon={<span className="block h-2 w-2 rounded-full" style={{ background: STATUS_COLOR[r.status] }} />}
            label={r.shortTitle}
            detail={[r.venue && r.venue.length < 12 ? r.venue : null, r.year, statusLabel(r.status)].filter(Boolean).join(" · ")}
            selected={selected === r.id}
            onClick={() => setSelected(r.id)}
          />
        ))}
      </SidebarSection>
    </>
  );

  return (
    <SplitView sidebar={sidebar} sidebarWidth={244} showSidebar={!compact || !current} showContent={!compact || !!current}>
      <Toolbar
        title={current?.shortTitle ?? "Research Lab"}
        subtitle={current ? [current.venue, current.year].filter(Boolean).join(" · ") : undefined}
        leading={
          compact && current ? (
            <ToolbarButton label="All research" onClick={() => setSelected(null)}>
              <ChevronLeft size={18} />
            </ToolbarButton>
          ) : null
        }
      />
      {current ? <Entry r={current} /> : <div className="flex-1" />}
    </SplitView>
  );
}

function Entry({ r }: { r: Research }) {
  return (
    <article className="scroll-area min-h-0 flex-1 overflow-y-auto bg-window" aria-labelledby={`r-${r.id}`}>
      <div className="mx-auto max-w-[720px] px-8 pb-10 pt-6 max-sm:px-5">
        <StatusPill status={r.status} />
        <h1 id={`r-${r.id}`} className="mt-2 text-[22px] font-semibold leading-[1.25] tracking-[-0.015em]">
          {r.title}
        </h1>
        <dl className="mt-4 grid grid-cols-[88px_1fr] gap-x-4 gap-y-1 border-y border-line py-3 text-[12.5px]">
          {r.authors && (
            <>
              <dt className="text-faint">Authors</dt>
              <dd>{r.authors}</dd>
            </>
          )}
          {r.venue && (
            <>
              <dt className="text-faint">Venue</dt>
              <dd>{r.venue}</dd>
            </>
          )}
          {r.venueFull && (
            <>
              <dt className="text-faint">Manuscript</dt>
              <dd className="italic">{r.venueFull}</dd>
            </>
          )}
          {r.year && (
            <>
              <dt className="text-faint">Year</dt>
              <dd>{r.year}</dd>
            </>
          )}
          <dt className="text-faint">Status</dt>
          <dd>{statusLabel(r.status)}</dd>
        </dl>

        {r.placeholder ? (
          <div className="mt-6 rounded-[8px] border border-dashed border-line-strong p-5 text-[14px] text-muted">
            <EvidenceBadge level="ongoing" />
            <p className="mt-2">{r.abstract}</p>
          </div>
        ) : (
          <>
            <H>Abstract</H>
            <p className="text-[14px] leading-[1.65]">{r.abstract}</p>

            {r.metrics.length > 0 && (
              <>
                <H>The numbers</H>
                <table className="w-full border-collapse text-left text-[13px]">
                  <tbody>
                    {r.metrics.map((m) => (
                      <tr key={m.label} className="border-b border-line">
                        <th scope="row" className="py-2 pr-3 font-normal text-muted">
                          {m.label}
                          {m.detail ? <span className="block text-[11.5px] text-faint">{m.detail}</span> : null}
                        </th>
                        <td className="py-2 text-right text-[15px] font-semibold tabular-nums">
                          {m.value}
                          {m.level !== "verified" ? <span className="ml-2 align-middle"><EvidenceBadge level={m.level} /></span> : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}

            {r.figure && (
              <>
                <H>Figures</H>
                <div className="space-y-4">
                  {r.figure === "eeg-null" && (
                    <>
                      <FigureFrame n={1}>
                        <EegPipelineFigure />
                      </FigureFrame>
                      <FigureFrame n={2}>
                        <EegNullFigure />
                      </FigureFrame>
                    </>
                  )}
                  {r.figure === "defi-pipeline" && (
                    <FigureFrame n={1}>
                      <DefiFigure />
                    </FigureFrame>
                  )}
                </div>
              </>
            )}

            {r.methodology.length > 0 && (
              <>
                <H>How</H>
                <ol className="list-decimal space-y-1.5 pl-5 text-[14px] leading-relaxed marker:text-faint">
                  {r.methodology.map((m) => (
                    <li key={m} className="pl-1">
                      {m}
                    </li>
                  ))}
                </ol>
              </>
            )}

            {r.findings.length > 0 && (
              <>
                <H>What I found</H>
                <ul className="space-y-2">
                  {r.findings.map((f) => (
                    <li key={f.text} className="flex gap-2.5 text-[14px] leading-relaxed">
                      <span aria-hidden="true" className="mt-[9px] h-[5px] w-[5px] shrink-0 rounded-full bg-[var(--text-faint)]" />
                      <span>
                        {f.level !== "verified" ? (
                          <span className="mr-1.5 text-[12px] font-semibold" style={{ color: f.level === "exploratory" ? "var(--warning)" : "var(--accent)" }}>
                            {f.level === "exploratory" ? "Caveat:" : "Still open:"}
                          </span>
                        ) : null}
                        {f.text}
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}

        {r.technologies.length > 0 && (
          <>
            <H>Methods & tools</H>
            <ul className="flex flex-wrap gap-1.5">
              {r.technologies.map((t) => (
                <li key={t}>
                  <Tag>{t}</Tag>
                </li>
              ))}
            </ul>
          </>
        )}

        <H>Links</H>
        {r.links.length === 0 ? (
          <p className="text-[13px] text-faint">No public link yet.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {r.links.map((l) => {
              const Icon = LINK_ICON[l.kind];
              return l.kind === "pdf" && l.href.startsWith("/") ? (
                <PushButton key={l.href} onClick={() => runAction({ type: "pdf", title: l.label, href: l.href })}>
                  <Icon size={13} aria-hidden="true" /> {l.label}
                </PushButton>
              ) : (
                <PushLink key={l.href} href={l.href} external>
                  <Icon size={13} aria-hidden="true" /> {l.label}
                </PushLink>
              );
            })}
          </div>
        )}
      </div>
    </article>
  );
}

function H({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-2 mt-7 text-[13px] font-semibold">{children}</h2>;
}

function FigureFrame({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1 text-[11.5px] font-semibold text-faint">Fig. {n}</p>
      {children}
    </div>
  );
}
