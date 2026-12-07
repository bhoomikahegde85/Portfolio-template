import { describe, expect, it } from "vitest";
import { complete, runCommand, tokenize } from "@/lib/terminal";

const text = (r: ReturnType<typeof runCommand>) => r.lines.map((l) => l.text).join("\n");

describe("terminal", () => {
  it("lists commands with help", () => {
    const r = runCommand("help", []);
    expect(text(r)).toContain("sudo hire-me");
    expect(r.effects).toEqual([]);
  });

  it("whoami prints the name", () => {
    expect(text(runCommand("whoami", []))).toContain("Bhoomika R Hegde");
  });

  it("ls shows the portfolio folders", () => {
    const out = text(runCommand("ls", []));
    for (const f of ["Experience/", "Research/", "Projects/", "Education/", "Certifications/", "Skills/", "Beyond Work/", "Resume.pdf"]) {
      expect(out).toContain(f);
    }
  });

  it("cd and cat navigate the virtual filesystem (case-insensitive)", () => {
    const cd = runCommand("cd research", []);
    expect(cd.cwd).toEqual(["Research"]);
    const files = text(runCommand("ls", cd.cwd));
    expect(files).toContain("Canine-EEG-Validation.md");
    expect(text(runCommand("cat Canine-EEG-Validation.md", cd.cwd))).toContain("0.5034");
    expect(runCommand("cd ..", cd.cwd).cwd).toEqual([]);
  });

  it("handles quoted paths with spaces", () => {
    expect(tokenize('cat "Beyond Work/x.md"')).toEqual(["cat", "Beyond Work/x.md"]);
    expect(runCommand('cd "Beyond Work"', []).cwd).toEqual(["Beyond Work"]);
  });

  it("reports errors for missing paths and unknown commands", () => {
    expect(runCommand("cd nowhere", []).lines[0].tone).toBe("error");
    expect(runCommand("cat nope.md", []).lines[0].tone).toBe("error");
    expect(text(runCommand("rm -rf /", []))).toContain("command not found");
  });

  it("open emits an app effect", () => {
    expect(runCommand("open research", []).effects).toEqual([{ type: "open-app", app: "research" }]);
    const file = runCommand("open Resume.pdf", []);
    expect(file.effects[0]).toMatchObject({ type: "file", action: { type: "pdf" } });
  });

  it("sudo hire-me opens Contact", () => {
    const r = runCommand("sudo hire-me", []);
    expect(r.effects).toEqual([{ type: "open-app", app: "contact" }]);
  });

  it("theme and clear produce effects", () => {
    expect(runCommand("theme dark", []).effects).toEqual([{ type: "theme", mode: "dark" }]);
    expect(runCommand("clear", []).effects).toEqual([{ type: "clear" }]);
  });

  it("tab-completes commands and paths", () => {
    expect(complete("he", []).value).toBe("help ");
    expect(complete("cat Res", []).options.length).toBeGreaterThan(0);
    expect(complete("cd Exp", []).value).toBe("cd Experience/");
    expect(complete("sudo h", []).value).toBe("sudo hire-me");
    expect(complete("cd Bey", []).value).toBe('cd "Beyond Work/"');
  });
});

describe("app ids", () => {
  it("rejects inherited property names", async () => {
    const { isAppId } = await import("@/lib/apps");
    for (const bad of ["constructor", "__proto__", "toString", "hasOwnProperty"]) expect(isAppId(bad)).toBe(false);
    expect(isAppId("finder")).toBe(true);
    expect(runCommand("open constructor", []).lines[0].tone).toBe("error");
  });
});
