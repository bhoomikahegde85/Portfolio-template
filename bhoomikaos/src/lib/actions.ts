"use client";

import { portfolio } from "@/data/portfolio";
import { usePreferences } from "@/store/preferences";
import { useUI } from "@/store/ui";
import { useWindows } from "@/store/windows";
import type { FileAction } from "./filesystem";
import type { CommandId, SearchAction } from "./search";

/**
 * Side-effecting actions shared by the dock, menus, Spotlight, Finder and
 * the terminal. Keeping them here means every entry point behaves the same.
 */

/** Recruiter Mode is the classic one-page portfolio, opened in a new tab. */
export function goToRecruiterMode() {
  openExternal(portfolio.profile.recruiterUrl);
}


export function downloadResume() {
  const { href, fileName } = portfolio.profile.resume;
  const a = document.createElement("a");
  a.href = href;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  useUI.getState().notify("Downloading resume…");
}

export function openResume() {
  useWindows.getState().open("preview", { doc: { title: "Resume.pdf", href: portfolio.profile.resume.href } });
}

export async function copyText(text: string, label = "Copied to clipboard"): Promise<boolean> {
  try {
    let copied = false;
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        copied = true;
      } catch {
        // In-app browsers can expose the API but reject the call.
      }
    }
    if (!copied) {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      document.execCommand("copy");
      ta.remove();
    }
    useUI.getState().notify(label);
    return true;
  } catch {
    useUI.getState().notify("Couldn't access the clipboard");
    return false;
  }
}

export const copyEmail = () => copyText(portfolio.profile.email, "Email address copied");

/** Open Finder at a folder path such as "Research" or "Beyond Work". */
export function openFinderAt(path: string) {
  useWindows.getState().open("finder", { focus: path });
}

export function resolvedThemeIsDark(): boolean {
  return document.documentElement.classList.contains("dark");
}

export function toggleTheme() {
  usePreferences.getState().setTheme(resolvedThemeIsDark() ? "light" : "dark");
}

export function openExternal(href: string) {
  if (href.startsWith("mailto:")) {
    window.location.href = href;
    return;
  }
  // In-app browsers (WhatsApp, Instagram) often block new windows, so fall
  // back to navigating the current tab.
  const w = window.open(href, "_blank");
  if (w) {
    w.opener = null;
  } else {
    window.location.href = href;
  }
}

export function runCommand(command: CommandId) {
  switch (command) {
    case "toggle-theme":
      return toggleTheme();
    case "recruiter":
      return goToRecruiterMode();
    case "download-resume":
      return downloadResume();
    case "copy-email":
      return void copyEmail();
    case "show-desktop":
      return useWindows.getState().minimizeAll();
    case "welcome":
      return useWindows.getState().open("about");
    case "shortcuts":
      return useUI.getState().setShortcuts(true);
    case "mission-control":
      return useUI.getState().setMissionControl(true);
    case "launchpad":
      return useUI.getState().setLaunchpad(true);
  }
}

export function runAction(action: SearchAction | FileAction) {
  switch (action.type) {
    case "app":
      return useWindows.getState().open(action.app, action.focus ? { focus: action.focus } : {});
    case "pdf":
      return useWindows.getState().open("preview", { doc: { title: action.title, href: action.href } });
    case "url":
      return openExternal(action.href);
    case "command":
      return runCommand(action.command);
  }
}
