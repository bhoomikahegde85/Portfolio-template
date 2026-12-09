import { describe, expect, it } from "vitest";
import { applyFilter, cameraErrorMessage, coverCrop, FILTERS, filterCss, getFilter, stripSize } from "@/lib/photobooth";

const px = (r: number, g: number, b: number) => [r, g, b, 255];

describe("photo booth filters", () => {
  it("has unique filter ids and falls back to the original", () => {
    expect(new Set(FILTERS.map((f) => f.id)).size).toBe(FILTERS.length);
    expect(getFilter("missing").id).toBe("original");
  });

  it("builds a CSS filter string for the live preview", () => {
    expect(filterCss(getFilter("original"))).toBe("none");
    expect(filterCss(getFilter("cool"))).toBe("hue-rotate(-18deg) saturate(1.15) brightness(1.03)");
  });

  it("matches the spec's grayscale matrix", () => {
    const data = px(255, 0, 0);
    applyFilter(data, { id: "t", label: "t", ops: [{ fn: "grayscale", amount: 1 }] });
    expect(data.slice(0, 3)).toEqual([54, 54, 54]);
    expect(data[3]).toBe(255);
  });

  it("inverts and clamps between steps", () => {
    const data = px(0, 128, 255);
    applyFilter(data, { id: "t", label: "t", ops: [{ fn: "invert", amount: 1 }] });
    expect(data.slice(0, 3)).toEqual([255, 127, 0]);

    const bright = px(200, 200, 200);
    applyFilter(bright, { id: "t", label: "t", ops: [{ fn: "brightness", amount: 2 }, { fn: "brightness", amount: 0.5 }] });
    expect(bright.slice(0, 3)).toEqual([128, 128, 128]);
  });

  it("leaves pixels alone for the original filter", () => {
    const data = px(10, 20, 30);
    applyFilter(data, getFilter("original"));
    expect(data).toEqual(px(10, 20, 30));
  });
});

describe("photo booth layout", () => {
  it("crops the centre of the camera frame to the target aspect", () => {
    expect(coverCrop(1280, 720, 4 / 3)).toEqual({ sx: 160, sy: 0, sw: 960, sh: 720 });
    expect(coverCrop(640, 640, 4 / 3)).toEqual({ sx: 0, sy: 80, sw: 640, sh: 480 });
  });

  it("sizes the strip for four frames and a caption", () => {
    expect(stripSize()).toEqual({ w: 536, h: 1600 });
  });

  it("explains camera errors in plain words", () => {
    expect(cameraErrorMessage({ name: "NotAllowedError" })).toMatch(/blocked/);
    expect(cameraErrorMessage({ name: "NotFoundError" })).toMatch(/No camera/);
    expect(cameraErrorMessage(new Error("boom"))).toMatch(/couldn't start/);
  });
});
