/**
 * Proves per-user isolation (PRD DATA-3) against a real Supabase project.
 *
 * Creates two throwaway users, A and B, signs each in with the public key
 * (exactly like the app), then checks that B can neither see nor change A's
 * data, and that signed-out requests get nothing. Both users and all their
 * rows are deleted at the end, even if a check fails.
 *
 * Usage: npm run test:rls   (reads .env.local; needs SUPABASE_SERVICE_ROLE_KEY)
 * Exits with code 1 if any check fails.
 */
import { randomBytes, randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = requireEnv("NEXT_PUBLIC_SUPABASE_URL");
const publishableKey = requireEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
const serviceRoleKey = requireEnv("SUPABASE_SERVICE_ROLE_KEY");

const RLS_VIOLATION = "42501";
const noSession = { auth: { persistSession: false, autoRefreshToken: false } };
const admin = createClient(url, serviceRoleKey, noSession);

let failures = 0;

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    console.error(`Missing ${name}. Add it to .env.local (see .env.example).`);
    process.exit(1);
  }
  return value;
}

function check(description: string, passed: boolean, detail = "") {
  if (!passed) failures++;
  console.log(
    `${passed ? "PASS" : "FAIL"}  ${description}${detail ? `  (${detail})` : ""}`,
  );
}

type TestUser = { id: string; client: SupabaseClient };

async function createSignedInUser(label: string): Promise<TestUser> {
  const email = `rls-test-${label}-${randomUUID()}@example.com`;
  const password = randomBytes(24).toString("base64url");
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error || !data.user)
    throw new Error(`Could not create user ${label}: ${error?.message}`);

  const client = createClient(url, publishableKey, noSession);
  const signIn = await client.auth.signInWithPassword({ email, password });
  if (signIn.error)
    throw new Error(`Could not sign in user ${label}: ${signIn.error.message}`);
  return { id: data.user.id, client };
}

async function insertOne<T>(
  client: SupabaseClient,
  table: string,
  row: Record<string, unknown>,
): Promise<T> {
  const { data, error } = await client
    .from(table)
    .insert(row)
    .select()
    .single();
  if (error)
    throw new Error(`Setup insert into ${table} failed: ${error.message}`);
  return data as T;
}

async function run(a: TestUser, b: TestUser) {
  // Setup: each user owns one list with one item.
  const listA = await insertOne<{ id: string }>(a.client, "lists", {
    name: "A's list",
  });
  const itemA = await insertOne<{ id: string }>(a.client, "items", {
    list_id: listA.id,
    text: "A's item",
  });
  const listB = await insertOne<{ id: string }>(b.client, "lists", {
    name: "B's list",
  });
  const itemB = await insertOne<{ id: string }>(b.client, "items", {
    list_id: listB.id,
    text: "B's item",
  });

  console.log("\nReading another user's data");
  const lists = await b.client.from("lists").select("id");
  check(
    "B sees only B's own lists",
    !lists.error && lists.data.every((l) => l.id !== listA.id),
  );
  const byId = await b.client.from("lists").select("id").eq("id", listA.id);
  check(
    "B gets no rows for A's list id",
    !byId.error && byId.data.length === 0,
  );
  const items = await b.client
    .from("items")
    .select("id")
    .eq("list_id", listA.id);
  check(
    "B gets no rows for A's items",
    !items.error && items.data.length === 0,
  );
  const summaries = await b.client.from("list_summaries").select("id");
  check(
    "B's open counts never include A's list",
    !summaries.error && summaries.data.every((s) => s.id !== listA.id),
  );

  console.log("\nChanging another user's data");
  const rename = await b.client
    .from("lists")
    .update({ name: "hacked" })
    .eq("id", listA.id)
    .select();
  check("B cannot rename A's list", !rename.error && rename.data.length === 0);
  const editItem = await b.client
    .from("items")
    .update({ text: "hacked" })
    .eq("id", itemA.id)
    .select();
  check(
    "B cannot edit A's item",
    !editItem.error && editItem.data.length === 0,
  );
  const tick = await b.client
    .from("items")
    .update({ done: true })
    .eq("id", itemA.id)
    .select();
  check("B cannot tick A's item", !tick.error && tick.data.length === 0);
  const delItem = await b.client
    .from("items")
    .delete()
    .eq("id", itemA.id)
    .select();
  check(
    "B cannot delete A's item",
    !delItem.error && delItem.data.length === 0,
  );
  const delList = await b.client
    .from("lists")
    .delete()
    .eq("id", listA.id)
    .select();
  check(
    "B cannot delete A's list",
    !delList.error && delList.data.length === 0,
  );

  console.log("\nWriting into another user's list or identity");
  const intrude = await b.client
    .from("items")
    .insert({ list_id: listA.id, text: "intruder" });
  check(
    "B cannot add an item to A's list",
    intrude.error?.code === RLS_VIOLATION,
    intrude.error?.code,
  );
  const move = await b.client
    .from("items")
    .update({ list_id: listA.id })
    .eq("id", itemB.id)
    .select();
  check(
    "B cannot move B's item into A's list",
    move.error?.code === RLS_VIOLATION ||
      (!move.error && move.data.length === 0),
    move.error?.code,
  );
  const spoof = await b.client
    .from("lists")
    .insert({ name: "spoofed", user_id: a.id });
  check(
    "B cannot create a list owned by A",
    spoof.error?.code === RLS_VIOLATION,
    spoof.error?.code,
  );
  const steal = await b.client
    .from("lists")
    .update({ user_id: b.id })
    .eq("id", listA.id)
    .select();
  check(
    "B cannot take ownership of A's list",
    !steal.error && steal.data.length === 0,
  );

  console.log("\nA's data is untouched");
  const after = await a.client
    .from("items")
    .select("text, done")
    .eq("id", itemA.id)
    .single();
  check(
    "A's item still exists, unchanged",
    !after.error && after.data.text === "A's item" && after.data.done === false,
  );
  const ownCount = await a.client
    .from("list_summaries")
    .select("open_count")
    .eq("id", listA.id)
    .single();
  check(
    "A still sees A's own open count (1)",
    !ownCount.error && ownCount.data.open_count === 1,
  );

  console.log("\nDevice notification subscriptions");
  const deviceA = {
    endpoint: `https://push.example.test/${randomUUID()}`,
    p256dh: "key-a",
    auth: "auth-a",
  };
  const ownDevice = await a.client.from("push_subscriptions").insert(deviceA);
  check(
    "A can register A's own device",
    ownDevice.error === null,
    ownDevice.error?.code,
  );
  const devices = await b.client.from("push_subscriptions").select("endpoint");
  check(
    "B cannot see A's devices",
    !devices.error &&
      devices.data.every((d) => d.endpoint !== deviceA.endpoint),
  );
  const unsubscribe = await b.client
    .from("push_subscriptions")
    .delete()
    .eq("endpoint", deviceA.endpoint)
    .select();
  check(
    "B cannot remove A's device",
    !unsubscribe.error && unsubscribe.data.length === 0,
  );
  const fakeDevice = await b.client.from("push_subscriptions").insert({
    endpoint: `https://push.example.test/${randomUUID()}`,
    p256dh: "key-b",
    auth: "auth-b",
    user_id: a.id,
  });
  check(
    "B cannot register a device for A",
    fakeDevice.error?.code === RLS_VIOLATION,
    fakeDevice.error?.code,
  );

  console.log("\nSigned-out (anonymous) requests");
  const anon = createClient(url, publishableKey, noSession);
  for (const table of [
    "lists",
    "items",
    "list_summaries",
    "push_subscriptions",
  ]) {
    const res = await anon.from(table).select("id");
    check(
      `Signed-out read of ${table} is refused`,
      res.error !== null || res.data.length === 0,
      res.error?.code,
    );
  }
  const anonInsert = await anon.from("lists").insert({ name: "anon" });
  check(
    "Signed-out insert is refused",
    anonInsert.error !== null,
    anonInsert.error?.code,
  );
}

async function main() {
  const users: TestUser[] = [];
  try {
    users.push(await createSignedInUser("a"), await createSignedInUser("b"));
    await run(users[0], users[1]);
  } catch (error) {
    failures++;
    console.error("\nERROR ", error instanceof Error ? error.message : error);
  } finally {
    // Deleting a user cascades to their lists and items.
    for (const user of users) {
      const { error } = await admin.auth.admin.deleteUser(user.id);
      if (error)
        console.error(
          `Cleanup: could not delete test user ${user.id}: ${error.message}`,
        );
    }
  }

  console.log(
    failures === 0
      ? "\nAll isolation checks passed."
      : `\n${failures} check(s) failed.`,
  );
  process.exit(failures === 0 ? 0 : 1);
}

await main();
