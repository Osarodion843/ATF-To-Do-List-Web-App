-- Initial schema: lists and items, owned per user, protected by Row Level Security.
-- Run once in the Supabase SQL editor (or with `supabase db push`).

-- Tables ---------------------------------------------------------------
create table public.lists (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name       text not null check (char_length(btrim(name)) between 1 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.items (
  id               uuid primary key default gen_random_uuid(),
  list_id          uuid not null references public.lists (id) on delete cascade,
  user_id          uuid not null default auth.uid() references auth.users (id) on delete cascade,
  text             text not null check (char_length(btrim(text)) between 1 and 500),
  done             boolean not null default false,
  completed_at     timestamptz,
  due_at           timestamptz,
  reminder_sent_at timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index lists_user_id_idx on public.lists (user_id);
create index items_list_id_idx on public.items (list_id);
create index items_user_id_idx on public.items (user_id);
create index items_due_open_idx on public.items (due_at)
  where done = false and due_at is not null;

-- Triggers -------------------------------------------------------------
create function public.lists_before_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;

create function public.items_before_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  if new.done and not old.done then
    new.completed_at = now();
  elsif not new.done and old.done then
    new.completed_at = null;
  end if;
  if new.due_at is distinct from old.due_at then
    new.reminder_sent_at = null;   -- a changed due date gets a fresh reminder
  end if;
  return new;
end $$;

create trigger lists_before_update before update on public.lists
  for each row execute function public.lists_before_update();
create trigger items_before_update before update on public.items
  for each row execute function public.items_before_update();

-- Row Level Security ---------------------------------------------------
alter table public.lists enable row level security;
alter table public.items enable row level security;

create policy lists_select_own on public.lists for select to authenticated
  using (user_id = (select auth.uid()));
create policy lists_insert_own on public.lists for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy lists_update_own on public.lists for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
create policy lists_delete_own on public.lists for delete to authenticated
  using (user_id = (select auth.uid()));

-- Items must belong to the caller AND sit in a list the caller owns.
create policy items_select_own on public.items for select to authenticated
  using (user_id = (select auth.uid()));
create policy items_insert_own on public.items for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.lists l
                where l.id = list_id and l.user_id = (select auth.uid()))
  );
create policy items_update_own on public.items for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.lists l
                where l.id = list_id and l.user_id = (select auth.uid()))
  );
create policy items_delete_own on public.items for delete to authenticated
  using (user_id = (select auth.uid()));

-- Open counts, evaluated with the caller's permissions -----------------
create view public.list_summaries with (security_invoker = true) as
select l.id, l.name, l.created_at, l.updated_at,
       count(i.id) filter (where not i.done) as open_count,
       count(i.id)                           as total_count
from public.lists l
left join public.items i on i.list_id = l.id
group by l.id;

-- Privileges: signed-in users only; the anonymous role gets nothing ----
revoke all on public.lists, public.items, public.list_summaries from anon, public;
grant select, insert, update, delete on public.lists, public.items to authenticated;
grant select on public.list_summaries to authenticated;
