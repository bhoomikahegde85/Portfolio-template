/**
 * Application registry: metadata only (no React components) so that stores,
 * search and the terminal can import it without pulling in UI code.
 * Components are mapped in `components/desktop/AppContent.tsx`; icons in
 * `components/icons/AppIcons.tsx`.
 */

export type AppId =
  | "finder"
  | "about"
  | "experience"
  | "research"
  | "projects"
  | "skills"
  | "terminal"
  | "notes"
  | "calendar"
  | "contact"
  | "photobooth"
  | "settings"
  | "preview";

/**
 * Window chrome style:
 *  - "titlebar":    classic title bar with centred title (Terminal, Preview)
 *  - "unified":     sidebar runs full height; traffic lights sit over it and the
 *                   app draws its own toolbar (Finder, Notes, Settings…)
 *  - "transparent": no visible title bar; content runs to the top (About)
 *  - "ide":         a code-editor frame with its own 35px title bar (Experience)
 */
export type WindowChrome = "titlebar" | "unified" | "transparent" | "ide";

export interface AppMeta {
  id: AppId;
  title: string;
  /** Title shown in the menu bar when this app is active. */
  menuTitle: string;
  description: string;
  size: { w: number; h: number };
  minSize: { w: number; h: number };
  chrome: WindowChrome;
  /** Initial placement relative to the desktop centre. */
  placement?: "center" | "left-of-center";
  inDock: boolean;
  keywords: string[];
}

export const APPS: Record<AppId, AppMeta> = {
  finder: {
    id: "finder",
    title: "Finder",
    menuTitle: "Finder",
    description: "Browse the portfolio as files and folders",
    size: { w: 900, h: 560 },
    minSize: { w: 560, h: 340 },
    chrome: "unified",
    inDock: true,
    keywords: ["files", "folders", "explorer", "browse"],
  },
  about: {
    id: "about",
    title: "About Bhoomika",
    menuTitle: "About Bhoomika",
    description: "Profile, education and interests",
    size: { w: 620, h: 470 },
    minSize: { w: 440, h: 360 },
    chrome: "transparent",
    placement: "left-of-center",
    inDock: true,
    keywords: ["profile", "bio", "who", "summary", "education", "about me"],
  },
  experience: {
    id: "experience",
    title: "Experience",
    menuTitle: "Code",
    description: "My roles, opened as files in a code editor",
    size: { w: 1040, h: 640 },
    minSize: { w: 600, h: 400 },
    chrome: "ide",
    inDock: true,
    keywords: ["work", "jobs", "career", "timeline", "internships"],
  },
  research: {
    id: "research",
    title: "Research Lab",
    menuTitle: "Research Lab",
    description: "Publications, methods and verified results",
    size: { w: 980, h: 640 },
    minSize: { w: 600, h: 400 },
    chrome: "unified",
    inDock: true,
    keywords: ["papers", "publications", "eeg", "defi", "review"],
  },
  projects: {
    id: "projects",
    title: "Projects",
    menuTitle: "Projects",
    description: "Engineering project workspace",
    size: { w: 960, h: 620 },
    minSize: { w: 600, h: 400 },
    chrome: "unified",
    inDock: true,
    keywords: ["builds", "github", "systems", "code"],
  },
  skills: {
    id: "skills",
    title: "Skills",
    menuTitle: "Skills",
    description: "Skill map linked to evidence",
    size: { w: 880, h: 580 },
    minSize: { w: 520, h: 380 },
    chrome: "unified",
    inDock: true,
    keywords: ["stack", "tools", "languages", "technologies"],
  },
  terminal: {
    id: "terminal",
    title: "Terminal",
    menuTitle: "Terminal",
    description: "A safe, simulated portfolio shell",
    size: { w: 700, h: 440 },
    minSize: { w: 420, h: 240 },
    chrome: "titlebar",
    inDock: true,
    keywords: ["shell", "command", "cli", "console"],
  },
  notes: {
    id: "notes",
    title: "Notes",
    menuTitle: "Notes",
    description: "Beyond the Algorithm",
    size: { w: 940, h: 580 },
    minSize: { w: 560, h: 360 },
    chrome: "unified",
    inDock: true,
    keywords: ["personal", "interests", "hobbies", "beyond", "skincare"],
  },
  calendar: {
    id: "calendar",
    title: "Calendar",
    menuTitle: "Calendar",
    description: "Career milestones by date",
    size: { w: 880, h: 580 },
    minSize: { w: 560, h: 400 },
    chrome: "unified",
    inDock: true,
    keywords: ["dates", "timeline", "milestones", "today", "month"],
  },
  contact: {
    id: "contact",
    title: "Contacts",
    menuTitle: "Contacts",
    description: "Email, links and CV",
    size: { w: 760, h: 540 },
    minSize: { w: 480, h: 380 },
    chrome: "unified",
    inDock: true,
    keywords: ["email", "reach", "hire", "linkedin", "github", "message", "contact"],
  },
  photobooth: {
    id: "photobooth",
    title: "Photo Booth",
    menuTitle: "Photo Booth",
    description: "Take photos and photo strips with your camera",
    size: { w: 760, h: 640 },
    minSize: { w: 460, h: 440 },
    chrome: "titlebar",
    inDock: true,
    keywords: ["camera", "photo", "selfie", "strip", "webcam", "picture", "filters"],
  },
  settings: {
    id: "settings",
    title: "System Settings",
    menuTitle: "System Settings",
    description: "Appearance, wallpaper, dock and accessibility",
    size: { w: 780, h: 560 },
    minSize: { w: 560, h: 400 },
    chrome: "unified",
    inDock: true,
    keywords: ["preferences", "theme", "dark", "wallpaper", "motion", "settings"],
  },
  preview: {
    id: "preview",
    title: "Preview",
    menuTitle: "Preview",
    description: "Document viewer",
    size: { w: 780, h: 700 },
    minSize: { w: 420, h: 360 },
    chrome: "titlebar",
    inDock: false,
    keywords: ["pdf", "resume", "cv", "document"],
  },
};

export const DOCK_APPS: AppId[] = (Object.keys(APPS) as AppId[]).filter((id) => APPS[id].inDock);

export const isAppId = (value: string): value is AppId => Object.hasOwn(APPS, value);
