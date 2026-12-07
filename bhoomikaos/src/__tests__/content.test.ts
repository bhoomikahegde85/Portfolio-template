import { describe, expect, it } from "vitest";
import { portfolio } from "@/data/portfolio";
import { walk } from "@/lib/filesystem";

describe("portfolio content", () => {
  it("has unique ids per collection", () => {
    for (const list of [portfolio.experience, portfolio.research, portfolio.projects, portfolio.skills, portfolio.notes]) {
      const ids = list.map((x) => x.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it("every skill evidence reference resolves", () => {
    const sets = {
      experience: new Set(portfolio.experience.map((e) => e.id)),
      project: new Set(portfolio.projects.map((p) => p.id)),
      research: new Set(portfolio.research.map((r) => r.id)),
    };
    for (const c of portfolio.skills) {
      for (const s of c.skills) {
        expect(s.evidence.length, `${s.name} needs evidence`).toBeGreaterThan(0);
        for (const ref of s.evidence) expect(sets[ref.type].has(ref.id), `${s.name} → ${ref.type}:${ref.id}`).toBe(true);
      }
    }
  });

  it("project → research links resolve", () => {
    for (const p of portfolio.projects) {
      if (p.relatedResearch) expect(portfolio.research.some((r) => r.id === p.relatedResearch)).toBe(true);
    }
  });

  it("does not publish a phone number", () => {
    expect(JSON.stringify(portfolio)).not.toMatch(/\d{10}/);
  });

  it("filesystem paths are unique", () => {
    const paths = walk().map((e) => e.path.join("/"));
    expect(new Set(paths).size).toBe(paths.length);
  });
});
