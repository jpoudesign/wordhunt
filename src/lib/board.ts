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

/**
 * Standard Boggle dice (16 dice, 6 letters each).
 * Each die has a fixed set; we pick one letter per die for variety.
 */
const BOGGLE_DICE = [
  "AAEEGN", "ABBJOO", "ACHOPS", "AFFKPS",
  "AOOTTW", "CIMOTU", "DEILRX", "DELRVY",
  "DISTTY", "EEGHNW", "EEINSU", "EIRSTT",
  "ELRTTY", "HIMNQU", "HLNNRZ", "OTTTUW",
];

export function generateBoard(seed: string, size: number): string[][] {
  const s = String(seed ?? "").trim();
  let hash = 5381;
  for (let i = 0; i < s.length; i++) {
    hash = (Math.imul(hash, 33) + s.charCodeAt(i)) | 0;
  }
  const rand = mulberry32(Math.abs(hash) || 1);

  const numCells = size * size;
  const dice = BOGGLE_DICE.slice(0, Math.min(numCells, BOGGLE_DICE.length));

  const order: number[] = [];
  for (let i = 0; i < dice.length; i++) order.push(i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }

  const board: string[][] = [];
  let idx = 0;
  for (let r = 0; r < size; r++) {
    const row: string[] = [];
    for (let c = 0; c < size; c++) {
      const die = dice[order[idx % dice.length]];
      const letter = die[Math.floor(rand() * 6)];
      row.push(letter === "Q" ? "QU" : letter);
      idx++;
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
    if (idx >= upper.length) return true;
    const key = `${r},${c}`;
    if (seen.has(key)) return false;
    if (r < 0 || r >= rows || c < 0 || c >= cols) return false;
    const cell = board[r][c];
    const match = cell === "QU"
      ? upper.slice(idx, idx + 2) === "QU"
      : upper[idx] === cell;
    const advance = cell === "QU" ? 2 : 1;
    if (!match) return false;

    seen.add(key);
    for (const [dr, dc] of DIRS) {
      if (dfs(r + dr, c + dc, idx + advance, seen)) {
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

/** GamePigeon-style scoring: 3-4=100, 5=200, 6=300, 7+=500 */
export function scoreWord(word: string): number {
  const len = word.length;
  if (len <= 2) return 0;
  if (len <= 4) return 100;
  if (len === 5) return 200;
  if (len === 6) return 300;
  return 500;
}
