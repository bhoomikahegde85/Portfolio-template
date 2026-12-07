"use client";

import { Accessibility, AppWindow, Check, ChevronLeft, Contrast, Image as ImageIcon, Settings2, Dock as DockIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import { WALLPAPERS } from "@/lib/wallpapers";
import { usePreferences, type FolderColor, type Magnification, type MotionPreference, type ThemePreference } from "@/store/preferences";
import { useUI } from "@/store/ui";
import { useWindows } from "@/store/windows";
import { FolderIcon, FOLDER_COLORS } from "@/components/icons/FileIcons";
import { GroupBox, PushButton, SearchField, Segmented, SplitView, Toolbar, ToolbarButton } from "@/components/ui/AppLayout";
import { cx } from "@/components/ui/primitives";
import { useWindowContext } from "@/components/desktop/WindowFrame";
import { WallpaperThumb } from "@/components/desktop/Wallpaper";
import { useSystemDark } from "@/hooks/useEnvironment";
import type { AppProps } from "@/components/desktop/AppContent";

type Pane = "appearance" | "wallpaper" | "dock" | "accessibility" | "general";

const PANES: { id: Pane; label: string; color: string; icon: ReactNode }[] = [
  { id: "appearance", label: "Appearance", color: "#3a3a3c", icon: <Contrast size={13} /> },
  { id: "wallpaper", label: "Wallpaper", color: "#32ade6", icon: <ImageIcon size={13} /> },
  { id: "dock", label: "Desktop & Dock", color: "#1c1c1e", icon: <DockIcon size={13} /> },
  { id: "accessibility", label: "Accessibility", color: "#0a84ff", icon: <Accessibility size={13} /> },
  { id: "general", label: "General", color: "#8e8e93", icon: <Settings2 size={13} /> },
];

function Row({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 px-3.5 py-2.5">
      <div className="min-w-0">
        <p className="text-[13px]">{title}</p>
        {description ? <p className="text-[11.5px] text-faint">{description}</p> : null}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cx("relative h-[22px] w-[38px] rounded-full transition-colors", checked ? "bg-accent" : "bg-[rgba(0,0,0,0.14)] dark:bg-[rgba(255,255,255,0.18)]")}
    >
      <span className={cx("absolute top-[2px] h-[18px] w-[18px] rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,0.3)] transition-[left]", checked ? "left-[18px]" : "left-[2px]")} />
    </button>
  );
}

function ThemeCard({ value, label, active, onSelect }: { value: ThemePreference; label: string; active: boolean; onSelect: () => void }) {
  const preview = (dark: boolean) => (
    <span className={cx("relative block h-full w-full overflow-hidden", dark ? "bg-[#1e1d24]" : "bg-[#e9e6f3]")}>
      <span className={cx("absolute left-[12%] top-[18%] h-[56%] w-[70%] rounded-[3px] shadow-sm", dark ? "bg-[#2d2c33]" : "bg-white")}>
        <span className="mx-1 mt-1 flex gap-[2px]">
          <i className="h-1 w-1 rounded-full bg-[#ff5f57]" />
          <i className="h-1 w-1 rounded-full bg-[#febc2e]" />
          <i className="h-1 w-1 rounded-full bg-[#28c840]" />
        </span>
        <i className={cx("mx-1 mt-1.5 block h-1 w-3/5 rounded-full", dark ? "bg-white/25" : "bg-black/15")} />
      </span>
    </span>
  );
  return (
    <button type="button" role="radio" aria-checked={active} onClick={onSelect} className="flex flex-col items-center gap-1.5">
      <span className={cx("block h-[54px] w-[78px] overflow-hidden rounded-[7px] ring-[3px] ring-offset-1 ring-offset-[var(--window)]", active ? "ring-[var(--accent)]" : "ring-transparent")}>
        {value === "system" ? (
          <span className="flex h-full">
            <span className="w-1/2 overflow-hidden">{preview(false)}</span>
            <span className="w-1/2 overflow-hidden">{preview(true)}</span>
          </span>
        ) : (
          preview(value === "dark")
        )}
      </span>
      <span className={cx("text-[12px]", active && "font-semibold")}>{label}</span>
    </button>
  );
}

export default function Settings({ payload }: AppProps) {
  const initial = (PANES.find((p) => p.id === payload.focus)?.id ?? "appearance") as Pane;
  return <SettingsView key={payload.nonce} initial={initial} />;
}

/** System Settings: sidebar of panes, grouped inset rows on the right. */
function SettingsView({ initial }: { initial: Pane }) {
  const { compact } = useWindowContext();
  const [pane, setPane] = useState<Pane | null>(compact ? null : initial);
  const [query, setQuery] = useState("");
  const p = usePreferences();
  const systemDark = useSystemDark();
  const dark = p.theme === "dark" || (p.theme === "system" && systemDark);
  const wallpapers = WALLPAPERS.filter((w) => !w.hidden || p.unlocked.includes(w.id));
  const visiblePanes = PANES.filter((x) => x.label.toLowerCase().includes(query.trim().toLowerCase()));
  const current = PANES.find((x) => x.id === pane);

  const sidebar = (
    <>
      <SearchField value={query} onChange={setQuery} className="mb-3" label="Search settings" />
      <ul className="space-y-px">
        {visiblePanes.map((x) => (
          <li key={x.id}>
            <button
              type="button"
              onClick={() => setPane(x.id)}
              aria-current={pane === x.id ? "page" : undefined}
              className={cx("flex h-[28px] w-full items-center gap-2 rounded-[6px] px-1.5 text-left text-[13px]", pane === x.id ? "bg-accent text-accent-contrast" : "hover:bg-hover")}
            >
              <span className="flex h-[20px] w-[20px] items-center justify-center rounded-[5px] text-white shadow-[inset_0_0.5px_0_rgba(255,255,255,0.3)]" style={{ background: x.color }}>
                {x.icon}
              </span>
              {x.label}
            </button>
          </li>
        ))}
      </ul>
    </>
  );

  return (
    <SplitView sidebar={sidebar} sidebarWidth={220} showSidebar={!compact || !pane} showContent={!compact || !!pane}>
      <Toolbar
        title={current?.label ?? "System Settings"}
        leading={
          compact && pane ? (
            <ToolbarButton label="All settings" onClick={() => setPane(null)}>
              <ChevronLeft size={18} />
            </ToolbarButton>
          ) : null
        }
      />
      <div className="scroll-area min-h-0 flex-1 space-y-5 overflow-y-auto bg-[var(--window-alt)] px-6 py-5">
        {pane === "appearance" && (
          <>
            <GroupBox>
              <div className="flex items-center justify-between gap-4 px-3.5 py-3">
                <p className="text-[13px]">Appearance</p>
                <div role="radiogroup" aria-label="Appearance" className="flex gap-4">
                  <ThemeCard value="light" label="Light" active={p.theme === "light"} onSelect={() => p.setTheme("light")} />
                  <ThemeCard value="dark" label="Dark" active={p.theme === "dark"} onSelect={() => p.setTheme("dark")} />
                  <ThemeCard value="system" label="Auto" active={p.theme === "system"} onSelect={() => p.setTheme("system")} />
                </div>
              </div>
            </GroupBox>
            <GroupBox>
              <Row title="Folder colour" description="Desktop and Finder folders">
                <div role="radiogroup" aria-label="Folder colour" className="flex gap-1.5">
                  {(Object.keys(FOLDER_COLORS) as FolderColor[]).map((c) => (
                    <button
                      key={c}
                      type="button"
                      role="radio"
                      aria-checked={p.folderColor === c}
                      aria-label={FOLDER_COLORS[c].label}
                      title={FOLDER_COLORS[c].label}
                      onClick={() => p.setFolderColor(c)}
                      className={cx("rounded-[6px] p-0.5 ring-2", p.folderColor === c ? "ring-[var(--accent)]" : "ring-transparent")}
                    >
                      <FolderIcon size={30} color={c} />
                    </button>
                  ))}
                </div>
              </Row>
            </GroupBox>
          </>
        )}

        {pane === "wallpaper" && (
          <>
            <div className="flex items-center gap-4">
              <span className="relative block h-[90px] w-[150px] overflow-hidden rounded-[8px] shadow-[0_0_0_0.5px_rgba(0,0,0,0.2),0_2px_8px_rgba(0,0,0,0.15)]">
                <WallpaperThumb id={p.wallpaper} dark={dark} />
              </span>
              <div>
                <p className="text-[15px] font-semibold">{WALLPAPERS.find((w) => w.id === p.wallpaper)?.name}</p>
                <p className="text-[12px] text-faint">Adapts to light and dark appearance.</p>
              </div>
            </div>
            <div role="radiogroup" aria-label="Wallpaper" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {wallpapers.map((w) => (
                <button key={w.id} type="button" role="radio" aria-checked={p.wallpaper === w.id} onClick={() => p.setWallpaper(w.id)} className="text-center">
                  <span className={cx("relative block aspect-[16/10] overflow-hidden rounded-[7px] ring-[3px] ring-offset-1 ring-offset-[var(--window-alt)]", p.wallpaper === w.id ? "ring-[var(--accent)]" : "ring-transparent")}>
                    <WallpaperThumb id={w.id} dark={dark} />
                  </span>
                  <span className="mt-1 block text-[12px]">{w.name}</span>
                </button>
              ))}
            </div>
          </>
        )}

        {pane === "dock" && (
          <GroupBox>
            <Row title="Magnification" description="How much dock icons grow under the pointer">
              <Segmented<Magnification>
                size="sm"
                label="Magnification"
                value={p.magnification}
                onChange={p.setMagnification}
                options={[
                  { value: "off", label: "Off" },
                  { value: "subtle", label: "Subtle" },
                  { value: "expressive", label: "Large" },
                ]}
              />
            </Row>
            <Row title="Desktop icons" description="Return icons to the default grid">
              <PushButton onClick={p.resetIcons}>Clean Up</PushButton>
            </Row>
          </GroupBox>
        )}

        {pane === "accessibility" && (
          <GroupBox>
            <Row title="Reduce motion" description="Turns off window, dock and transition animations">
              <Switch label="Reduce motion" checked={p.motion === "reduced"} onChange={(v) => p.setMotion(v ? "reduced" : "system")} />
            </Row>
            <Row title="Animations" description="System follows your device setting">
              <Segmented<MotionPreference>
                size="sm"
                label="Animations"
                value={p.motion}
                onChange={p.setMotion}
                options={[
                  { value: "system", label: "System" },
                  { value: "full", label: "Full" },
                  { value: "reduced", label: "Reduced" },
                ]}
              />
            </Row>
          </GroupBox>
        )}

        {pane === "general" && (
          <>
            <GroupBox>
              <Row title="About Bhoomika" description="Open the introduction window">
                <PushButton onClick={() => useWindows.getState().open("about")}>
                  <AppWindow size={13} aria-hidden="true" /> Open
                </PushButton>
              </Row>
              <Row title="Reset preferences" description="Stored only in this browser">
                <PushButton
                  onClick={() => {
                    p.reset();
                    useUI.getState().notify("Preferences reset");
                  }}
                >
                  Reset…
                </PushButton>
              </Row>
            </GroupBox>
            <p className="flex items-center gap-1.5 px-1 text-[11.5px] text-faint">
              <Check size={12} aria-hidden="true" /> No sounds, cookies, analytics or tracking.
            </p>
          </>
        )}
      </div>
    </SplitView>
  );
}
