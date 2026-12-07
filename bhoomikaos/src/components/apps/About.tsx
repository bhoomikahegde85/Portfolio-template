"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { portfolio } from "@/data/portfolio";
import { downloadResume, goToRecruiterMode } from "@/lib/actions";
import { useWindows } from "@/store/windows";
import { LinkIcon } from "@/components/ui/BrandIcons";
import { PushButton, Segmented } from "@/components/ui/AppLayout";
import { useWindowContext } from "@/components/desktop/WindowFrame";
import type { AppProps } from "@/components/desktop/AppContent";

type Tab = "overview" | "education" | "interests";

export default function About({ payload }: AppProps) {
  const initial: Tab = payload.focus === "education" ? "education" : payload.focus === "interests" ? "interests" : "overview";
  return <AboutView key={payload.nonce} initialTab={initial} />;
}

/** A blend of "About This Mac" and a Contacts card. */
function AboutView({ initialTab }: { initialTab: Tab }) {
  const [tab, setTab] = useState<Tab>(initialTab);
  const { compact } = useWindowContext();
  const scroller = useRef<HTMLDivElement>(null);
  const { profile, education, experience } = portfolio;
  const current = experience.find((e) => e.end === "Present");
  const edu = education[0];
  const wm = useWindows.getState();

  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [tab]);

  const rows: [string, string][] = [
    ...(current ? ([["Current role", `${current.role}, ${current.organisation}`]] as [string, string][]) : []),
    ...(edu ? ([["Education", `${edu.degree}, ${edu.field.replace("Computer Science and Engineering", "CSE")} · ${edu.institution}`]] as [string, string][]) : []),
    ["Location", profile.location],
    ["Availability", profile.availability.show ? profile.availability.label : "—"],
  ];

  return (
    <div ref={scroller} className="scroll-area h-full overflow-y-auto bg-window-alt">
      <div className={compact ? "px-5 pb-8 pt-6" : "px-8 pb-7 pt-10"}>
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
          <div className="shrink-0">
            {profile.photo ? (
              <Image
                src={profile.photo}
                alt={`Portrait of ${profile.name}`}
                width={132}
                height={132}
                priority
                className="h-[132px] w-[132px] rounded-full object-cover"
                style={{ boxShadow: "0 0 0 0.5px rgba(0,0,0,0.2), 0 6px 18px rgba(0,0,0,0.18)" }}
              />
            ) : (
              <div className="flex h-[132px] w-[132px] items-center justify-center rounded-full bg-gradient-to-b from-[#c9c2e0] to-[#9d90d0] text-[44px] font-semibold text-white">
                {profile.initials}
              </div>
            )}
          </div>
          <div className="min-w-0 flex-1 text-center sm:text-left">
            <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">{profile.name}</h1>
            <p className="mt-0.5 text-[14px] text-muted">{profile.title}</p>
            <dl className="mt-4 space-y-1.5 text-[12.5px]">
              {rows.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[96px_1fr] gap-3 text-left">
                  <dt className="text-right font-medium text-faint">{k}</dt>
                  <dd className="text-ink">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap justify-center gap-2 sm:justify-start sm:pl-[156px]">
          <PushButton primary onClick={() => wm.open("experience")}>
            View Experience
          </PushButton>
          <PushButton onClick={downloadResume}>Download Resume</PushButton>
          <PushButton onClick={() => wm.open("contact")}>Contact</PushButton>
        </div>
        <p className="mt-2 text-center text-[12px] sm:pl-[156px] sm:text-left">
          <button type="button" onClick={goToRecruiterMode} className="text-accent hover:underline">
            Open Recruiter Mode, the one-page version ›
          </button>
        </p>

        <div className="mt-7 flex justify-center">
          <Segmented<Tab>
            label="About sections"
            value={tab}
            onChange={setTab}
            options={[
              { value: "overview", label: "Overview" },
              { value: "education", label: "Education" },
              { value: "interests", label: "Interests" },
            ]}
          />
        </div>

        <div className="mx-auto mt-5 max-w-[540px] text-[14px] leading-[1.6]">
          {tab === "overview" && (
            <div className="space-y-5">
              <section>
                <h2 className="mb-1.5 text-[12px] font-semibold text-faint">Introduction</h2>
                {profile.introduction.map((p) => (
                  <p key={p} className="mb-2">
                    {p}
                  </p>
                ))}
              </section>
              <section>
                <h2 className="mb-1.5 text-[12px] font-semibold text-faint">Summary</h2>
                {profile.summary.map((p) => (
                  <p key={p} className="mb-2 text-[13.5px] text-muted">
                    {p}
                  </p>
                ))}
              </section>
              <section>
                <h2 className="mb-2 text-[12px] font-semibold text-faint">Links</h2>
                <ul className="flex flex-wrap gap-2">
                  {profile.links.map((l) => (
                    <li key={l.id}>
                      <a
                        href={l.href}
                        {...(l.kind === "email" ? {} : { target: "_blank", rel: "noopener noreferrer" })}
                        className="inline-flex h-[26px] items-center gap-1.5 rounded-[6px] bg-control px-2.5 text-[12.5px] font-medium shadow-[0_0_0_0.5px_var(--control-border),0_0.5px_1.5px_rgba(0,0,0,0.1)]"
                      >
                        <LinkIcon kind={l.kind} size={13} /> {l.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            </div>
          )}
          {tab === "education" &&
            education.map((e) => (
              <section key={e.id} className="rounded-[10px] bg-[var(--surface-sunken)] p-4 ring-[0.5px] ring-line">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-[15px] font-semibold">{e.institution}</h2>
                  <span className="text-[12px] tabular-nums text-faint">
                    {e.start} – {e.end}
                  </span>
                </div>
                <p className="text-[13px] text-muted">
                  {e.degree}, {e.field}
                  {e.location ? ` · ${e.location}` : ""}
                </p>
                {e.highlights.length > 0 && (
                  <ul className="mt-3 space-y-1 text-[13px]">
                    {e.highlights.map((h) => (
                      <li key={h} className="flex gap-2">
                        <span aria-hidden="true" className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-[var(--text-faint)]" />
                        {h}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          {tab === "interests" && (
            <div className="space-y-5">
              <section>
                <h2 className="mb-1.5 text-[12px] font-semibold text-faint">Current areas of interest</h2>
                <ul className="space-y-1 text-[13.5px]">
                  {profile.interests.map((i) => (
                    <li key={i} className="flex gap-2">
                      <span aria-hidden="true" className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-accent" />
                      {i}
                    </li>
                  ))}
                </ul>
              </section>
              <section>
                <h2 className="mb-1.5 text-[12px] font-semibold text-faint">Career interests</h2>
                {profile.careerInterests.map((c) => (
                  <p key={c}>{c}</p>
                ))}
              </section>
              <section>
                <h2 className="mb-1.5 text-[12px] font-semibold text-faint">Philosophy</h2>
                <blockquote className="border-l-2 border-accent pl-3 text-[14px] italic">“{profile.philosophy.quote}”</blockquote>
                {profile.philosophy.note ? <p className="mt-1 text-[11.5px] text-faint">{profile.philosophy.note}</p> : null}
              </section>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
