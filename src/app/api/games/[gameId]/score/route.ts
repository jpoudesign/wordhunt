import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabaseClient";

type ScoreBody = {
  role: "player1" | "player2";
  score: number;
  durationMs?: number;
  wordsFound?: string[];
};

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ gameId: string }> }
) {
  const { gameId } = await params;

  try {
    const body = (await req.json()) as ScoreBody;
    const { role, score } = body;

    if (!role || (role !== "player1" && role !== "player2")) {
      return NextResponse.json(
        { error: "Invalid role" },
        { status: 400 }
      );
    }

    if (typeof score !== "number" || score < 0) {
      return NextResponse.json(
        { error: "Invalid score" },
        { status: 400 }
      );
    }

    const update: Record<string, unknown> = {};
    const finishedAtField =
      role === "player1" ? "player1_finished_at" : "player2_finished_at";
    const scoreField = role === "player1" ? "player1_score" : "player2_score";

    update[scoreField] = score;
    update[finishedAtField] = new Date().toISOString();

    // First, update the game with this player's score.
    const { error: updateError } = await supabase
      .from("games")
      .update(update)
      .eq("id", gameId);

    if (updateError) {
      console.error("Error updating score", updateError);
      return NextResponse.json(
        { error: "Failed to submit score" },
        { status: 500 }
      );
    }

    // Then, fetch the full game row to compute winner and maybe mark completed.
    const { data: game, error: fetchError } = await supabase
      .from("games")
      .select(
        "id, board_seed, board_size, status, player1_score, player2_score"
      )
      .eq("id", gameId)
      .single();

    if (fetchError || !game) {
      console.error("Error fetching game after score update", fetchError);
      return NextResponse.json(
        { error: "Failed to load game after score update" },
        { status: 500 }
      );
    }

    let status = game.status as string;
    let winner: "player1" | "player2" | "tie" | null = null;

    if (game.player1_score != null && game.player2_score != null) {
      if (game.player1_score > game.player2_score) {
        winner = "player1";
      } else if (game.player2_score > game.player1_score) {
        winner = "player2";
      } else {
        winner = "tie";
      }
      status = "completed";

      const { error: statusError } = await supabase
        .from("games")
        .update({ status })
        .eq("id", gameId);

      if (statusError) {
        console.error("Error updating game status to completed", statusError);
      }
    }

    return NextResponse.json({
      gameId: game.id,
      boardSeed: game.board_seed,
      boardSize: game.board_size,
      status,
      player1Score: game.player1_score,
      player2Score: game.player2_score,
      winner,
    });
  } catch (err) {
    console.error("Unexpected error submitting score", err);
    return NextResponse.json(
      { error: "Unexpected server error" },
      { status: 500 }
    );
  }
}

