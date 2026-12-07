"use client";

import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist";

/**
 * Renders a PDF in-page with pdf.js, so it shows the same in every browser
 * (including Chrome set to "download PDFs instead of opening them").
 * Each page gets a crisp canvas, a selectable text layer and clickable links.
 */

type PdfJs = typeof import("pdfjs-dist");
let pdfjsPromise: Promise<PdfJs> | null = null;

function loadPdfJs(): Promise<PdfJs> {
  pdfjsPromise ??= import("pdfjs-dist").then((lib) => {
    lib.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
    return lib;
  });
  return pdfjsPromise;
}

export interface PdfViewerHandle {
  scrollToPage: (n: number) => void;
}

interface Props {
  href: string;
  /** CSS scale (1 = 100%), or "fit" to fit the page width. */
  zoom: number | "fit";
  showThumbnails: boolean;
  onLoaded?: (pages: number) => void;
  onPageChange?: (page: number) => void;
  onScale?: (scale: number) => void;
  onError?: () => void;
}

const GAP = 20;
const PAD = 24;

export const PdfViewer = forwardRef<PdfViewerHandle, Props>(function PdfViewer(
  { href, zoom, showThumbnails, onLoaded, onPageChange, onScale, onError },
  ref,
) {
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [pages, setPages] = useState<PDFPageProxy[]>([]);
  const [width, setWidth] = useState(0);
  const [current, setCurrent] = useState(1);
  const [failed, setFailed] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const pageRefs = useRef<(HTMLDivElement | null)[]>([]);

  // Load the document once per href.
  useEffect(() => {
    let alive = true;
    let task: { destroy: () => Promise<void> } | null = null;
    (async () => {
      try {
        const lib = await loadPdfJs();
        const loadingTask = lib.getDocument({ url: href });
        task = loadingTask;
        const loaded = await loadingTask.promise;
        const list = await Promise.all(Array.from({ length: loaded.numPages }, (_, i) => loaded!.getPage(i + 1)));
        if (!alive) return;
        setDoc(loaded);
        setPages(list);
        onLoaded?.(loaded.numPages);
      } catch {
        if (alive) {
          setFailed(true);
          onError?.();
        }
      }
    })();
    return () => {
      alive = false;
      void task?.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [href]);

  // Track available width for fit-to-width.
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const baseWidth = pages[0]?.getViewport({ scale: 1 }).width ?? 612;
  const fitScale = width > 0 ? Math.min(2.5, Math.max(0.3, (width - PAD * 2) / baseWidth)) : 1;
  const scale = zoom === "fit" ? fitScale : zoom;

  useEffect(() => {
    onScale?.(scale);
  }, [scale, onScale]);

  // Current page follows scroll position.
  const onScroll = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    const mid = el.scrollTop + el.clientHeight * 0.35;
    let p = 1;
    pageRefs.current.forEach((node, i) => {
      if (node && node.offsetTop <= mid) p = i + 1;
    });
    if (p !== current) {
      setCurrent(p);
      onPageChange?.(p);
    }
  }, [current, onPageChange]);

  useImperativeHandle(ref, () => ({
    scrollToPage: (n: number) => {
      const node = pageRefs.current[n - 1];
      if (node && scroller.current) scroller.current.scrollTo({ top: node.offsetTop - PAD, behavior: "smooth" });
    },
  }));

  if (failed) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center text-[13px] text-muted">
        <p>Couldn&apos;t display this PDF here.</p>
        <a href={href} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
          Open it in a new tab
        </a>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0">
      {showThumbnails && pages.length > 0 && (
        <aside aria-label="Pages" className="scroll-area w-[132px] shrink-0 overflow-y-auto border-r border-line bg-[var(--sidebar)] px-3 py-4">
          <ol className="space-y-4">
            {pages.map((pg, i) => (
              <li key={i}>
                <button
                  type="button"
                  onClick={() => {
                    setCurrent(i + 1);
                    onPageChange?.(i + 1);
                    const node = pageRefs.current[i];
                    if (node) scroller.current?.scrollTo({ top: node.offsetTop - PAD, behavior: "smooth" });
                  }}
                  aria-label={`Page ${i + 1}`}
                  aria-current={current === i + 1 ? "page" : undefined}
                  className="flex w-full flex-col items-center gap-1"
                >
                  <span className={current === i + 1 ? "rounded-[3px] ring-[3px] ring-[var(--accent)]" : "rounded-[3px] ring-1 ring-black/10"}>
                    <PageCanvas page={pg} scale={96 / pg.getViewport({ scale: 1 }).width} thumb />
                  </span>
                  <span className="text-[11px] text-faint tabular-nums">{i + 1}</span>
                </button>
              </li>
            ))}
          </ol>
        </aside>
      )}
      <div ref={scroller} onScroll={onScroll} className="scroll-area min-w-0 flex-1 overflow-auto" style={{ padding: PAD }}>
        {!doc ? (
          <div className="flex h-full items-center justify-center" role="status" aria-label="Loading document">
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-[var(--line-strong)] border-t-[var(--accent)]" />
          </div>
        ) : (
          <div className="mx-auto flex w-max flex-col items-center" style={{ gap: GAP }}>
            {pages.map((pg, i) => (
              <div
                key={i}
                ref={(el) => {
                  pageRefs.current[i] = el;
                }}
                className="bg-white shadow-[0_0_0_0.5px_rgba(0,0,0,0.25),0_4px_18px_rgba(0,0,0,0.22)]"
              >
                <PageCanvas page={pg} scale={scale} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
});

/** One page: canvas + (for full pages) text layer and link overlay. */
function PageCanvas({ page, scale, thumb = false }: { page: PDFPageProxy; scale: number; thumb?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const [links, setLinks] = useState<{ url: string; left: number; top: number; width: number; height: number }[]>([]);
  const viewport = page.getViewport({ scale });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const vp = page.getViewport({ scale: scale * dpr });
    canvas.width = Math.floor(vp.width);
    canvas.height = Math.floor(vp.height);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const task = page.render({ canvasContext: ctx, canvas, viewport: vp });
    task.promise.catch(() => {});
    return () => task.cancel();
  }, [page, scale]);

  useEffect(() => {
    if (thumb) return;
    let cancelled = false;
    const host = textRef.current;
    if (!host) return;
    // Each run renders into its own child, which cleanup removes, so a stale
    // render can never add spans to the current layer.
    const container = document.createElement("div");
    container.className = "textLayer";
    container.style.setProperty("--total-scale-factor", String(scale));
    host.appendChild(container);
    let layer: { cancel: () => void } | null = null;
    const vp = page.getViewport({ scale });
    (async () => {
      const lib = await loadPdfJs();
      const content = await page.getTextContent();
      if (cancelled) return;
      const tl = new lib.TextLayer({ textContentSource: content, container, viewport: vp });
      layer = tl;
      await tl.render().catch(() => {});
      const annots = await page.getAnnotations();
      if (cancelled) return;
      setLinks(
        annots
          .filter((a: { subtype?: string; url?: string }) => a.subtype === "Link" && a.url)
          .map((a: { url: string; rect: number[] }) => {
            const [x1, y1] = vp.convertToViewportPoint(a.rect[0], a.rect[1]);
            const [x2, y2] = vp.convertToViewportPoint(a.rect[2], a.rect[3]);
            return { url: a.url, left: Math.min(x1, x2), top: Math.min(y1, y2), width: Math.abs(x2 - x1), height: Math.abs(y2 - y1) };
          }),
      );
    })();
    return () => {
      cancelled = true;
      layer?.cancel();
      container.remove();
    };
  }, [page, scale, thumb]);

  return (
    <div className="relative" style={{ width: viewport.width, height: viewport.height }}>
      <canvas ref={canvasRef} className="block" style={{ width: viewport.width, height: viewport.height }} aria-hidden={thumb || undefined} />
      {!thumb && (
        <>
          <div ref={textRef} className="absolute inset-0" />
          {links.map((l, i) => (
            <a
              key={i}
              href={l.url}
              target={l.url.startsWith("mailto:") ? undefined : "_blank"}
              rel="noopener noreferrer"
              title={l.url}
              className="absolute z-10 rounded-[2px] hover:bg-[rgba(108,85,216,0.15)]"
              style={{ left: l.left, top: l.top, width: l.width, height: l.height }}
            >
              <span className="sr-only">{l.url}</span>
            </a>
          ))}
        </>
      )}
    </div>
  );
}
