"use client";

import { ArrowRight } from "lucide-react";
import { Fragment } from "react";

/**
 * Figures built ONLY from numbers reported in the research. No simulated
 * points or distributions: the EEG figure plots the reported summary
 * statistics (null mean, ±1 SD, p95, observed AUC, chance) on one axis.
 */

const EEG = { observed: 0.5034, nullMean: 0.4963, nullSd: 0.0091, nullP95: 0.5095, chance: 0.5 };

export function EegNullFigure() {
  const min = 0.475;
  const max = 0.525;
  const W = 560;
  const pad = 24;
  const x = (v: number) => pad + ((v - min) / (max - min)) * (W - pad * 2);
  const ticks = [0.48, 0.49, 0.5, 0.51, 0.52];
  const sdLo = EEG.nullMean - EEG.nullSd;
  const sdHi = EEG.nullMean + EEG.nullSd;

  return (
    <figure className="rounded-[8px] bg-[var(--surface-sunken)] p-4 ring-[0.5px] ring-line">
      <figcaption className="mb-1 text-[13px] font-semibold">Observed decoding vs. within-dog null</figcaption>
      <p className="mb-3 text-[12px] text-muted">
        Leave-one-dog-out macro AUC. Plotted from reported summary statistics (20 permutations per dog).
      </p>
      <svg
        viewBox={`0 0 ${W} 132`}
        className="h-auto w-full"
        role="img"
        aria-label={`Observed macro AUC ${EEG.observed} sits inside the null band (mean ${EEG.nullMean}, SD ${EEG.nullSd}) and below the null 95th percentile ${EEG.nullP95}; chance is 0.5.`}
      >
        {/* axis */}
        <line x1={pad} x2={W - pad} y1={100} y2={100} stroke="var(--line-strong)" />
        {ticks.map((t) => (
          <g key={t}>
            <line x1={x(t)} x2={x(t)} y1={100} y2={104} stroke="var(--line-strong)" />
            <text x={x(t)} y={118} textAnchor="middle" fontSize="11" fill="var(--text-faint)" className="tabular-nums">
              {t.toFixed(2)}
            </text>
          </g>
        ))}
        {/* chance */}
        <line x1={x(EEG.chance)} x2={x(EEG.chance)} y1={18} y2={100} stroke="var(--text-faint)" strokeDasharray="3 4" />
        <text x={x(EEG.chance)} y={12} textAnchor="middle" fontSize="11" fill="var(--text-muted)">
          chance 0.50
        </text>
        {/* null ±1 SD band */}
        <g>
          <title>{`Null mean ${EEG.nullMean} ± SD ${EEG.nullSd}`}</title>
          <rect x={x(sdLo)} y={56} width={x(sdHi) - x(sdLo)} height={18} rx={4} fill="var(--lavender)" opacity={0.75} />
          <line x1={x(EEG.nullMean)} x2={x(EEG.nullMean)} y1={52} y2={78} stroke="var(--text)" strokeWidth={2} />
          <text x={x(sdLo)} y={90} fontSize="11" fill="var(--text-muted)">
            null mean ± 1 SD
          </text>
        </g>
        {/* p95 */}
        <g>
          <title>{`Null 95th percentile ${EEG.nullP95}`}</title>
          <line x1={x(EEG.nullP95)} x2={x(EEG.nullP95)} y1={44} y2={86} stroke="var(--text)" strokeWidth={2} strokeLinecap="round" />
          <text x={x(EEG.nullP95) + 6} y={48} fontSize="11" fill="var(--text-muted)">
            null p95 0.5095
          </text>
        </g>
        {/* observed */}
        <g>
          <title>{`Observed macro AUC ${EEG.observed}`}</title>
          <circle cx={x(EEG.observed)} cy={36} r={6} fill="var(--accent)" stroke="var(--surface-strong)" strokeWidth={2} />
          <line x1={x(EEG.observed)} x2={x(EEG.observed)} y1={42} y2={100} stroke="var(--accent)" strokeWidth={2} />
          <text x={x(EEG.observed) - 8} y={40} textAnchor="end" fontSize="11.5" fontWeight={600} fill="var(--text)">
            observed 0.5034
          </text>
        </g>
      </svg>
      <details className="mt-2 text-[12px] text-muted">
        <summary className="cursor-pointer select-none text-faint hover:text-ink">Show as table</summary>
        <table className="mt-2 w-full text-left tabular-nums">
          <tbody>
            {[
              ["Observed macro AUC (LODO)", "0.5034"],
              ["Null mean (within-dog shuffle)", "0.4963"],
              ["Null SD", "0.0091"],
              ["Null 95th percentile", "0.5095"],
              ["Dog folds beating own null p95", "0 of 16"],
            ].map(([k, v]) => (
              <tr key={k} className="border-t border-line">
                <td className="py-1 pr-3">{k}</td>
                <td className="py-1 text-ink">{v}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}

export function FlowDiagram({ steps, caption }: { steps: string[]; caption?: string }) {
  return (
    <figure className="rounded-[8px] bg-[var(--surface-sunken)] p-4 ring-[0.5px] ring-line">
      {caption ? <figcaption className="mb-3 text-[13px] font-semibold">{caption}</figcaption> : null}
      <ol className="flex flex-wrap items-center gap-1.5" aria-label={caption ?? "Pipeline"}>
        {steps.map((s, i) => (
          <Fragment key={s}>
            <li className="rounded-lg bg-surface-strong px-2.5 py-1.5 text-[12px] font-medium ring-1 ring-line-strong">
              <span className="mr-1.5 text-faint tabular-nums">{i + 1}</span>
              {s}
            </li>
            {i < steps.length - 1 && <ArrowRight size={13} className="text-faint" aria-hidden="true" />}
          </Fragment>
        ))}
      </ol>
    </figure>
  );
}

export function DefiFigure() {
  return (
    <FlowDiagram
      caption="Model structure (as described in the paper summary)"
      steps={["140K+ transactions · 13K+ wallets", "Features: wallet behaviour + transaction graph + community risk", "Two-stage hurdle model", "Integrated risk score"]}
    />
  );
}

export function EegPipelineFigure() {
  return (
    <FlowDiagram
      caption="Validation path. Decoding is read only after every check passes."
      steps={["Raw CNT (decode + scale)", "Events (counts, timing)", "Labels + QC", "Confounds (dog, session)", "Claim, if the checks support it"]}
    />
  );
}
