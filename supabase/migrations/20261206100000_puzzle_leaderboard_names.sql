-- Puzzle leaderboard (/subject-puzzles): names come from the server with the same rule as the challenge
-- boards (challenge_public_name: the student's registered name or the profile's full name as «محمد خ.»,
-- otherwise «مشارك»). The page used to read profiles.username directly, and almost every username is the
-- part of the account's email before the @.
CREATE OR REPLACE FUNCTION public.puzzle_leaderboard(p_limit int DEFAULT 50)
RETURNS TABLE (rank bigint, name text, me boolean, score int, solved_puzzles int, avatar_url text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH top AS (
    SELECT p.id, coalesce(p.score, 0)::int AS score, coalesce(p.solved_puzzles, 0)::int AS solved, p.avatar_url
    FROM public.profiles p
    WHERE coalesce(p.score, 0) > 0
    ORDER BY p.score DESC, p.solved_puzzles DESC NULLS LAST, p.id
    LIMIT greatest(1, least(coalesce(p_limit, 50), 100))
  )
  SELECT row_number() OVER (ORDER BY t.score DESC, t.solved DESC, t.id), public.challenge_public_name(t.id), t.id = auth.uid(),
         t.score, t.solved, t.avatar_url
  FROM top t
  WHERE auth.uid() IS NOT NULL
  ORDER BY 1;
$$;
REVOKE EXECUTE ON FUNCTION public.puzzle_leaderboard(int) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.puzzle_leaderboard(int) TO authenticated;
