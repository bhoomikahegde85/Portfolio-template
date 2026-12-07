import { portfolio } from "@/data/portfolio";
import { BhoomikaOS } from "@/components/desktop/BhoomikaOS";

export default function Home() {
  const { profile } = portfolio;
  return (
    <>
      {/* Server-rendered summary for search engines, screen readers and no-JS visitors. */}
      <div className="sr-only">
        <h1>
          {profile.name} — {profile.title}
        </h1>
        {profile.summary.map((p) => (
          <p key={p}>{p}</p>
        ))}
        <a href={profile.recruiterUrl}>View the professional profile (Recruiter Mode)</a>
        <a href={profile.resume.href}>Download resume (PDF)</a>
      </div>
      <noscript>
        <div style={{ padding: 32, fontFamily: "system-ui", maxWidth: 640 }}>
          <p>BhoomikaOS needs JavaScript for the desktop experience.</p>
          <p>
            <a href={profile.recruiterUrl}>Open the professional profile</a> · <a href={profile.resume.href}>Download resume</a>
          </p>
        </div>
      </noscript>
      <BhoomikaOS />
    </>
  );
}
