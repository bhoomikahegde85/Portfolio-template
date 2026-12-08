"use client";

import Image from "next/image";
import { Check, Copy, Download, Mail, Send } from "lucide-react";
import { useState, type ReactNode } from "react";
import { portfolio } from "@/data/portfolio";
import { copyEmail, downloadResume } from "@/lib/actions";
import { LinkIcon } from "@/components/ui/BrandIcons";
import { PushButton, SidebarSection, SplitView, Toolbar } from "@/components/ui/AppLayout";
import { useWindowContext } from "@/components/desktop/WindowFrame";

function RoundAction({ label, onClick, href, children }: { label: string; onClick?: () => void; href?: string; children: ReactNode }) {
  const inner = (
    <>
      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-accent text-accent-contrast shadow-[0_1px_2px_rgba(0,0,0,0.2)]">{children}</span>
      <span className="text-[11px] text-accent">{label}</span>
    </>
  );
  const cls = "flex w-16 flex-col items-center gap-1";
  return href ? (
    <a href={href} className={cls}>
      {inner}
    </a>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {inner}
    </button>
  );
}

/**
 * Contacts-style card. There is no backend: "Compose" opens the visitor's
 * email app with a prefilled mailto: link, and the UI says so plainly.
 */
export default function Contact() {
  const { compact } = useWindowContext();
  const { profile } = portfolio;
  const [copied, setCopied] = useState(false);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const mailto = `mailto:${profile.email}?subject=${encodeURIComponent(subject || "Hello Bhoomika")}${message ? `&body=${encodeURIComponent(message)}` : ""}`;

  const sidebar = (
    <SidebarSection title="All Contacts">
      <li>
        <div className="flex items-center gap-2 rounded-[6px] bg-accent px-2 py-1.5 text-accent-contrast">
          {profile.photo ? <Image src={profile.photo} alt="" width={24} height={24} className="h-6 w-6 rounded-full object-cover" /> : null}
          <span className="truncate text-[13px] font-medium">{profile.name}</span>
        </div>
      </li>
    </SidebarSection>
  );

  const fields: { label: string; value: ReactNode }[] = [
    {
      label: "email",
      value: (
        <span className="flex min-w-0 items-center gap-2">
          <a href={`mailto:${profile.email}`} className="min-w-0 break-all text-accent hover:underline">
            {profile.email}
          </a>
          <button
            type="button"
            aria-label="Copy email address"
            onClick={async () => {
              if (await copyEmail()) {
                setCopied(true);
                setTimeout(() => setCopied(false), 1600);
              }
            }}
            className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-faint hover:bg-hover hover:text-ink"
          >
            {copied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
          </button>
        </span>
      ),
    },
    ...profile.links
      .filter((l) => l.kind !== "email")
      .map((l) => ({
        label: l.label.toLowerCase(),
        value: (
          <a href={l.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-w-0 max-w-full items-center gap-1.5 text-accent hover:underline">
            <LinkIcon kind={l.kind} size={13} /> <span className="min-w-0 break-all">{l.handle ?? l.href}</span>
          </a>
        ),
      })),
    { label: "location", value: profile.location },
    { label: "resume", value: <button type="button" onClick={downloadResume} className="text-accent hover:underline">{profile.resume.fileName}</button> },
  ];

  return (
    <SplitView sidebar={sidebar} sidebarWidth={200} showSidebar={!compact}>
      {!compact && <Toolbar />}
      <div className="scroll-area min-h-0 flex-1 overflow-x-hidden overflow-y-auto bg-window">
        <div className={`mx-auto max-w-[520px] pb-8 pt-4 ${compact ? "px-4" : "px-6"}`}>
          <div className="flex items-center gap-4">
            {profile.photo ? (
              <Image src={profile.photo} alt={`Portrait of ${profile.name}`} width={84} height={84} className="h-[84px] w-[84px] rounded-full object-cover shadow-[0_0_0_0.5px_rgba(0,0,0,0.2)]" />
            ) : null}
            <div>
              <h1 className="text-[22px] font-semibold leading-tight tracking-[-0.015em]">{profile.name}</h1>
              <p className="text-[13px] text-muted">{profile.title}</p>
            </div>
          </div>
          <div className="mt-4 flex gap-1">
            <RoundAction label="mail" href={`mailto:${profile.email}`}>
              <Mail size={16} aria-hidden="true" />
            </RoundAction>
            <RoundAction label="copy" onClick={() => void copyEmail()}>
              <Copy size={15} aria-hidden="true" />
            </RoundAction>
            <RoundAction label="resume" onClick={downloadResume}>
              <Download size={16} aria-hidden="true" />
            </RoundAction>
          </div>

          <dl className="mt-5 border-t border-line pt-3 text-[13px]">
            {fields.map((f) => (
              <div key={f.label} className="grid grid-cols-[72px_minmax(0,1fr)] gap-3 py-[5px]">
                <dt className="text-right text-faint">{f.label}</dt>
                <dd className="min-w-0 break-words">{f.value}</dd>
              </div>
            ))}
          </dl>

          <form
            className="mt-6 overflow-hidden rounded-[10px] bg-[var(--window-alt)] ring-[0.5px] ring-line-strong"
            onSubmit={(e) => {
              e.preventDefault();
              window.location.href = mailto;
            }}
            aria-labelledby="compose-h"
          >
            <p id="compose-h" className="border-b border-line px-3 py-2 text-[12px] font-semibold">
              New Message
            </p>
            <div className="flex items-center gap-2 border-b border-line px-3 py-1.5 text-[13px]">
              <span className="text-faint">To:</span>
              <span className="rounded-full bg-accent-soft px-2 text-accent">{profile.shortName}</span>
            </div>
            <label className="flex items-center gap-2 border-b border-line px-3 py-1.5 text-[13px]">
              <span className="text-faint">Subject:</span>
              <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Hello Bhoomika" className="flex-1 bg-transparent outline-none placeholder:text-faint focus-visible:[box-shadow:none]" />
            </label>
            <label className="block">
              <span className="sr-only">Message</span>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={5}
                placeholder="Write your message…"
                className="block w-full resize-none bg-transparent px-3 py-2 text-[13.5px] leading-relaxed outline-none placeholder:text-faint focus-visible:[box-shadow:none]"
              />
            </label>
            <div className="flex items-center justify-between gap-3 border-t border-line px-3 py-2">
              <p className="text-[11px] text-faint">Opens your email app. Nothing is sent from this site.</p>
              <PushButton type="submit" primary>
                <Send size={12} aria-hidden="true" /> Compose
              </PushButton>
            </div>
          </form>
        </div>
      </div>
    </SplitView>
  );
}
