import { beforeEach, describe, expect, it } from "vitest";
import { clampBounds, useWindows, MENU_BAR_HEIGHT, DOCK_RESERVE } from "@/store/windows";

const vp = { w: 1280, h: 800 };

beforeEach(() => {
  useWindows.setState({ windows: {}, zCounter: 10, focusedId: null, openCount: 0, viewport: vp });
});

describe("window manager", () => {
  it("opens windows inside the viewport and focuses the newest", () => {
    const s = useWindows.getState();
    s.open("about");
    s.open("research");
    const { windows, focusedId } = useWindows.getState();
    expect(focusedId).toBe("research");
    expect(windows.research!.z).toBeGreaterThan(windows.about!.z);
    for (const w of [windows.about!, windows.research!]) {
      expect(w.bounds.x).toBeGreaterThanOrEqual(0);
      expect(w.bounds.y).toBeGreaterThanOrEqual(MENU_BAR_HEIGHT);
      expect(w.bounds.x + w.bounds.w).toBeLessThanOrEqual(vp.w);
      expect(w.bounds.y + w.bounds.h).toBeLessThanOrEqual(vp.h - DOCK_RESERVE);
    }
  });

  it("re-opening an app reuses its window and passes a new payload", () => {
    const s = useWindows.getState();
    s.open("projects");
    const first = useWindows.getState().windows.projects!.payload.nonce;
    s.open("projects", { focus: "pq-vae" });
    const w = useWindows.getState().windows.projects!;
    expect(Object.keys(useWindows.getState().windows)).toEqual(["projects"]);
    expect(w.payload.focus).toBe("pq-vae");
    expect(w.payload.nonce).not.toBe(first);
  });

  it("focus brings a window to the front", () => {
    const s = useWindows.getState();
    s.open("about");
    s.open("skills");
    s.focus("about");
    const { windows, focusedId } = useWindows.getState();
    expect(focusedId).toBe("about");
    expect(windows.about!.z).toBeGreaterThan(windows.skills!.z);
  });

  it("minimise moves focus to the next window; open restores", () => {
    const s = useWindows.getState();
    s.open("about");
    s.open("skills");
    s.minimize("skills");
    expect(useWindows.getState().focusedId).toBe("about");
    expect(useWindows.getState().windows.skills!.minimized).toBe(true);
    s.open("skills");
    expect(useWindows.getState().windows.skills!.minimized).toBe(false);
  });

  it("maximise and restore round-trip bounds", () => {
    const s = useWindows.getState();
    s.open("notes");
    const before = useWindows.getState().windows.notes!.bounds;
    s.toggleMaximize("notes");
    const max = useWindows.getState().windows.notes!;
    expect(max.maximized).toBe(true);
    expect(max.bounds.w).toBeGreaterThan(before.w);
    s.toggleMaximize("notes");
    expect(useWindows.getState().windows.notes!.bounds).toEqual(before);
  });

  it("close removes the window and focuses the next", () => {
    const s = useWindows.getState();
    s.open("about");
    s.open("contact");
    s.close("contact");
    expect(useWindows.getState().windows.contact).toBeUndefined();
    expect(useWindows.getState().focusedId).toBe("about");
  });

  it("clamps windows dragged off-screen", () => {
    const b = clampBounds({ x: -500, y: -200, w: 600, h: 400 }, vp);
    expect(b.x).toBeGreaterThanOrEqual(0);
    expect(b.y).toBeGreaterThanOrEqual(MENU_BAR_HEIGHT);
    const far = clampBounds({ x: 5000, y: 5000, w: 600, h: 400 }, vp);
    expect(far.x + far.w).toBeLessThanOrEqual(vp.w);
    expect(far.y + far.h).toBeLessThanOrEqual(vp.h - DOCK_RESERVE);
  });
});
