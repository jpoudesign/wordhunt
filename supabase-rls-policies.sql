-- Run this in Supabase SQL Editor if "Failed to create game" appears.
-- Supabase enables Row Level Security (RLS) by default; these policies allow
-- anonymous create/read/update of games (no login required).

-- Allow anyone to insert new games
CREATE POLICY "Allow anonymous insert" ON public.games
  FOR INSERT WITH CHECK (true);

-- Allow anyone to read any game (needed for loading game page and submitting scores)
CREATE POLICY "Allow anonymous select" ON public.games
  FOR SELECT USING (true);

-- Allow anyone to update games (needed for submitting scores)
CREATE POLICY "Allow anonymous update" ON public.games
  FOR UPDATE USING (true);
