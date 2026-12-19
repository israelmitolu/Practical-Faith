/*
 * Both values are public: they ship to every browser, and row level security is what
 * protects people's data. To use your own project, set them in .env.local.
 */
export const SUPABASE_URL: string =
  import.meta.env.VITE_SUPABASE_URL ?? "https://ujfxhqicarfkhaiwxfts.supabase.co";
export const SUPABASE_KEY: string =
  import.meta.env.VITE_SUPABASE_KEY ??
  "sb_publishable_BFF9GpB-4TuOCzr6m_UJdQ_nYwyx_4w";

/** Where the signed-in session is kept on the device. */
export const SESSION_KEY = "account_session";
