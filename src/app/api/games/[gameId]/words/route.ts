import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabaseClient";
import { generateBoard } from "@/lib/board";
import { findAllBoardWords } from "@/lib/board-words";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ gameId: string }> }
) {
  const { gameId } = await params;

  const { data: game, error } = await supabase
    .from("games")
    .select("board_seed, board_size, board_letters")
    .eq("id", gameId)
    .single();

  if (error || !game) {
    return NextResponse.json({ error: "Game not found" }, { status: 404 });
  }

  const boardSize = Number(game.board_size) || 4;
  let board: string[][];

  if (
    Array.isArray(game.board_letters) &&
    game.board_letters.length === boardSize &&
    Array.isArray(game.board_letters[0]) &&
    game.board_letters[0].length === boardSize
  ) {
    board = (game.board_letters as string[][]).map((row) =>
      row.map((cell) =>
        typeof cell === "string" ? cell.toUpperCase().trim() : String(cell)
      )
    );
  } else {
    const boardSeed =
      typeof game.board_seed === "string"
        ? game.board_seed
        : String(game.board_seed ?? "");
    board = generateBoard(boardSeed, boardSize);
  }

  const words = findAllBoardWords(board);
  return NextResponse.json(words);
}
