"use client";

import { Camera, Download, Rows3, Square, Trash2, VideoOff, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { applyFilter, cameraErrorMessage, coverCrop, FILTERS, filterCss, getFilter, STRIP, stripSize, type BoothFilter } from "@/lib/photobooth";
import { cx } from "@/components/ui/primitives";
import type { AppProps } from "@/components/desktop/AppContent";

type Status = "idle" | "starting" | "live" | "error";
type Mode = "photo" | "strip";

interface Photo {
  id: number;
  url: string;
  kind: Mode;
  takenAt: Date;
}

let photoId = 0;

class Cancelled extends Error {}

function prefersReducedMotion() {
  const root = document.documentElement.classList;
  if (root.contains("reduce-motion")) return true;
  if (root.contains("force-motion")) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Draws the current video frame, mirrored like a selfie camera, with the filter applied. */
function grabFrame(video: HTMLVideoElement, w: number, h: number, filter: BoothFilter) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas is not available");
  const { sx, sy, sw, sh } = coverCrop(video.videoWidth, video.videoHeight, w / h);
  ctx.translate(w, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, sx, sy, sw, sh, 0, 0, w, h);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (filter.ops.length) {
    const img = ctx.getImageData(0, 0, w, h);
    applyFilter(img.data, filter);
    ctx.putImageData(img, 0, 0);
  }
  return canvas;
}

function composeStrip(frames: HTMLCanvasElement[], takenAt: Date) {
  const { w, h } = stripSize();
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available");
  ctx.fillStyle = "#fbf8f1";
  ctx.fillRect(0, 0, w, h);
  frames.forEach((frame, i) => {
    ctx.drawImage(frame, STRIP.pad, STRIP.pad + i * (STRIP.frameH + STRIP.gap), STRIP.frameW, STRIP.frameH);
  });
  const captionTop = h - STRIP.caption;
  ctx.fillStyle = "#2b2a30";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "600 24px -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif";
  ctx.fillText("bhoomikaos photo booth", w / 2, captionTop + 28);
  ctx.fillStyle = "#8a8790";
  ctx.font = "400 17px -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif";
  ctx.fillText(takenAt.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }), w / 2, captionTop + 56);
  return canvas;
}

const toBlobUrl = (canvas: HTMLCanvasElement) =>
  new Promise<string>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(URL.createObjectURL(blob)) : reject(new Error("Could not save the photo"))), "image/jpeg", 0.92),
  );

const fileName = (p: Photo) => {
  const t = p.takenAt;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `photo-booth-${t.getFullYear()}${pad(t.getMonth() + 1)}${pad(t.getDate())}-${pad(t.getHours())}${pad(t.getMinutes())}${pad(t.getSeconds())}${p.kind === "strip" ? "-strip" : ""}.jpg`;
};

export default function PhotoBooth({ compact }: AppProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const flashRef = useRef<HTMLDivElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const photosRef = useRef<Photo[]>([]);
  const aliveRef = useRef(true);

  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [filterId, setFilterId] = useState(FILTERS[0].id);
  const [mode, setMode] = useState<Mode>("photo");
  const [shooting, setShooting] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [progress, setProgress] = useState<{ shot: number; of: number } | null>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [viewingId, setViewingId] = useState<number | null>(null);

  const filter = getFilter(filterId);
  const viewing = photos.find((p) => p.id === viewingId) ?? null;

  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);

  // Release the camera and the photo blobs when the window closes.
  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      photosRef.current.forEach((p) => URL.revokeObjectURL(p.url));
    };
  }, []);

  // Attach the stream once the <video> is on screen.
  useEffect(() => {
    const video = videoRef.current;
    if (status !== "live" || !video || !streamRef.current) return;
    video.srcObject = streamRef.current;
    video.play().catch(() => {});
  }, [status]);

  const start = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setError(window.isSecureContext ? "This browser can't open the camera." : "The camera only works when the site is opened over HTTPS.");
      setStatus("error");
      return;
    }
    setError("");
    setStatus("starting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      if (!aliveRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      streamRef.current = stream;
      // If the camera is unplugged or revoked mid-session, go back to the start screen.
      stream.getVideoTracks()[0]?.addEventListener("ended", () => {
        if (streamRef.current !== stream) return;
        streamRef.current = null;
        setStatus("idle");
      });
      setStatus("live");
    } catch (err) {
      if (!aliveRef.current) return;
      setError(cameraErrorMessage(err));
      setStatus("error");
    }
  }, []);

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setStatus("idle");
  }, []);

  const wait = (ms: number) =>
    new Promise<void>((resolve, reject) =>
      setTimeout(() => (aliveRef.current && streamRef.current ? resolve() : reject(new Cancelled())), ms),
    );

  const flash = () => {
    if (prefersReducedMotion()) return;
    flashRef.current?.animate([{ opacity: 0.95 }, { opacity: 0 }], { duration: 450, easing: "ease-out" });
  };

  const shoot = async () => {
    const video = videoRef.current;
    if (shooting || !video || !video.videoWidth) return;
    const shots = mode === "strip" ? STRIP.frames : 1;
    const frames: HTMLCanvasElement[] = [];
    setViewingId(null);
    setShooting(true);
    try {
      for (let i = 0; i < shots; i++) {
        if (shots > 1) setProgress({ shot: i + 1, of: shots });
        for (let n = i === 0 ? 3 : 2; n > 0; n--) {
          setCountdown(n);
          await wait(1000);
        }
        setCountdown(null);
        frames.push(mode === "strip" ? grabFrame(video, STRIP.frameW, STRIP.frameH, filter) : grabFrame(video, 1200, 900, filter));
        flash();
        if (i < shots - 1) await wait(400);
      }
      const takenAt = new Date();
      const url = await toBlobUrl(mode === "strip" ? composeStrip(frames, takenAt) : frames[0]);
      if (!aliveRef.current) {
        URL.revokeObjectURL(url);
        return;
      }
      setPhotos((prev) => [{ id: ++photoId, url, kind: mode, takenAt }, ...prev]);
    } catch (err) {
      if (!(err instanceof Cancelled)) console.error("[PhotoBooth] capture failed:", err);
    } finally {
      if (aliveRef.current) {
        setCountdown(null);
        setProgress(null);
        setShooting(false);
      }
    }
  };

  const remove = (p: Photo) => {
    URL.revokeObjectURL(p.url);
    setPhotos((prev) => prev.filter((x) => x.id !== p.id));
    setViewingId(null);
  };

  const live = status === "live";

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#161618] text-white">
      <div className="relative min-h-0 flex-1 overflow-hidden bg-black">
        {live && (
          <video
            ref={videoRef}
            className="absolute inset-0 h-full w-full -scale-x-100 object-cover"
            style={{ filter: filterCss(filter) }}
            playsInline
            muted
            autoPlay
            aria-label="Camera preview"
          />
        )}

        {!live && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-8 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/10">
              <Camera size={26} aria-hidden="true" />
            </span>
            <h2 className="text-[18px] font-semibold tracking-[-0.01em]">Photo Booth</h2>
            <p className="max-w-[340px] text-[13px] leading-[1.5] text-white/65">
              Take a single photo or a four-shot strip. The camera feed and your photos stay in this browser tab. Nothing is uploaded.
            </p>
            {status === "error" && (
              <p role="alert" className="max-w-[340px] text-[13px] leading-[1.5] text-[#ff8a80]">
                {error}
              </p>
            )}
            <button
              type="button"
              onClick={start}
              disabled={status === "starting"}
              className="mt-1 inline-flex h-9 items-center gap-2 rounded-full bg-white px-4 text-[13px] font-medium text-black transition-opacity hover:bg-white/90 disabled:opacity-60"
            >
              {status === "starting" ? "Waiting for permission…" : status === "error" ? "Try again" : "Turn on camera"}
            </button>
          </div>
        )}

        {progress && (
          <div className="absolute left-1/2 top-3 -translate-x-1/2 rounded-full bg-black/55 px-3 py-1 text-[12px] font-medium backdrop-blur-sm" aria-live="polite">
            Photo {progress.shot} of {progress.of}
          </div>
        )}

        {countdown !== null && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-live="assertive">
            <span className="text-[120px] font-semibold leading-none tabular-nums [text-shadow:0_4px_30px_rgba(0,0,0,0.55)]">{countdown}</span>
          </div>
        )}

        <div ref={flashRef} className="pointer-events-none absolute inset-0 bg-white opacity-0" aria-hidden="true" />

        {viewing && (
          <div
            className="absolute inset-0 z-10 flex flex-col bg-black/90"
            role="dialog"
            aria-label="Photo"
            onKeyDown={(e) => e.key === "Escape" && setViewingId(null)}
          >
            <div className="flex shrink-0 items-center justify-end gap-1 p-2">
              <a
                href={viewing.url}
                download={fileName(viewing)}
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white/12 px-3 text-[12.5px] font-medium hover:bg-white/20"
              >
                <Download size={14} aria-hidden="true" /> Download
              </a>
              <button
                type="button"
                onClick={() => remove(viewing)}
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white/12 px-3 text-[12.5px] font-medium hover:bg-white/20"
              >
                <Trash2 size={14} aria-hidden="true" /> Delete
              </button>
              <button
                type="button"
                autoFocus
                onClick={() => setViewingId(null)}
                aria-label="Close photo"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/12 hover:bg-white/20"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
            <div className="flex min-h-0 flex-1 items-center justify-center px-4 pb-4">
              {/* eslint-disable-next-line @next/next/no-img-element -- local blob URL */}
              <img src={viewing.url} alt={viewing.kind === "strip" ? "Photo strip" : "Photo"} className="max-h-full max-w-full rounded-[6px] object-contain shadow-2xl" />
            </div>
          </div>
        )}
      </div>

      {live && (
        <div className="shrink-0 border-t border-white/10">
          <div className="scroll-area flex gap-1.5 overflow-x-auto px-3 py-2" role="group" aria-label="Filters">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                aria-pressed={f.id === filterId}
                disabled={shooting}
                onClick={() => setFilterId(f.id)}
                className={cx(
                  "h-7 shrink-0 rounded-full px-3 text-[12px] font-medium transition-colors disabled:opacity-50",
                  f.id === filterId ? "bg-white text-black" : "bg-white/10 text-white/85 hover:bg-white/18",
                )}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className={cx("grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-3", compact ? "py-3" : "py-2.5")}>
            <div className="flex justify-start">
              <div className="inline-flex rounded-full bg-white/10 p-0.5" role="group" aria-label="Mode">
                {(
                  [
                    ["photo", "Photo", Square],
                    ["strip", "Strip", Rows3],
                  ] as const
                ).map(([id, label, Icon]) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={mode === id}
                    disabled={shooting}
                    onClick={() => setMode(id)}
                    className={cx(
                      "inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium transition-colors disabled:opacity-50",
                      mode === id ? "bg-white text-black" : "text-white/80 hover:text-white",
                    )}
                  >
                    <Icon size={13} aria-hidden="true" /> {label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={shoot}
              disabled={shooting}
              aria-label={mode === "strip" ? "Take a four-photo strip" : "Take a photo"}
              className="flex h-14 w-14 items-center justify-center rounded-full border-[3px] border-white/90 transition-transform active:scale-95 disabled:opacity-60"
            >
              <span className={cx("block h-11 w-11 rounded-full bg-[#ff3b30] transition-transform", shooting && "scale-75")} />
            </button>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={stop}
                disabled={shooting}
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white/10 px-3 text-[12px] font-medium text-white/85 hover:bg-white/18 disabled:opacity-50"
              >
                <VideoOff size={14} aria-hidden="true" /> {compact ? "Off" : "Turn off"}
              </button>
            </div>
          </div>
        </div>
      )}

      {photos.length > 0 && (
        <div className="shrink-0 border-t border-white/10 px-3 py-2">
          <ul className="scroll-area flex gap-2 overflow-x-auto" aria-label="Your photos">
            {photos.map((p) => (
              <li key={p.id} className="shrink-0">
                <button
                  type="button"
                  onClick={() => setViewingId(p.id)}
                  aria-label={`Open ${p.kind === "strip" ? "strip" : "photo"} taken at ${p.takenAt.toLocaleTimeString()}`}
                  className={cx("block overflow-hidden rounded-[5px] ring-1 ring-white/15 hover:ring-white/60", viewingId === p.id && "ring-2 ring-white")}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- local blob URL */}
                  <img src={p.url} alt="" className={cx("h-14 object-cover", p.kind === "strip" ? "w-[19px]" : "w-[75px]")} />
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-1.5 text-[11px] text-white/45">Photos are cleared when you close this window. Open one to download it.</p>
        </div>
      )}
    </div>
  );
}
