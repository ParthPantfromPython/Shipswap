/* Public browser configuration: publishable key only. Never place a Supabase secret key here. */
(function () {
  const SUPABASE_URL = "https://hmcywsxpuwhbisdcvmiw.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_QMl9jSMBSovTiRXUHGlCag_OGGlUmiE";
  if (!window.supabase || typeof window.supabase.createClient !== "function") {
    console.error("Ship Swap could not load the Supabase JavaScript client.");
    window.shipSwapSupabase = null;
    return;
  }
  window.shipSwapSupabase = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY,
    {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    }
  );
})();
