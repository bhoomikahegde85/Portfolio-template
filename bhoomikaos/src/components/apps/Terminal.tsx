"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { portfolio } from "@/data/portfolio";
import { complete, formatPath, runCommand, type TerminalEffect, type TerminalLine } from "@/lib/terminal";
import { downloadResume, goToRecruiterMode, runAction, toggleTheme } from "@/lib/actions";
import { usePreferences } from "@/store/preferences";
import { useWindows } from "@/store/windows";
import { cx } from "@/components/ui/primitives";
import type { AppProps } from "@/components/desktop/AppContent";

interface Entry {
  id: number;
  prompt?: string;
  input?: string;
  lines: TerminalLine[];
}

const TONE: Record<NonNullable<TerminalLine["tone"]>, string> = {
  default: "",
  muted: "text-[#6e6e73] dark:text-[#98989f]",
  accent: "text-[#5b45cf] dark:text-[#b4a7ff]",
  success: "text-[#1f7a35] dark:text-[#7fd08c]",
  error: "text-[#c0392b] dark:text-[#ff8a80]",
  heading: "font-bold",
};

const user = portfolio.profile.shortName.toLowerCase();
let entryId = 0;

function banner(): Entry {
  return {
    id: ++entryId,
    lines: [
      { text: "Hi, welcome to my shell.", tone: "heading" },
      { text: "It's pretend, so nothing runs on your machine. Type `help` to look around, or `sudo hire-me` if you're feeling bold.", tone: "muted" },
      { text: "" },
    ],
  };
}

function applyEffect(effect: TerminalEffect) {
  switch (effect.type) {
    case "open-app":
      if (effect.app === "finder" && effect.focus) return useWindows.getState().open("finder", { focus: effect.focus });
      return useWindows.getState().open(effect.app, effect.focus ? { focus: effect.focus } : {});
    case "file":
      return runAction(effect.action);
    case "theme":
      if (effect.mode === "toggle") return toggleTheme();
      return usePreferences.getState().setTheme(effect.mode);
    case "download-resume":
      return downloadResume();
    case "recruiter":
      return goToRecruiterMode();
  }
}

export default function Terminal({ compact }: AppProps) {
  const [entries, setEntries] = useState<Entry[]>(() => [banner()]);
  const [value, setValue] = useState("");
  const [caret, setCaret] = useState(0);
  const [cwd, setCwd] = useState<string[]>([]);
  const [history, setHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState<number | null>(null);
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [entries]);

  useEffect(() => {
    if (!compact) inputRef.current?.focus({ preventScroll: true });
  }, [compact]);

  const prompt = `${user}@bhoomikaos ${formatPath(cwd)} %`;

  const syncCaret = () => setCaret(inputRef.current?.selectionStart ?? value.length);

  const submit = () => {
    const input = value;
    const result = runCommand(input, cwd, history);
    const effects = result.effects;
    if (effects.some((e) => e.type === "clear")) {
      setEntries([]);
    } else {
      setEntries((es) => [...es, { id: ++entryId, prompt, input, lines: result.lines }]);
    }
    if (input.trim()) setHistory((h) => [...h, input.trim()].slice(-100));
    setHistoryIdx(null);
    setCwd(result.cwd);
    setValue("");
    setCaret(0);
    // Let the output render before switching windows.
    setTimeout(() => effects.filter((e) => e.type !== "clear").forEach(applyEffect), 120);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      submit();
    } else if (e.key === "Tab") {
      e.preventDefault();
      const { value: next, options } = complete(value, cwd);
      if (next !== value) {
        setValue(next);
        setCaret(next.length);
      }
      if (options.length > 1) {
        setEntries((es) => [...es, { id: ++entryId, prompt, input: value, lines: [{ text: options.join("    "), tone: "accent" }] }]);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!history.length) return;
      const idx = historyIdx === null ? history.length - 1 : Math.max(0, historyIdx - 1);
      setHistoryIdx(idx);
      setValue(history[idx]);
      setCaret(history[idx].length);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      if (historyIdx === null) return;
      const idx = historyIdx + 1;
      if (idx >= history.length) {
        setHistoryIdx(null);
        setValue("");
        setCaret(0);
      } else {
        setHistoryIdx(idx);
        setValue(history[idx]);
        setCaret(history[idx].length);
      }
    } else if (e.key.toLowerCase() === "l" && e.ctrlKey) {
      e.preventDefault();
      setEntries([]);
    } else if (e.key.toLowerCase() === "c" && e.ctrlKey) {
      e.preventDefault();
      setEntries((es) => [...es, { id: ++entryId, prompt, input: `${value}^C`, lines: [] }]);
      setValue("");
      setCaret(0);
    }
  };

  const before = value.slice(0, caret);
  const at = value[caret] ?? " ";
  const after = value.slice(caret + 1);

  return (
    <div
      ref={scrollRef}
      className="scroll-area h-full cursor-text overflow-y-auto px-2.5 py-1.5 font-mono text-[12px] leading-[1.42]"
      style={{ background: "var(--terminal-bg)", color: "var(--terminal-text)" }}
      onClick={() => {
        if (!window.getSelection()?.toString()) inputRef.current?.focus({ preventScroll: true });
      }}
    >
      <div role="log" aria-live="polite" aria-label="Terminal output">
        {entries.map((entry) => (
          <div key={entry.id}>
            {entry.prompt !== undefined && (
              <div className="whitespace-pre-wrap break-words">
                <span>{entry.prompt}</span> <span>{entry.input}</span>
              </div>
            )}
            {entry.lines.map((l, i) => (
              <div key={i} className={cx("min-h-[1.42em] whitespace-pre-wrap break-words", TONE[l.tone ?? "default"])}>
                {l.href ? (
                  <a
                    href={l.href}
                    {...(l.href.startsWith("mailto:") ? {} : { target: "_blank", rel: "noopener noreferrer" })}
                    className="underline decoration-[#8e8e93] underline-offset-2 hover:decoration-current"
                  >
                    {l.text}
                  </a>
                ) : (
                  l.text
                )}
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="relative flex whitespace-pre-wrap break-all">
        <span className="shrink-0">{prompt}&nbsp;</span>
        <span aria-hidden="true" className="min-w-0">
          {before}
          <span className={cx(focused ? "caret bg-[#8e8e93] text-white dark:bg-[#c7c7cc] dark:text-black" : "outline outline-1 -outline-offset-1 outline-[#8e8e93]")}>{at}</span>
          {after}
        </span>
        <input
          ref={inputRef}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setCaret(e.target.selectionStart ?? e.target.value.length);
            setHistoryIdx(null);
          }}
          onKeyDown={onKeyDown}
          onKeyUp={syncCaret}
          onSelect={syncCaret}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          aria-label="Terminal command input"
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          className="absolute inset-0 w-full cursor-text opacity-0"
        />
      </div>
    </div>
  );
}
