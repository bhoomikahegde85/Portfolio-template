"use client";

import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import type { PDFDocumentProxy, PDFPageProxy } from "pdfjs-dist/legacy/build/pdf.mjs";

/**
 * Renders a PDF in-page with pdf.js, so it shows the same in every browser
 * (including Chrome set to "download PDFs instead of opening them").
 * Each page gets a crisp canvas, a selectable text layer and clickable links.
 *
 * Uses the pdf.js *legacy* build: the modern build calls very new JS APIs
 * (Map.prototype.getOrInsertComputed, Promise.try, the Iterator global, ...)
 * without polyfills, which iOS Safari and in-app WebViews lack. There
 * page.render() threw synchronously inside an effect and took the whole app
 * down to the error boundary.
 */

type PdfJs = typeof import("pdfjs-dist/legacy/build/pdf.mjs");
let pdfjsPromise: Promise<PdfJs> | null = null;

function loadPdfJs(): Promise<PdfJs> {
  pdfjsPromise ??= import("./pdfPolyfills")
    .then(() => import("pdfjs-dist/legacy/build/pdf.mjs"))
    .then((lib) => {
      // Fallback only: normally each document gets its own polyfilled worker (startWorker).
      lib.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
      return lib;
    });
  pdfjsPromise.catch(() => {
    pdfjsPromise = null; // let a later open retry, e.g. after a network blip
  });
  return pdfjsPromise;
}

/** A module worker running ./pdf.worker.ts (polyfills + legacy worker), or null if it can't start. */
function startWorker(): Worker | null {
  try {
    return new Worker(new URL("./pdf.worker.ts", import.meta.url), { type: "module" });
  } catch {
    return null;
  }
}

/** iOS refuses canvases over ~16.7M pixels and caps total canvas memory; stay well under. */
const MAX_CANVAS_PIXELS = 8_000_000;

/** Give up and show the open/download links if the document hasn't loaded by then. */
const LOAD_TIMEOUT_MS = 20_000;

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

  const fail = useCallback(() => {
    setFailed(true);
    onError?.();
  }, [onError]);

  // Load the document once per href.
  useEffect(() => {
    let alive = true;
    let task: { destroy: () => Promise<void> } | null = null;
    let port: Worker | null = null;
    let pdfWorker: { destroy: () => void } | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    (async () => {
      try {
        const lib = await loadPdfJs();
        if (!alive) return;
        port = startWorker();
        const worker = port ? lib.PDFWorker.create({ port }) : undefined;
        pdfWorker = worker ?? null;
        const loadingTask = lib.getDocument({ url: href, worker });
        task = loadingTask;
        // A worker that fails to load or parse only fires an "error" event, and
        // pdf.js would then wait forever, so watch for that and add a time limit.
        const stalled = new Promise<never>((_, reject) => {
          port?.addEventListener("error", () => reject(new Error("PDF worker failed to start")));
          port?.addEventListener("messageerror", () => reject(new Error("PDF worker message error")));
          timer = setTimeout(() => reject(new Error("PDF load timed out")), LOAD_TIMEOUT_MS);
        });
        const loaded = await Promise.race([loadingTask.promise, stalled]);
        clearTimeout(timer);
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
      clearTimeout(timer);
      const done = task?.destroy() ?? Promise.resolve();
      void done.catch(() => {}).finally(() => {
        pdfWorker?.destroy();
        port?.terminate();
      });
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
          Open the PDF
        </a>
        <a href={href} download className="text-accent hover:underline">
          Download it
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
                    <PageCanvas page={pg} scale={96 / pg.getViewport({ scale: 1 }).width} thumb onFail={fail} />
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
                <PageCanvas page={pg} scale={scale} onFail={fail} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
});

/** One page: canvas + (for full pages) text layer and link overlay. */
function PageCanvas({
  page,
  scale,
  thumb = false,
  onFail,
}: {
  page: PDFPageProxy;
  scale: number;
  thumb?: boolean;
  onFail: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const textRef = useRef<HTMLDivElement>(null);
  const [links, setLinks] = useState<{ url: string; left: number; top: number; width: number; height: number }[]>([]);
  const viewport = page.getViewport({ scale });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const css = page.getViewport({ scale });
    // Backing-store scale: device pixels, but never past the canvas pixel budget.
    const budget = Math.sqrt(MAX_CANVAS_PIXELS / Math.max(1, css.width * css.height));
    const dpr = Math.max(0.5, Math.min(window.devicePixelRatio || 1, 3, budget));
    const vp = page.getViewport({ scale: scale * dpr });
    canvas.width = Math.floor(vp.width);
    canvas.height = Math.floor(vp.height);
    let task: { promise: Promise<void>; cancel: () => void } | null = null;
    try {
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("No 2D canvas context");
      task = page.render({ canvasContext: ctx, canvas, viewport: vp });
      task.promise.catch((e: unknown) => {
        if ((e as { name?: string } | null)?.name !== "RenderingCancelledException") onFail();
      });
    } catch {
      // A synchronous throw here would otherwise reach the app error boundary.
      onFail();
    }
    return () => {
      task?.cancel();
    };
  }, [page, scale, onFail]);

  // Free the backing store on unmount: iOS caps total canvas memory per page.
  useEffect(() => {
    const canvas = canvasRef.current;
    return () => {
      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
      }
    };
  }, []);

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
    void (async () => {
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
    })().catch(() => {
      // Text selection and links are extras; the page image is already drawn.
    });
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
