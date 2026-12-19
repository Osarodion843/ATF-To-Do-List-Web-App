import { createClient } from "@supabase/supabase-js";
import { E2E_EMAIL_PREFIX } from "./test-user";

/** Deletes every account the browser tests created (their lists and items cascade). */
export default async function globalTeardown() {
  process.loadEnvFile(".env.local");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) {
    console.warn("Skipping e2e cleanup: SUPABASE_SERVICE_ROLE_KEY is not set.");
    return;
  }

  const admin = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await admin.auth.admin.listUsers({ perPage: 1000 });
  if (error) throw new Error(`e2e cleanup failed: ${error.message}`);

  const testUsers = data.users.filter((user) =>
    user.email?.startsWith(E2E_EMAIL_PREFIX),
  );
  for (const user of testUsers) {
    await admin.auth.admin.deleteUser(user.id);
  }
  console.log(`e2e cleanup: deleted ${testUsers.length} test account(s).`);
}
