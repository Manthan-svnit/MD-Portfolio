import Link from "next/link";

/**
 * Custom 404 Not Found page placeholder.
 */
export default function NotFound() {
  return (
    <section className="flex min-h-dvh flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="font-display text-3xl font-bold text-[var(--neon)]">404</h1>
      <p className="text-[var(--text-muted)]">Page not found.</p>
      <Link
        href="/"
        className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-[var(--neon)] px-5 py-2 text-sm font-medium text-[var(--text)] transition-colors hover:bg-[var(--surface)]"
      >
        Back to home
      </Link>
    </section>
  );
}
