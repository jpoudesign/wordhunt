import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabaseClient";
import { randomUUID } from "crypto";

type CreateGameBody = {
  boardSize?: number;
};

function generateBoardSeed() {
  // Simple random seed for now; can be improved later.
  return randomUUID();
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as CreateGameBody;
    const boardSize = body.boardSize && body.boardSize >= 3 && body.boardSize <= 6 ? body.boardSize : 4;

    const boardSeed = generateBoardSeed();

    const { data, error } = await supabase
      .from("games")
      .insert({
        board_seed: boardSeed,
        board_size: boardSize,
        status: "waiting_for_opponent",
      })
      .select("id, board_seed, board_size")
      .single();

    if (error || !data) {
      console.error("Error creating game", error);
      const message =
        (error as { message?: string })?.message ??
        (error as { details?: string })?.details ??
        "Failed to create game";
      const code = (error as { code?: string })?.code;
      return NextResponse.json(
        { error: "Failed to create game", details: message, code },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        gameId: data.id,
        boardSeed: data.board_seed,
        boardSize: data.board_size,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Unexpected error creating game", err);
    return NextResponse.json({ error: "Unexpected server error" }, { status: 500 });
  }
}

