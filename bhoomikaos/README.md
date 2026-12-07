# BhoomikaOS

An interactive portfolio for **Bhoomika R Hegde**, Machine Learning Engineer and Researcher. It looks and behaves like a macOS desktop: menu bar, dock with magnification, native-style windows, Finder, Spotlight, Control Centre, Mission Control, Launchpad and a simulated terminal. **Recruiter Mode** opens the classic one-page portfolio at bhoomikahegde.com in a new tab. Change `profile.recruiterUrl` in `portfolio.ts` to point it elsewhere. `/recruiter` redirects there too.

Stack: Next.js 16 (App Router), TypeScript, Tailwind CSS v4, Framer Motion, Zustand and Lucide (for small UI glyphs only). Type uses the native system font stack (SF Pro on Apple devices), so no web fonts are downloaded. The site uses no paid services, analytics or cookies.

---

## Run locally

```bash
cd bhoomikaos
npm install
npm run dev          # http://localhost:3000
```

Quality checks:

```bash
npm run typecheck    # tsc --noEmit
npm run lint         # eslint
npm test             # vitest: terminal, search, window manager, content integrity
npm run build        # production build
npm run check        # typecheck + lint + test
```

The project sits in its own folder, so the existing static site in the parent directory (`index.html`, `research.html`) is unchanged.

---

## Update your content

**Everything is in [`src/data/portfolio.ts`](src/data/portfolio.ts).** The types are in [`src/data/types.ts`](src/data/types.ts). All of these read from that one file:

- the windows and apps
- Finder's virtual filesystem
- the terminal (`ls`, `cat`, `experience`…)
- Spotlight search
- Recruiter Mode
- SEO metadata, JSON-LD and the sitemap

You don't need to change any components when the content changes.

| To change… | Edit |
|---|---|
| Name, title, summary, links, availability badge | `profile` |
| Jobs and teaching roles | `experience` (newest first) |
| Papers and studies | `research`. Every finding has a `level`: `verified`, `exploratory` or `ongoing` |
| Projects | `projects`. Optional sections (`problem`, `implementation`, `challenges`, `outcomes`) are hidden when empty |
| Skills | `skills`. Each skill must list `evidence` (an experience, project or research id). A test fails if a reference is broken |
| Education and certifications | `education`, `certifications`. Finder shows an empty Certifications folder until you add some |
| Notes: "Beyond the Algorithm" | `notes`. Set `placeholder: true` on a note until you've written it. It is then labelled "Draft — still being written" |

**Resume:** replace `public/resume.pdf`, and update `profile.resume.updated` if you like. The download file name is set in `profile.resume.fileName`.

**Content rules:** add only what's in your resume or published work. The tests check that ids are unique, that every skill's evidence exists and that no phone number appears in the data.

> ⚠️ `public/resume.pdf` is the PDF you supplied, and it **includes your phone number**. The website never shows the number, but anyone who downloads the PDF will see it. Export a copy without the number if you don't want it public.

### Deep links

- `/recruiter` redirects to `profile.recruiterUrl` (the classic portfolio)
- `/?open=research&focus=canine-eeg`: opens an app on a specific item. App ids are listed in `src/lib/apps.ts`.

---

## Window management architecture

```
src/store/windows.ts      Zustand store: the single source of truth for windows
src/lib/apps.ts           App registry: title, sizes, window chrome style, placement (no React)
src/lib/motion.ts         Shared spring/easing constants
src/components/icons/     Original SVG app icons (AppIcons.tsx), folders and documents (FileIcons.tsx)
src/components/ui/AppLayout.tsx  Native building blocks: SplitView sidebar, Toolbar, Segmented, SearchField, PushButton
src/components/desktop/
  WindowLayer.tsx         Renders every open window (AnimatePresence)
  WindowFrame.tsx         Title bar, traffic lights, drag, 8-way resize, keyboard move
  AppContent.tsx          AppId → code-split app component, plus an error boundary
  Dock.tsx                Magnifying dock, launch bounce, running dots, minimised windows, context menus
  MenuBar.tsx, ControlCentre.tsx, Spotlight.tsx, Overlays.tsx (Mission Control, Launchpad, context menu)
  Wallpaper.tsx           Vector wallpapers (layered SVG), cross-faded on change
  MobileShell.tsx         Home screen + full-screen apps on phones
src/lib/actions.ts        Shared side effects (open, download, theme, recruiter, copy)
```

- **Window chrome** comes from `chrome` in `apps.ts`: `titlebar` (Terminal, Preview), `unified` (sidebar under the traffic lights, app draws its own toolbar; Finder, Notes, Settings…) or `transparent` (About). In unified windows any element marked `data-drag-region` drags the window.
- **One window per app**, as on macOS. Calling `open(appId, { focus })` creates the window or brings it forward. It also passes a payload with a fresh `nonce`, and apps use the nonce to jump to the requested item.
- **z-order**: every focus takes the next value from a global `zCounter`. `focusedId` drives the active and inactive styling.
- **Geometry**: `clampBounds()` keeps windows between the menu bar and the dock and enforces each app's `minSize`. Windows are clamped again when the browser is resized. Maximise saves the window's bounds in `restore`.
- **Minimise** keeps the window mounted (for example, terminal history survives) and animates it toward the dock. The dock shows dots for running apps.
- **Every entry point uses the same store**: dock, menus, Spotlight, Finder, terminal effects, desktop icons and keyboard shortcuts.
- **Mobile** (< 768px) uses the same store. `MobileShell` shows the top-most window full-screen and adds a compact dock.
- The terminal is **pure** (`src/lib/terminal.ts`). Commands return text lines and declarative effects, and nothing is ever executed on the visitor's machine.

### Keyboard

| Shortcut | Action |
|---|---|
| ⌘K / Ctrl K | Spotlight |
| ⌥R / Alt R | Recruiter Mode |
| ⌥W / ⌥M / ⌥Z | Close / minimise / maximise the focused window |
| ⌥` | Cycle windows |
| ⌥D | Show desktop |
| ⌥↑ or F3 | Mission Control |
| ⌥L or F4 | Launchpad |
| ⌥T | Toggle light/dark |
| ⌥1 … ⌥0 | Open dock apps |
| ? | Shortcut sheet |
| Arrows on a focused title bar | Move the window (Shift moves faster, Alt resizes) |

---

## Wallpapers, icons and themes

- **Wallpapers** live in [`src/lib/wallpapers.ts`](src/lib/wallpapers.ts) and are drawn by [`Wallpaper.tsx`](src/components/desktop/Wallpaper.tsx) as layered SVG, with no image downloads. There are four: Lavender Flow (the default), Midnight, Soft Blush and Landscape. Each has separate light and dark palettes. A hidden fifth one, Aurora, is unlocked by an Easter egg. To add a "flow" wallpaper, give it six gradient bands. To use your own photo, put it in `public/wallpapers/` and add a `kind: "image"` entry. Only use images you have the right to use.
- **App icons** are original SVG artwork in [`AppIcons.tsx`](src/components/icons/AppIcons.tsx). Each is drawn on a 100×100 grid with a superellipse body, a sheen and hairline edges. The Calendar icon shows the visitor's real date. **Folder colours** (blue, graphite, lavender, rose, sage) are in `FileIcons.tsx` and can be changed in Settings → Appearance.
- **Theme tokens** are CSS variables in [`globals.css`](src/app/globals.css): `:root` for light and `.dark` for dark, each tuned separately. Materials (`material-menubar`, `material-sidebar`, `material-menu`, `dock-tray`) define the blur and translucency.
- **First visit:** light appearance with Lavender Flow. The About window opens once per browser session. **Preferences** (theme, wallpaper, folder colour, dock magnification, motion, icon positions) are saved in `localStorage` under `bhoomikaos.preferences`.
- **Reduced motion** follows the OS setting. Settings → Accessibility or Control Centre can override it.

## Deploy to Vercel

1. Push the repository to GitHub. If it isn't already, connect it in Vercel.
2. **New Project → Import**, then set **Root Directory** to `bhoomikaos`. The framework is detected as Next.js.
3. Optional: set the `NEXT_PUBLIC_SITE_URL` environment variable (for example `https://bhoomikahegde.com`). The canonical URLs, the sitemap and Open Graph use it.
4. Deploy. Security headers are set in `next.config.ts`. `X-Frame-Options` is `SAMEORIGIN` so the built-in PDF viewer can show the resume.

> The current live site is the static site in the repository root (with its own `vercel.json`). Deploying BhoomikaOS to the same domain replaces it, so try it on a preview URL first.

---

## Easter eggs

A few small ones that don't get in the way:

- `sudo hire-me`, `fortune`, `coffee` and `neofetch` in the terminal
- the Konami code (↑↑↓↓←→←→BA) unlocks a hidden wallpaper
