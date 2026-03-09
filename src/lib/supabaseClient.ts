import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "Missing Supabase env vars. Add to .env.local: NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY"
  );
}

if (!supabaseUrl.startsWith("https://")) {
  throw new Error(
    "NEXT_PUBLIC_SUPABASE_URL must start with https:// (e.g. https://xxxx.supabase.co)"
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

