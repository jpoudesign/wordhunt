/**
 * Seeded PRNG (mulberry32) for deterministic board generation.
 * Same seed = same board for both players.
 */
function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** English letter frequency (approximate, for Boggle-style boards) */
const LETTERS = [
  ..."EEEEEEEEEEEEEEEEEEEEEEEEEEEEEE", // E
  ..."AAAAAAAAAAAAAAAAAAAAAAAA",       // A
  ..."RRRRRRRRRRRRRRRRRRRR",          // R
  ..."IIIIIIIIIIIIIIIIIIII",          // I
  ..."OOOOOOOOOOOOOOOOOO",            // O
  ..."TTTTTTTTTTTTTTTTTT",            // T
  ..."NNNNNNNNNNNNNNNNN",             // N
  ..."SSSSSSSSSSSSSSSS",              // S
  ..."LLLLLLLLLLLLLLL",               // L
  ..."CCCCCCCCCCCCCC",               // C
  ..."UUUUUUUUUUUUU",                // U
  ..."DDDDDDDDDDDD",                 // D
  ..."PPPPPPPPPPPPP",                // P
  ..."MMMMMMMMMMMM",                 // M
  ..."HHHHHHHHHHH",                  // H
  ..."GGGGGGGGGG",                   // G
  ..."BBBBBBBBB",                    // B
  ..."FFFFFFFFF",                    // F
  ..."YYYYYYYY",                     // Y
  ..."WWWWWWW",                      // W
  ..."KKKKKK",                       // K
  ..."VVVVV",                        // V
  ..."XXXX",                         // X
  ..."ZZZ",                          // Z
  ..."JJJ",                          // J
  ..."QQ",                           // Q
];

export function generateBoard(seed: string, size: number): string[][] {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    const c = seed.charCodeAt(i);
    hash = (hash << 5) - hash + c;
    hash = hash & hash;
  }
  const rand = mulberry32(Math.abs(hash) || 1);

  const board: string[][] = [];
  for (let r = 0; r < size; r++) {
    const row: string[] = [];
    for (let c = 0; c < size; c++) {
      const idx = Math.floor(rand() * LETTERS.length);
      row.push(LETTERS[idx]);
    }
    board.push(row);
  }
  return board;
}

/** Adjacent cells (including diagonals) for Boggle-style word formation */
const DIRS = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1],           [0, 1],
  [1, -1],  [1, 0],  [1, 1],
];

export function canFormWord(
  board: string[][],
  word: string
): boolean {
  const upper = word.toUpperCase();
  if (upper.length < 3) return false;

  const rows = board.length;
  const cols = board[0]?.length ?? 0;

  function dfs(r: number, c: number, idx: number, seen: Set<string>): boolean {
    if (idx === upper.length) return true;
    const key = `${r},${c}`;
    if (seen.has(key)) return false;
    if (r < 0 || r >= rows || c < 0 || c >= cols) return false;
    if (board[r][c] !== upper[idx]) return false;

    seen.add(key);
    for (const [dr, dc] of DIRS) {
      if (dfs(r + dr, c + dc, idx + 1, seen)) {
        seen.delete(key);
        return true;
      }
    }
    seen.delete(key);
    return false;
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (board[r][c] === upper[0] && dfs(r, c, 0, new Set())) {
        return true;
      }
    }
  }
  return false;
}

/** GamePigeon-style scoring: 3-4=1, 5=2, 6=3, 7+=5 */
export function scoreWord(word: string): number {
  const len = word.length;
  if (len <= 2) return 0;
  if (len <= 4) return 1;
  if (len === 5) return 2;
  if (len === 6) return 3;
  return 5;
}
