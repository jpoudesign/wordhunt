import wordsImport from "an-array-of-english-words";
import { canFormWord, scoreWord } from "./board";

const rawWords = Array.isArray(wordsImport)
  ? wordsImport
  : (wordsImport as { default?: string[] }).default ?? [];
const WORD_LIST: string[] = rawWords
  .filter((w) => typeof w === "string" && w.length >= 3 && w.length <= 16)
  .map((w) => w.toUpperCase());

export type WordWithScore = { word: string; score: number };

/**
 * Find all valid words that can be formed on the board.
 * Returns words with scores, sorted by score descending, then alphabetically.
 */
export function findAllBoardWords(board: string[][]): WordWithScore[] {
  const found: WordWithScore[] = [];
  for (const word of WORD_LIST) {
    if (canFormWord(board, word)) {
      found.push({ word, score: scoreWord(word) });
    }
  }

  found.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.word.localeCompare(b.word);
  });

  return found;
}
