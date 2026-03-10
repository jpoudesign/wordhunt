import { NextResponse } from "next/server";
import words from "an-array-of-english-words";

const WORD_SET = new Set(
  (words as string[])
    .filter((w) => w.length >= 3 && w.length <= 16)
    .map((w) => w.toUpperCase())
);

export async function GET() {
  return NextResponse.json(Array.from(WORD_SET));
}
