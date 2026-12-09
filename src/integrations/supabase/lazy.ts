import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./types";

/**
 * The Supabase client, loaded on first use rather than with the page.
 *
 * supabase-js and its auth, storage and realtime parts are about a third of the
 * site's JavaScript, and none of it is needed to show a page: every hook that
 * reads from the database already renders fallback data first. Importing the
 * client here, on demand, keeps it out of the bundle the browser has to run
 * before anything appears, which is what made the first paint on phones slow.
 *
 * Code that runs when the page loads should use this. Pages that are already
 * loaded on demand (admin, account, contact) can keep importing the client
 * directly.
 */
let client: Promise<SupabaseClient<Database>> | undefined;

export const getSupabase = (): Promise<SupabaseClient<Database>> =>
  (client ??= import("./client").then((m) => m.supabase));
