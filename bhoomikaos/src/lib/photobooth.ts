/**
 * Photo Booth filters. Each filter is a list of CSS filter functions, so the
 * live preview can use a plain CSS `filter` on the <video>. Captures apply the
 * same functions to pixels with the colour matrices from the Filter Effects
 * spec, because `CanvasRenderingContext2D.filter` is missing in some Safari
 * versions. Preview and capture therefore match.
 */

export type FilterOp =
  | { fn: "grayscale"; amount: number }
  | { fn: "sepia"; amount: number }
  | { fn: "saturate"; amount: number }
  | { fn: "hue-rotate"; deg: number }
  | { fn: "brightness"; amount: number }
  | { fn: "contrast"; amount: number }
  | { fn: "invert"; amount: number };

export interface BoothFilter {
  id: string;
  label: string;
  ops: FilterOp[];
}

export const FILTERS: BoothFilter[] = [
  { id: "original", label: "Original", ops: [] },
  { id: "mono", label: "Mono", ops: [{ fn: "grayscale", amount: 1 }, { fn: "contrast", amount: 1.1 }] },
  { id: "noir", label: "Noir", ops: [{ fn: "grayscale", amount: 1 }, { fn: "contrast", amount: 1.6 }, { fn: "brightness", amount: 0.9 }] },
  { id: "sepia", label: "Sepia", ops: [{ fn: "sepia", amount: 0.85 }, { fn: "contrast", amount: 1.05 }] },
  { id: "faded", label: "Faded", ops: [{ fn: "saturate", amount: 0.7 }, { fn: "contrast", amount: 0.88 }, { fn: "brightness", amount: 1.08 }, { fn: "sepia", amount: 0.15 }] },
  { id: "vivid", label: "Vivid", ops: [{ fn: "saturate", amount: 1.6 }, { fn: "contrast", amount: 1.1 }] },
  { id: "cool", label: "Cool", ops: [{ fn: "hue-rotate", deg: -18 }, { fn: "saturate", amount: 1.15 }, { fn: "brightness", amount: 1.03 }] },
  { id: "xray", label: "X-ray", ops: [{ fn: "grayscale", amount: 1 }, { fn: "invert", amount: 1 }, { fn: "contrast", amount: 1.2 }] },
];

export const getFilter = (id: string) => FILTERS.find((f) => f.id === id) ?? FILTERS[0];

export function filterCss(filter: BoothFilter): string {
  if (!filter.ops.length) return "none";
  return filter.ops.map((op) => (op.fn === "hue-rotate" ? `hue-rotate(${op.deg}deg)` : `${op.fn}(${op.amount})`)).join(" ");
}

/** Row-major 3×3 colour matrix plus a per-channel offset (in 0–1 units). */
type Affine = { m: number[]; o: [number, number, number] };

function affine(op: FilterOp): Affine {
  switch (op.fn) {
    case "grayscale": {
      const a = 1 - Math.min(1, op.amount);
      return {
        m: [0.2126 + 0.7874 * a, 0.7152 - 0.7152 * a, 0.0722 - 0.0722 * a, 0.2126 - 0.2126 * a, 0.7152 + 0.2848 * a, 0.0722 - 0.0722 * a, 0.2126 - 0.2126 * a, 0.7152 - 0.7152 * a, 0.0722 + 0.9278 * a],
        o: [0, 0, 0],
      };
    }
    case "sepia": {
      const a = 1 - Math.min(1, op.amount);
      return {
        m: [0.393 + 0.607 * a, 0.769 - 0.769 * a, 0.189 - 0.189 * a, 0.349 - 0.349 * a, 0.686 + 0.314 * a, 0.168 - 0.168 * a, 0.272 - 0.272 * a, 0.534 - 0.534 * a, 0.131 + 0.869 * a],
        o: [0, 0, 0],
      };
    }
    case "saturate": {
      const s = op.amount;
      return {
        m: [0.213 + 0.787 * s, 0.715 - 0.715 * s, 0.072 - 0.072 * s, 0.213 - 0.213 * s, 0.715 + 0.285 * s, 0.072 - 0.072 * s, 0.213 - 0.213 * s, 0.715 - 0.715 * s, 0.072 + 0.928 * s],
        o: [0, 0, 0],
      };
    }
    case "hue-rotate": {
      const r = (op.deg * Math.PI) / 180;
      const c = Math.cos(r);
      const s = Math.sin(r);
      return {
        m: [
          0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928,
          0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.14, 0.072 - c * 0.072 - s * 0.283,
          0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072,
        ],
        o: [0, 0, 0],
      };
    }
    case "brightness":
      return { m: [op.amount, 0, 0, 0, op.amount, 0, 0, 0, op.amount], o: [0, 0, 0] };
    case "contrast": {
      const k = op.amount;
      const off = 0.5 - 0.5 * k;
      return { m: [k, 0, 0, 0, k, 0, 0, 0, k], o: [off, off, off] };
    }
    case "invert": {
      const a = Math.min(1, op.amount);
      const k = 1 - 2 * a;
      return { m: [k, 0, 0, 0, k, 0, 0, 0, k], o: [a, a, a] };
    }
  }
}

const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);

/** Applies a filter to RGBA pixels in place, clamping after each function as browsers do. */
export function applyFilter(data: Uint8ClampedArray | number[], filter: BoothFilter): void {
  if (!filter.ops.length) return;
  const steps = filter.ops.map(affine);
  for (let i = 0; i < data.length; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];
    for (const { m, o } of steps) {
      const nr = clamp(m[0] * r + m[1] * g + m[2] * b + o[0] * 255);
      const ng = clamp(m[3] * r + m[4] * g + m[5] * b + o[1] * 255);
      const nb = clamp(m[6] * r + m[7] * g + m[8] * b + o[2] * 255);
      r = nr;
      g = ng;
      b = nb;
    }
    data[i] = Math.round(r);
    data[i + 1] = Math.round(g);
    data[i + 2] = Math.round(b);
  }
}

/** Largest centred crop of a source with the given aspect ratio (width / height). */
export function coverCrop(srcW: number, srcH: number, aspect: number) {
  if (srcW / srcH > aspect) {
    const w = srcH * aspect;
    return { sx: (srcW - w) / 2, sy: 0, sw: w, sh: srcH };
  }
  const h = srcW / aspect;
  return { sx: 0, sy: (srcH - h) / 2, sw: srcW, sh: h };
}

/** Layout for a four-frame strip: frames stacked vertically with a caption band at the bottom. */
export const STRIP = { frameW: 480, frameH: 360, pad: 28, gap: 18, caption: 78, frames: 4 } as const;

export function stripSize() {
  const { frameW, frameH, pad, gap, caption, frames } = STRIP;
  return { w: frameW + pad * 2, h: pad + frames * frameH + (frames - 1) * gap + caption };
}

export function cameraErrorMessage(err: unknown): string {
  const name = err instanceof Error || (typeof err === "object" && err && "name" in err) ? String((err as { name: string }).name) : "";
  switch (name) {
    case "NotAllowedError":
    case "SecurityError":
      return "Camera access was blocked. Allow it in your browser's site settings, then try again.";
    case "NotFoundError":
    case "OverconstrainedError":
      return "No camera was found on this device.";
    case "NotReadableError":
    case "AbortError":
      return "Another app is using the camera. Close it and try again.";
    default:
      return "The camera couldn't start. Try again, or use a different browser.";
  }
}
