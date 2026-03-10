import { supabase } from "@/lib/supabaseClient";
import { notFound } from "next/navigation";
import { GameClient } from "./GameClient";

type GamePageProps = {
  params: Promise<{ gameId: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

async function getGame(gameId: string) {
  const { data, error } = await supabase
    .from("games")
    .select(
      "id, board_seed, board_size, status, player1_score, player2_score"
    )
    .eq("id", gameId)
    .single();

  if (error || !data) {
    return null;
  }

  return data;
}

export default async function GamePage({
  params,
  searchParams,
}: GamePageProps) {
  const { gameId } = await params;
  const resolvedSearchParams = await searchParams;
  const game = await getGame(gameId);

  if (!game) {
    notFound();
  }

  const p = typeof resolvedSearchParams.p === "string" ? resolvedSearchParams.p : undefined;
  const role = p === "p2" ? "player2" : "player1";

  const boardSeed = typeof game.board_seed === "string" ? game.board_seed : String(game.board_seed ?? "");
  const boardSize = Number(game.board_size) || 4;

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <GameClient
        role={role}
        initialGame={{
          gameId: game.id,
          boardSeed,
          boardSize,
          status: game.status,
          player1Score: game.player1_score,
          player2Score: game.player2_score,
          winner: null,
        }}
      />
    </div>
  );
}

