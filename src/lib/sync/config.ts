/*
 * These values are public: they ship to every browser, and row level security is what
 * protects people's data. To use your own project, set them in .env.local.
 */
export const SUPABASE_URL: string =
  import.meta.env.VITE_SUPABASE_URL ?? "https://ujfxhqicarfkhaiwxfts.supabase.co";
export const SUPABASE_KEY: string =
  import.meta.env.VITE_SUPABASE_KEY ??
  "sb_publishable_BFF9GpB-4TuOCzr6m_UJdQ_nYwyx_4w";

/** Says to Google which app is asking. Blank, or for another project, and Supabase asks. */
export const GOOGLE_CLIENT_ID: string =
  import.meta.env.VITE_GOOGLE_CLIENT_ID ??
  (import.meta.env.VITE_SUPABASE_URL
    ? ""
    : "1020156087367-129ejmt7a7ocbnf9ulam9j56kv6oeg8n.apps.googleusercontent.com");

/** Where the signed-in session is kept on the device. */
export const SESSION_KEY = "account_session";
