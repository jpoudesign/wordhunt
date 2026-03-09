import { NextRequest, NextResponse } from "next/server";
import words from "an-array-of-english-words";
import { canFormWord } from "@/lib/board";

const WORD_SET = new Set(
  (words as string[])
    .filter((w) => w.length >= 3 && w.length <= 16)
    .map((w) => w.toUpperCase())
);

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { word: string; board: string[][] };
    const { word, board } = body;

    if (!word || typeof word !== "string" || !Array.isArray(board)) {
      return NextResponse.json(
        { valid: false, error: "Invalid request" },
        { status: 400 }
      );
    }

    const upper = word.toUpperCase().trim();
    if (upper.length < 3) {
      return NextResponse.json({ valid: false, error: "Word too short" });
    }

    if (!WORD_SET.has(upper)) {
      return NextResponse.json({ valid: false, error: "Not a valid word" });
    }

    if (!canFormWord(board, upper)) {
      return NextResponse.json({
        valid: false,
        error: "Can't form word on board",
      });
    }

    return NextResponse.json({ valid: true });
  } catch {
    return NextResponse.json(
      { valid: false, error: "Server error" },
      { status: 500 }
    );
  }
}
