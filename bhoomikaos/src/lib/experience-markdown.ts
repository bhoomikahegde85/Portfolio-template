import type { Experience } from "@/data/types";

/** The folder each kind of role sits in, in the order the explorer lists them. */
export const EXPERIENCE_FOLDERS: { kind: Experience["kind"]; folder: string }[] = [
  { kind: "full-time", folder: "full-time" },
  { kind: "internship", folder: "internships" },
  { kind: "teaching", folder: "teaching" },
];

const KIND_LABEL: Record<Experience["kind"], string> = {
  "full-time": "Full-time",
  internship: "Internship",
  teaching: "Teaching",
};

export function fileName(e: Experience): string {
  return `${e.id}.md`;
}

export function folderOf(e: Experience): string {
  return EXPERIENCE_FOLDERS.find((f) => f.kind === e.kind)?.folder ?? e.kind;
}

/**
 * A role written out as the Markdown file the editor shows: front matter for the
 * facts, then the same sections the old document view had. Lines, not one
 * string, because the editor numbers and colours them one at a time.
 */
export function toMarkdown(e: Experience): string[] {
  const lines = [
    "---",
    `role: ${e.role}`,
    `organisation: ${e.organisation}`,
    `type: ${KIND_LABEL[e.kind]}`,
    `period: ${e.start} – ${e.end}`,
    ...(e.location ? [`location: ${e.location}`] : []),
    "---",
    "",
    `# ${e.role}`,
    "",
    `> ${e.summary}`,
  ];

  const section = (title: string, items: string[]) => {
    if (!items.length) return;
    lines.push("", `## ${title}`, "", ...items.map((i) => `- ${i}`));
  };

  section("What I owned", e.responsibilities);
  section("What I built", e.contributions);
  section("Highlights", e.achievements.map((a) => `**${a}**`));

  if (e.technologies.length) {
    lines.push("", "## Stack", "", e.technologies.map((t) => `\`${t}\``).join(" "));
  }

  return lines;
}

/** How the editor colours a piece of a line. */
export type TokenKind = "plain" | "punctuation" | "key" | "heading" | "quote" | "bullet" | "bold" | "code";

export interface Token {
  kind: TokenKind;
  text: string;
}

/** `**bold**` and `` `code` `` inside a line; everything else is plain. */
function inline(text: string, base: TokenKind = "plain"): Token[] {
  const tokens: Token[] = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let last = 0;

  for (const match of text.matchAll(pattern)) {
    const at = match.index ?? 0;
    if (at > last) tokens.push({ kind: base, text: text.slice(last, at) });
    tokens.push({ kind: match[0].startsWith("**") ? "bold" : "code", text: match[0] });
    last = at + match[0].length;
  }

  if (last < text.length) tokens.push({ kind: base, text: text.slice(last) });

  return tokens;
}

/**
 * Splits one line of `toMarkdown`'s output into coloured pieces. It knows only
 * the Markdown that function writes, which is all the editor ever shows.
 */
export function tokenize(line: string, inFrontMatter: boolean): Token[] {
  if (line === "---") return [{ kind: "punctuation", text: line }];

  if (inFrontMatter) {
    const colon = line.indexOf(":");
    if (colon > 0) {
      return [
        { kind: "key", text: line.slice(0, colon) },
        { kind: "punctuation", text: ":" },
        { kind: "plain", text: line.slice(colon + 1) },
      ];
    }
  }

  const heading = /^(#{1,6}) (.*)$/.exec(line);
  if (heading) return [{ kind: "heading", text: line }];

  if (line.startsWith("> ")) {
    return [{ kind: "punctuation", text: "> " }, ...inline(line.slice(2), "quote")];
  }

  if (line.startsWith("- ")) {
    return [{ kind: "bullet", text: "- " }, ...inline(line.slice(2))];
  }

  return line ? inline(line) : [];
}

/** Which lines sit inside the front matter block at the top. */
export function frontMatterLines(lines: string[]): boolean[] {
  const inside: boolean[] = [];
  let open = false;
  let closed = false;

  for (const line of lines) {
    if (line === "---" && !closed) {
      inside.push(false);
      if (open) closed = true;
      open = !open;
      continue;
    }

    inside.push(open && !closed);
  }

  return inside;
}
