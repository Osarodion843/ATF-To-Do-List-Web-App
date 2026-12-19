import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ListView } from "@/components/ListView";
import { getItems } from "@/lib/items";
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
  const items = await getItems(list.id);

  return (
    <div className="space-y-4">
      <Link
        href="/lists"
        className="link inline-flex min-h-11 items-center text-sm"
      >
        ← All lists
      </Link>
      <ListView listId={list.id} name={list.name} items={items} />
    </div>
  );
}
