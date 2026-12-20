import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { logOut } from "@/lib/actions/auth";
import { SubmitButton } from "@/components/SubmitButton";
import { ThemeToggle } from "@/components/ThemeToggle";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  // Defence in depth: the proxy already redirects signed-out visitors.
  const user = await requireUser();

  return (
    <div className="min-h-dvh">
      <a
        href="#main"
        className="sr-only rounded-lg bg-surface px-4 py-2 focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-10"
      >
        Skip to content
      </a>
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-2">
          <Link
            href="/lists"
            className="flex min-h-11 items-center text-lg font-semibold tracking-tight"
          >
            <span aria-hidden="true">✓&nbsp;</span>To-Do
          </Link>
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="hidden truncate text-sm text-muted sm:block"
              title={user.email}
            >
              {user.email}
            </span>
            <ThemeToggle />
            <form action={logOut}>
              <SubmitButton variant="secondary" pendingLabel="Logging out…">
                Log out
              </SubmitButton>
            </form>
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="mx-auto max-w-3xl px-4 py-6">
        {children}
      </main>
    </div>
  );
}
