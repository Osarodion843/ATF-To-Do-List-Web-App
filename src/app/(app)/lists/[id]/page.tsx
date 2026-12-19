import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OpenCount } from "@/components/OpenCount";
import { getListSummary } from "@/lib/lists";

export async function generateMetadata({
  params,
}: PageProps<"/lists/[id]">): Promise<Metadata> {
  const list = await getListSummary((await params).id);
  return { title: list?.name ?? "List not found" };
}

export default async function ListPage({ params }: PageProps<"/lists/[id]">) {
  // Missing, malformed or someone else's list: all look the same.
  const list = await getListSummary((await params).id);
  if (!list) notFound();

  return (
    <div className="space-y-6">
      <Link href="/lists" className="link text-sm">
        ← All lists
      </Link>
      <header>
        <h1 className="text-2xl font-semibold break-words">{list.name}</h1>
        <OpenCount open={list.open_count} className="text-muted" />
      </header>
      {/* Items are added in phase 4. */}
      <section className="rounded-xl border border-dashed border-line p-8 text-center text-muted">
        Items are coming next.
      </section>
    </div>
  );
}
