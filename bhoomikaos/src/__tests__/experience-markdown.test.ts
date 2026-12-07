import { describe, expect, it } from "vitest";
import { portfolio } from "@/data/portfolio";
import type { Experience } from "@/data/types";
import { fileName, folderOf, frontMatterLines, toMarkdown, tokenize } from "@/lib/experience-markdown";

const role: Experience = {
  id: "acme",
  organisation: "Acme",
  role: "Engineer",
  start: "Jan 2025",
  end: "Present",
  kind: "internship",
  summary: "Built things.",
  responsibilities: ["Owned the **API**."],
  contributions: [],
  achievements: ["Shipped it"],
  technologies: ["Go", "Redis"],
};

describe("toMarkdown", () => {
  it("writes front matter, the title, the summary and each non-empty section", () => {
    expect(toMarkdown(role)).toEqual([
      "---",
      "role: Engineer",
      "organisation: Acme",
      "type: Internship",
      "period: Jan 2025 – Present",
      "---",
      "",
      "# Engineer",
      "",
      "> Built things.",
      "",
      "## What I owned",
      "",
      "- Owned the **API**.",
      "",
      "## Highlights",
      "",
      "- **Shipped it**",
      "",
      "## Stack",
      "",
      "`Go` `Redis`",
    ]);
  });

  it("gives every real role a unique file name in its kind's folder", () => {
    const names = portfolio.experience.map((e) => `${folderOf(e)}/${fileName(e)}`);
    expect(new Set(names).size).toBe(names.length);
    expect(fileName(role)).toBe("acme.md");
    expect(folderOf(role)).toBe("internships");
  });
});

describe("tokenize", () => {
  it("colours front matter keys apart from their values", () => {
    expect(tokenize("role: Engineer", true).map((t) => t.kind)).toEqual(["key", "punctuation", "plain"]);
    expect(tokenize("role: Engineer", false).map((t) => t.kind)).toEqual(["plain"]);
  });

  it("finds bold and code inside list items and lines", () => {
    expect(tokenize("- Owned the **API**.", false)).toEqual([
      { kind: "bullet", text: "- " },
      { kind: "plain", text: "Owned the " },
      { kind: "bold", text: "**API**" },
      { kind: "plain", text: "." },
    ]);
    expect(tokenize("`Go` `Redis`", false).map((t) => t.kind)).toEqual(["code", "plain", "code"]);
  });

  it("marks headings and quotes", () => {
    expect(tokenize("## Stack", false)).toEqual([{ kind: "heading", text: "## Stack" }]);
    expect(tokenize("> Built things.", false).map((t) => t.kind)).toEqual(["punctuation", "quote"]);
  });
});

describe("frontMatterLines", () => {
  it("is true only between the opening and closing fences", () => {
    expect(frontMatterLines(["---", "a: 1", "---", "b: 2", "---"])).toEqual([false, true, false, false, false]);
  });
});
