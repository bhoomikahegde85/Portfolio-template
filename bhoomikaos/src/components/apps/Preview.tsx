"use client";

import { ChevronLeft, ChevronRight, Download, ExternalLink, PanelLeft, ZoomIn, ZoomOut } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { portfolio } from "@/data/portfolio";
import { openExternal } from "@/lib/actions";
import { PushLink, ToolbarButton } from "@/components/ui/AppLayout";
import { useWindowContext } from "@/components/desktop/WindowFrame";
import type { AppProps } from "@/components/desktop/AppContent";
import { PdfViewer, type PdfViewerHandle } from "./PdfViewer";

const STEPS = [0.5, 0.67, 0.8, 1, 1.25, 1.5, 2, 2.5];

/** Preview-style viewer: the PDF is rendered in the window, no download needed. */
export default function Preview({ payload }: AppProps) {
  const doc = payload.doc ?? { title: "Resume.pdf", href: portfolio.profile.resume.href };
  return <PreviewView key={`${doc.href}-${payload.nonce}`} title={doc.title} href={doc.href} />;
}

function PreviewView({ title, href }: { title: string; href: string }) {
  const { compact } = useWindowContext();
  const isResume = href === portfolio.profile.resume.href;
  const fileName = isResume ? portfolio.profile.resume.fileName : href.split("/").pop();
  const viewer = useRef<PdfViewerHandle>(null);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState<number | null>(null);
  const [zoom, setZoom] = useState<number | "fit">("fit");
  const [scale, setScale] = useState(1);
  const [thumbs, setThumbs] = useState(!compact);

  const onScale = useCallback((s: number) => setScale(s), []);
  const step = (dir: 1 | -1) => {
    const next = dir > 0 ? STEPS.find((s) => s > scale + 0.01) : [...STEPS].reverse().find((s) => s < scale - 0.01);
    if (next) setZoom(next);
  };
  const go = (n: number) => {
    const p = Math.min(Math.max(1, n), pages ?? 1);
    setPage(p);
    viewer.current?.scrollToPage(p);
  };

  return (
    <div className="flex h-full flex-col">
      <div className={`flex ${compact ? "h-11" : "h-[38px]"} min-w-0 shrink-0 items-center gap-1 border-b border-line bg-[var(--titlebar)] px-2`}>
        {!compact && (
          <ToolbarButton label="Toggle page thumbnails" pressed={thumbs} onClick={() => setThumbs((t) => !t)}>
            <PanelLeft size={15} />
          </ToolbarButton>
        )}
        <ToolbarButton label="Previous page" disabled={page <= 1} onClick={() => go(page - 1)}>
          <ChevronLeft size={16} />
        </ToolbarButton>
        <span className={`${compact ? "min-w-[44px]" : "min-w-[74px]"} text-center text-[12px] tabular-nums text-muted`} aria-live="polite">
          {pages ? (compact ? `${page} / ${pages}` : `Page ${page} of ${pages}`) : "Loading…"}
        </span>
        <ToolbarButton label="Next page" disabled={!pages || page >= pages} onClick={() => go(page + 1)}>
          <ChevronRight size={16} />
        </ToolbarButton>
        <span className="mx-1 h-4 w-px bg-[var(--line-strong)]" aria-hidden="true" />
        {!compact && (
          <ToolbarButton label="Zoom out" disabled={scale <= STEPS[0] + 0.01} onClick={() => step(-1)}>
            <ZoomOut size={15} />
          </ToolbarButton>
        )}
        <button
          type="button"
          onClick={() => setZoom(zoom === "fit" ? 1 : "fit")}
          className="min-w-[46px] rounded px-1 text-[12px] tabular-nums text-muted hover:text-ink"
          title={zoom === "fit" ? "Actual size" : "Fit to width"}
        >
          {zoom === "fit" ? "Fit" : `${Math.round(scale * 100)}%`}
        </button>
        {!compact && (
          <ToolbarButton label="Zoom in" disabled={scale >= STEPS[STEPS.length - 1] - 0.01} onClick={() => step(1)}>
            <ZoomIn size={15} />
          </ToolbarButton>
        )}
        <div className="flex-1" />
        <ToolbarButton label="Open in new tab" onClick={() => openExternal(href)}>
          <ExternalLink size={15} />
        </ToolbarButton>
        <PushLink href={href} download={fileName} primary className="ml-1">
          <Download size={13} aria-hidden="true" /> <span className={compact ? "sr-only" : ""}>Download</span>
        </PushLink>
      </div>
      <div className="relative min-h-0 flex-1 bg-[#d6d5db] dark:bg-[#141317]">
        <PdfViewer
          ref={viewer}
          href={href}
          zoom={zoom}
          showThumbnails={thumbs && !compact}
          onLoaded={setPages}
          onPageChange={setPage}
          onScale={onScale}
        />
      </div>
      <span className="sr-only">{title}</span>
    </div>
  );
}
