import { describe, expect, it } from "vitest";
import { search, searchIndex } from "@/lib/search";

describe("spotlight search", () => {
  it("indexes every portfolio section", () => {
    const groups = new Set(searchIndex().map((i) => i.group));
    for (const g of ["Applications", "Actions", "Experience", "Research", "Projects", "Skills", "Education", "Notes", "Links"]) {
      expect(groups.has(g as never)).toBe(true);
    }
  });

  it("finds research by topic", () => {
    const r = search("eeg");
    expect(r.some((i) => i.id === "res:canine-eeg")).toBe(true);
  });

  it("requires every token to match", () => {
    expect(search("qdrant wldd").some((i) => i.id === "exp:wldd")).toBe(true);
    expect(search("qdrant zzzz")).toEqual([]);
  });

  it("ranks title prefix matches first", () => {
    expect(search("terminal")[0].id).toBe("app:terminal");
  });

  it("returns nothing for an empty query", () => {
    expect(search("   ")).toEqual([]);
  });
});
