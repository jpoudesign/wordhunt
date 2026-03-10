import { NextRequest, NextResponse } from "next/server";
import { generateBoard } from "@/lib/board";
import { findAllBoardWords } from "@/lib/board-words";

/**
 * POST /api/board-words
 * Body: { boardSeed: string, boardSize?: number }
 * Returns all valid words for the board generated from the seed.
 * Use this when the client has boardSeed/boardSize (e.g. from game state).
 */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as {
      boardSeed?: string;
      boardSize?: number;
    };
    const boardSeed =
      typeof body.boardSeed === "string" ? body.boardSeed : String(body.boardSeed ?? "");
    const boardSize = Number(body.boardSize) || 4;

    if (!boardSeed.trim()) {
      return NextResponse.json(
        { error: "boardSeed is required" },
        { status: 400 }
      );
    }

    const board = generateBoard(boardSeed, boardSize);
    const words = findAllBoardWords(board);
    return NextResponse.json(words);
  } catch (err) {
    console.error("board-words error", err);
    return NextResponse.json(
      { error: "Failed to compute words" },
      { status: 500 }
    );
  }
}
