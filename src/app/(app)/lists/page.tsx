import type { Metadata } from "next";

export const metadata: Metadata = { title: "Your lists" };

// Placeholder until lists are built in phase 3.
export default function ListsPage() {
  return (
    <section className="rounded-xl border border-line bg-surface p-6 text-center">
      <h1 className="text-xl font-semibold">Your lists</h1>
      <p className="mt-2 text-muted">
        You&apos;re signed in. Lists are coming next.
      </p>
    </section>
  );
}
