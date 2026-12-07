import { portfolio } from "@/data/portfolio";
import { APPS, isAppId, type AppId } from "./apps";
import { fileSystem, resolvePath, statusLabel, type FsFolder, type FsNode, type FileAction } from "./filesystem";

/**
 * A safe, simulated shell. Pure functions only: commands return text lines
 * and declarative effects. Nothing here touches the visitor's machine; the
 * Terminal component interprets effects (open an app, toggle theme…).
 */

export type LineTone = "default" | "muted" | "accent" | "success" | "error" | "heading";

export interface TerminalLine {
  text: string;
  tone?: LineTone;
  href?: string;
}

export type TerminalEffect =
  | { type: "clear" }
  | { type: "open-app"; app: AppId; focus?: string }
  | { type: "file"; action: FileAction }
  | { type: "theme"; mode: "light" | "dark" | "toggle" }
  | { type: "download-resume" }
  | { type: "recruiter" };

export interface TerminalResult {
  lines: TerminalLine[];
  effects: TerminalEffect[];
  cwd: string[];
}

const L = (text: string, tone?: LineTone, href?: string): TerminalLine => ({ text, tone, href });

export const COMMANDS: Record<string, string> = {
  help: "List available commands",
  whoami: "Who is this?",
  about: "Short introduction",
  experience: "Career timeline",
  skills: "Skills by category",
  projects: "Engineering projects",
  research: "Publications and studies",
  education: "Education",
  resume: "Open the resume (resume --download to save it)",
  contact: "How to reach me",
  ls: "List files",
  cd: "Change directory",
  pwd: "Print working directory",
  cat: "Print a file",
  open: "Open a file, folder or app",
  theme: "theme [light|dark]: switch appearance",
  recruiter: "Open Recruiter Mode",
  clear: "Clear the screen",
  history: "Show command history",
  "sudo hire-me": "Try it",
};

export const HIDDEN_COMMANDS = ["echo", "date", "fortune", "sudo", "exit", "neofetch", "coffee"];

export function formatPath(cwd: string[]): string {
  return cwd.length ? `~/${cwd.join("/")}` : "~";
}

function splitPath(input: string, cwd: string[]): string[] | null {
  let parts = [...cwd];
  let raw = input.trim();
  if (raw.startsWith("~")) {
    parts = [];
    raw = raw.slice(1);
  } else if (raw.startsWith("/")) {
    parts = [];
  }
  for (const seg of raw.split("/").filter(Boolean)) {
    if (seg === ".") continue;
    if (seg === "..") {
      if (parts.length === 0) continue;
      parts.pop();
      continue;
    }
    parts.push(seg);
  }
  // Canonicalise casing against the real tree.
  const canon: string[] = [];
  let node: FsNode = fileSystem;
  for (const p of parts) {
    if (node.kind !== "folder") return null;
    const next: FsNode | undefined = node.children.find((c) => c.name.toLowerCase() === p.toLowerCase());
    if (!next) return null;
    canon.push(next.name);
    node = next;
  }
  return canon;
}

/** Tokenise respecting simple quotes, so `cat "Beyond Work/x.md"` works. */
export function tokenize(input: string): string[] {
  const out: string[] = [];
  const re = /"([^"]*)"|'([^']*)'|(\S+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(input))) out.push(m[1] ?? m[2] ?? m[3]);
  return out;
}

function listFolder(folder: FsFolder): TerminalLine[] {
  if (folder.children.length === 0) return [L(folder.emptyMessage ?? "(empty)", "muted")];
  return folder.children.map((c) => (c.kind === "folder" ? L(`${c.name}/`, "accent") : L(c.name)));
}

const FORTUNES = [
  "A 0.50 AUC is a result, not a failure. Report it.",
  "Check the import before you check the model.",
  "Your epochs are not your sample size.",
  "If it only works on the test set you tuned on, it doesn't work.",
  "Retrieval is easy. Knowing it's good is the hard part.",
];

export function runCommand(input: string, cwd: string[], history: string[] = []): TerminalResult {
  const { profile, experience, research, projects, skills, education } = portfolio;
  const trimmed = input.trim();
  const res = (lines: TerminalLine[], effects: TerminalEffect[] = [], nextCwd = cwd): TerminalResult => ({
    lines,
    effects,
    cwd: nextCwd,
  });
  if (!trimmed) return res([]);

  const [rawCmd, ...args] = tokenize(trimmed);
  const cmd = rawCmd.toLowerCase();
  const arg = args.join(" ");

  switch (cmd) {
    case "help":
      return res([
        L("Available commands", "heading"),
        ...Object.entries(COMMANDS).map(([k, v]) => L(`  ${k.padEnd(14)} ${v}`)),
        L(""),
        L("Tip: Tab completes, ↑/↓ browse history, Ctrl+L clears.", "muted"),
      ]);

    case "whoami":
      return res([L(profile.name, "heading"), L(profile.title), L(profile.location, "muted")]);

    case "about":
      return res([L(profile.name, "heading"), ...profile.introduction.map((p) => L(p)), L(""), L("→ opening About Me", "muted")], [
        { type: "open-app", app: "about" },
      ]);

    case "experience":
      return res([
        L("Experience", "heading"),
        ...experience.map((e) => L(`  ${`${e.start} – ${e.end}`.padEnd(22)} ${e.role}, ${e.organisation}`)),
        L(""),
        L("Run `open experience` for details.", "muted"),
      ]);

    case "skills":
      return res([
        L("Skills", "heading"),
        ...skills.flatMap((c) => [L(`  ${c.name}`, "accent"), L(`    ${c.skills.map((s) => s.name).join(" · ")}`)]),
      ]);

    case "projects":
      return res([
        L("Projects", "heading"),
        ...projects.map((p) => L(`  • ${p.title}  [${p.categories.join(", ")}]`)),
        L(""),
        L("Run `open projects` to explore.", "muted"),
      ]);

    case "research":
      return res([
        L("Research", "heading"),
        ...research.map((r) =>
          L(`  • ${r.title} (${[r.venue, r.year, statusLabel(r.status)].filter(Boolean).join(", ")})`),
        ),
        L(""),
        L("Run `open research` for methods and verified results.", "muted"),
      ]);

    case "education":
      return res([
        L("Education", "heading"),
        ...education.flatMap((e) => [
          L(`  ${e.institution} (${e.start} – ${e.end})`),
          L(`  ${e.degree}, ${e.field}`, "muted"),
        ]),
      ]);

    case "resume":
    case "cv":
      if (args.includes("--download") || args.includes("-d")) {
        return res([L("Downloading resume…", "success")], [{ type: "download-resume" }]);
      }
      return res([L("Opening Resume.pdf…", "success"), L("Use `resume --download` to save a copy.", "muted")], [
        { type: "file", action: { type: "pdf", title: "Resume.pdf", href: profile.resume.href } },
      ]);

    case "contact":
      return res([
        L("Contact", "heading"),
        ...profile.links.map((l) => L(`  ${l.label.padEnd(16)} ${l.handle ?? l.href}`, "default", l.href)),
      ]);

    case "pwd":
      return res([L(`/Users/${profile.shortName.toLowerCase()}${cwd.length ? "/" + cwd.join("/") : ""}`)]);

    case "ls": {
      const target = arg ? splitPath(arg, cwd) : cwd;
      if (!target) return res([L(`ls: ${arg}: No such file or directory`, "error")]);
      const node = resolvePath(target);
      if (!node) return res([L(`ls: ${arg}: No such file or directory`, "error")]);
      if (node.kind === "file") return res([L(node.name)]);
      return res(listFolder(node));
    }

    case "cd": {
      if (!arg || arg === "~") return res([], [], []);
      const target = splitPath(arg, cwd);
      const node = target && resolvePath(target);
      if (!target || !node) return res([L(`cd: no such file or directory: ${arg}`, "error")]);
      if (node.kind !== "folder") return res([L(`cd: not a directory: ${arg}`, "error")]);
      return res([], [], target);
    }

    case "cat": {
      if (!arg) return res([L("usage: cat <file>", "muted")]);
      const target = splitPath(arg, cwd);
      const node = target && resolvePath(target);
      if (!node) return res([L(`cat: ${arg}: No such file or directory`, "error")]);
      if (node.kind === "folder") return res([L(`cat: ${arg}: Is a directory`, "error")]);
      return res(node.text.split("\n").map((t) => L(t)));
    }

    case "open": {
      if (!arg) return res([L("usage: open <file | folder | app>", "muted")]);
      const appGuess = arg.toLowerCase().replace(/\s+/g, "");
      const appAliases: Record<string, AppId> = { lab: "research", researchlab: "research", aboutme: "about", cv: "preview" };
      const appId = isAppId(appGuess) ? appGuess : Object.hasOwn(appAliases, appGuess) ? appAliases[appGuess] : undefined;
      // A bare app name opens the app; paths (or names with "/") open files and folders.
      if (appId && appId !== "preview" && !arg.includes("/")) {
        return res([L(`Opening ${APPS[appId].title}…`, "success")], [{ type: "open-app", app: appId }]);
      }
      const target = splitPath(arg, cwd);
      const node = target && resolvePath(target);
      if (node && target && target.length > 0) {
        if (node.kind === "file") return res([L(`Opening ${node.name}…`, "success")], [{ type: "file", action: node.action }]);
        return res([L(`Opening ${node.name}…`, "success")], [{ type: "open-app", app: "finder", focus: target.join("/") }]);
      }
      if (appId === "preview") {
        return res([L("Opening Resume.pdf…", "success")], [
          { type: "file", action: { type: "pdf", title: "Resume.pdf", href: profile.resume.href } },
        ]);
      }
      if (appId) return res([L(`Opening ${APPS[appId].title}…`, "success")], [{ type: "open-app", app: appId }]);
      return res([L(`open: ${arg}: not found. Try \`ls\` or an app name like \`open research\`.`, "error")]);
    }

    case "theme": {
      const mode = args[0]?.toLowerCase();
      if (mode === "light" || mode === "dark") return res([L(`Appearance set to ${mode}.`, "success")], [{ type: "theme", mode }]);
      if (mode) return res([L("usage: theme [light|dark]", "muted")]);
      return res([L("Appearance toggled.", "success")], [{ type: "theme", mode: "toggle" }]);
    }

    case "recruiter":
      return res([L("Switching to Recruiter Mode…", "success")], [{ type: "recruiter" }]);

    case "clear":
      return res([], [{ type: "clear" }]);

    case "history":
      return res(history.map((h, i) => L(`  ${String(i + 1).padStart(3)}  ${h}`)));

    case "echo":
      return res([L(arg)]);

    case "date":
      return res([L(new Date().toString())]);

    case "fortune":
      return res([L(FORTUNES[history.length % FORTUNES.length], "accent")]);

    case "coffee":
      return res([L("  ( (", "muted"), L("   ) )", "muted"), L(" ........", "muted"), L(" |      |]", "muted"), L(" \\      /", "muted"), L("  `----'", "muted"), L("Brewing… ideas pair well with chai too.", "accent")]);

    case "neofetch":
      return res([
        L(`${profile.shortName.toLowerCase()}@bhoomikaos`, "heading"),
        L("────────────────────"),
        L(`OS        BhoomikaOS 1.0`),
        L(`Host      ${profile.location}`),
        L(`Role      ${profile.title}`),
        L(`Shell     portfolio-sh (simulated)`),
        L(`Papers    ${research.filter((r) => r.status !== "in-progress").length}`),
        L(`Projects  ${projects.length}`),
      ]);

    case "exit":
      return res([L("There is no escape. (Close the window with the red button.)", "muted")]);

    case "sudo": {
      if (arg.toLowerCase() === "hire-me" || arg.toLowerCase() === "hire me") {
        return res(
          [
            L("[sudo] password for recruiter: ••••••••", "muted"),
            L("Verifying credentials… ✓ good taste detected.", "success"),
            L("Granting permissions: coffee chat, interview, offer letter (pending).", "accent"),
            L("Opening Contact. I'd love to hear from you.", "default"),
          ],
          [{ type: "open-app", app: "contact" }],
        );
      }
      if (/rm\s+-rf/.test(arg)) return res([L("Nice try. This filesystem is read-only, and so is my resolve.", "error")]);
      return res([L(`${profile.shortName.toLowerCase()} is not in the sudoers file. This incident will be reported to the design team.`, "error")]);
    }

    default:
      return res([L(`command not found: ${rawCmd}. Type \`help\` for a list of commands.`, "error")]);
  }
}

/** Tab completion for commands (first token) and paths (later tokens). */
export function complete(input: string, cwd: string[]): { value: string; options: string[] } {
  const endsWithSpace = /\s$/.test(input);
  const tokens = tokenize(input);
  const commandNames = [...Object.keys(COMMANDS).filter((c) => !c.includes(" ")), "sudo"];

  if (tokens.length <= 1 && !endsWithSpace) {
    const prefix = (tokens[0] ?? "").toLowerCase();
    const options = commandNames.filter((c) => c.startsWith(prefix));
    if (options.length === 1) return { value: `${options[0]} `, options: [] };
    return { value: input, options };
  }

  const cmd = tokens[0].toLowerCase();
  // Locate the raw last token so quoted paths are replaced correctly.
  const re = /"[^"]*"?|'[^']*'?|\S+/g;
  let last: RegExpExecArray | null = null;
  let m: RegExpExecArray | null;
  while ((m = re.exec(input))) last = m;
  const partial = endsWithSpace || !last ? "" : last[0].replace(/^["']|["']$/g, "");
  const before = endsWithSpace || !last ? input : input.slice(0, last.index);

  if (cmd === "sudo") {
    return "hire-me".startsWith(partial) ? { value: `${before}hire-me`, options: [] } : { value: input, options: [] };
  }
  if (cmd === "theme") {
    const options = ["light", "dark"].filter((o) => o.startsWith(partial));
    return options.length === 1 ? { value: `${before}${options[0]}`, options: [] } : { value: input, options };
  }

  const slash = partial.lastIndexOf("/");
  const dirPart = slash >= 0 ? partial.slice(0, slash + 1) : "";
  const namePart = slash >= 0 ? partial.slice(slash + 1) : partial;
  const dir = splitPath(dirPart || ".", cwd);
  const node = dir && resolvePath(dir);
  if (!node || node.kind !== "folder") return { value: input, options: [] };

  let candidates = node.children.map((c) => (c.kind === "folder" ? `${c.name}/` : c.name));
  if (cmd === "open" && !dirPart) candidates = [...candidates, ...Object.keys(APPS).filter((a) => a !== "preview")];
  const options = candidates.filter((c) => c.toLowerCase().startsWith(namePart.toLowerCase()));
  const quote = (s: string) => (s.includes(" ") ? `"${s}"` : s);

  if (options.length === 1) {
    const completed = dirPart + options[0];
    return { value: `${before}${quote(completed)}${completed.endsWith("/") ? "" : " "}`, options: [] };
  }
  if (options.length > 1) {
    // Extend to the longest common prefix.
    let common = options[0];
    for (const o of options) while (!o.toLowerCase().startsWith(common.toLowerCase())) common = common.slice(0, -1);
    if (common.length > namePart.length) return { value: `${before}${dirPart}${common}`, options };
  }
  return { value: input, options };
}
