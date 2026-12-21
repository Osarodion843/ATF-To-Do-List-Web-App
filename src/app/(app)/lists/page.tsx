import type { Metadata } from "next";
import { AddForm } from "@/components/AddForm";
import { DueSoonPanel } from "@/components/DueSoonPanel";
import { ListCard } from "@/components/ListCard";
import { NotificationsCard } from "@/components/NotificationsCard";
import { createList } from "@/lib/actions/lists";
import { getDueSoon } from "@/lib/items";
import { getListSummaries } from "@/lib/lists";
import { requestTime } from "@/lib/request-time";

export const metadata: Metadata = { title: "Your lists" };

export default async function ListsPage() {
  const now = requestTime();
  const [lists, dueSoon] = await Promise.all([
    getListSummaries(),
    getDueSoon(now),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Your lists</h1>

      <DueSoonPanel items={dueSoon} now={now} />

      <section className="rounded-xl border border-line bg-surface p-4">
        <AddForm
          id="new-list-name"
          label="New list"
          placeholder="e.g. Groceries"
          fieldName="name"
          maxLength={100}
          submitLabel="Add list"
          action={createList}
          autoFocus={lists.length === 0}
        />
      </section>

      {lists.length === 0 ? (
        <section className="rounded-xl border border-dashed border-line p-8 text-center">
          <h2 className="font-semibold">Create your first list</h2>
          <p className="mt-1 text-muted">
            Give it a name above, like “Groceries” or “This week”, then open it
            to add items.
          </p>
        </section>
      ) : (
        <ul className="space-y-2" aria-label="Your lists">
          {lists.map((list) => (
            <ListCard key={list.id} list={list} />
          ))}
        </ul>
      )}

      <NotificationsCard />
    </div>
  );
}
