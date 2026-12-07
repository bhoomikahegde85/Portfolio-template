import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-3 bg-canvas p-8 text-center text-ink">
      <p className="font-mono text-[13px] text-faint">zsh: no such file or directory</p>
      <h1 className="font-serif text-[40px] leading-none">This page doesn&apos;t exist.</h1>
      <div className="mt-2 flex gap-4 text-[14px]">
        <Link href="/" className="font-medium text-accent underline-offset-4 hover:underline">Back to the desktop</Link>
        <a href="https://bhoomikahegde.com" className="font-medium text-accent underline-offset-4 hover:underline">Recruiter Mode</a>
      </div>
    </main>
  );
}
