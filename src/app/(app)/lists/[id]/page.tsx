import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ListView } from "@/components/ListView";
import { parseItemFilter } from "@/lib/item-filter";
import { getItems } from "@/lib/items";
import { getListSummary } from "@/lib/lists";
import { requestTime } from "@/lib/request-time";

export async function generateMetadata({
  params,
}: PageProps<"/lists/[id]">): Promise<Metadata> {
  const list = await getListSummary((await params).id);
  return { title: list?.name ?? "List not found" };
}

export default async function ListPage({
  params,
  searchParams,
}: PageProps<"/lists/[id]">) {
  // Missing, malformed or someone else's list: all look the same.
  const list = await getListSummary((await params).id);
  if (!list) notFound();
  const items = await getItems(list.id);
  const filter = parseItemFilter((await searchParams).filter);

  return (
    <div className="space-y-4">
      <Link
        href="/lists"
        className="link inline-flex min-h-11 items-center text-sm"
      >
        ← All lists
      </Link>
      <ListView
        listId={list.id}
        name={list.name}
        items={items}
        filter={filter}
        now={requestTime()}
      />
    </div>
  );
}
