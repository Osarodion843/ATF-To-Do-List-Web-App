-- The reminder job runs with the service role. It bypasses Row Level Security
-- but still needs table privileges, which 0001 only gave to `authenticated`.
-- Grant the least the job needs: read due items and their list names, and
-- record when a reminder was sent. It cannot change anything else.
grant usage on schema public to service_role;
grant select on public.lists to service_role;
grant select on public.items to service_role;
grant update (reminder_sent_at) on public.items to service_role;
