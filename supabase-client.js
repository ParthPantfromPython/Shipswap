/* Shared Ship Swap backend. This is a Supabase publishable key, intended for browser use. */
(function () {
  const SUPABASE_URL = "https://c--482e2033-264a-4586-aac8-e1f46e9dc5dc-prod.lovable.cloud";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_6X1qxY3HNqr4rzcF43JNAw_ucC2v8Oy";
  if (!window.supabase || typeof window.supabase.createClient !== "function") {
    console.error("Ship Swap could not load the shared Supabase JavaScript client.");
    window.shipSwapSupabase = null;
    return;
  }
  window.shipSwapSupabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
})();
