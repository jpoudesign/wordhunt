-- Run once in Supabase so both players get the exact same board.
--
-- Steps:
-- 1. Open https://supabase.com/dashboard and your project
-- 2. Click "SQL Editor" in the left sidebar
-- 3. Click "New query"
-- 4. Paste the line below and click "Run" (or Cmd+Enter)
-- 5. If you see "Success. No rows returned", the column was added.
-- 6. If you still get [PGRST204] in the app, wait 30–60 seconds for the
--    schema cache to refresh, or: Settings → API → "Reload schema cache" (if shown)
--
-- Then tell the app to use board_letters again (re-add the column to the API).

ALTER TABLE public.games
ADD COLUMN IF NOT EXISTS board_letters jsonb;
