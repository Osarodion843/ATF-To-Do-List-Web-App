import { createBrowserClient } from "@supabase/ssr";
import { supabasePublishableKey, supabaseUrl } from "./env";

/** Supabase client for Client Components. Session lives in cookies. */
export function createClient() {
  return createBrowserClient(supabaseUrl, supabasePublishableKey);
}
