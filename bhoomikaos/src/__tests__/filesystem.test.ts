import { describe, expect, it } from "vitest";
import { fileSystem, resolvePath, toSortDate } from "@/lib/filesystem";
import { DOCK_APPS } from "@/lib/apps";

describe("virtual filesystem", () => {
  it("has the Finder sidebar locations", () => {
    for (const name of ["About Me", "Applications", "Experience", "Research", "Projects", "Education", "Beyond Work", "Publications"]) {
      expect(resolvePath([name])?.kind, name).toBe("folder");
    }
    expect(resolvePath(["Resume.pdf"])?.kind).toBe("file");
  });

  it("lists every dock app as an application", () => {
    const apps = resolvePath(["Applications"]);
    expect(apps?.kind).toBe("folder");
    if (apps?.kind === "folder") expect(apps.children.length).toBe(DOCK_APPS.length);
  });

  it("only publishes real dates", () => {
    expect(toSortDate("Aug 2026")).toBe(202608);
    expect(toSortDate("2024")).toBe(202400);
    expect(toSortDate(undefined)).toBeUndefined();
    const skills = resolvePath(["Skills"]);
    if (skills?.kind === "folder") for (const f of skills.children) expect(f.kind === "file" ? f.date : undefined).toBeUndefined();
  });

  it("root is the home folder", () => {
    expect(fileSystem.name).toBe("Bhoomika");
  });
});
