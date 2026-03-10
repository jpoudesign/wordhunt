"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { generateBoard, scoreWord } from "@/lib/board";

type Role = "player1" | "player2";

type GameSummary = {
  gameId: string;
  boardSeed: string;
  boardSize: number;
  boardLetters?: string[][];
  status: string;
  player1Score: number | null;
  player2Score: number | null;
  winner: Role | "tie" | null;
};

type WordWithScore = { word: string; score: number };

type GameClientProps = {
  initialGame: GameSummary;
  role: Role;
};

const GAME_DURATION_MS = 60_000;

export function GameClient({ initialGame, role }: GameClientProps) {
  const [game, setGame] = useState<GameSummary>(initialGame);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [allWords, setAllWords] = useState<WordWithScore[] | null>(null);
  const [wordsLoading, setWordsLoading] = useState(false);
  const [yourFoundWords, setYourFoundWords] = useState<WordWithScore[]>([]);

  const yourScore =
    role === "player1" ? game.player1Score : game.player2Score;
  const friendScore =
    role === "player1" ? game.player2Score : game.player1Score;
  const hasPlayed = yourScore != null;
  const isCompleted = game.status === "completed";

  const inviteUrl = useMemo(() => {
    if (typeof window === "undefined") return "";
    return `${window.location.origin}/g/${game.gameId}?p=p2`;
  }, [game.gameId]);

  const resultText = useMemo(() => {
    if (!isCompleted || game.winner == null) return null;
    if (game.winner === "tie") return "It's a tie!";
    const youWon = game.winner === role;
    return youWon ? "You win!" : "You lose!";
  }, [game.winner, isCompleted, role]);

  useEffect(() => {
    setGame(initialGame);
  }, [initialGame]);

  useEffect(() => {
    if (!hasPlayed || !isCompleted || allWords != null) return;
    setWordsLoading(true);
    let cancelled = false;
    const timeout = setTimeout(() => {
      if (!cancelled) {
        setAllWords([]);
        setWordsLoading(false);
      }
    }, 8000);
    fetch("/api/board-words", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        boardSeed: game.boardSeed,
        boardSize: game.boardSize,
      }),
    })
      .then((r) => (r.ok ? r.json() : []))
      .then((words: WordWithScore[]) => {
        if (!cancelled) setAllWords(Array.isArray(words) ? words : []);
      })
      .catch(() => {
        if (!cancelled) setAllWords([]);
      })
      .finally(() => {
        cancelled = true;
        clearTimeout(timeout);
        setWordsLoading(false);
      });
  }, [hasPlayed, isCompleted, game.boardSeed, game.boardSize, allWords]);

  async function submitScore(score: number, wordsFound: string[]) {
    setIsSubmitting(true);
    setError(null);
    setYourFoundWords(
      wordsFound
        .map((w) => ({ word: w, score: scoreWord(w) }))
        .sort((a, b) => b.score - a.score)
    );
    setGame((prev) => ({
      ...prev,
      player1Score: role === "player1" ? score : prev.player1Score,
      player2Score: role === "player2" ? score : prev.player2Score,
    }));
    try {
      const res = await fetch(`/api/games/${game.gameId}/score`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role,
          score,
          wordsFound,
          durationMs: GAME_DURATION_MS,
        }),
      });
      if (!res.ok) throw new Error("Failed to submit score");
      const updated = (await res.json()) as GameSummary;
      setGame(updated);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Something went wrong submitting score"
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleShareInvite() {
    if (!inviteUrl) return;
    const message = `Beat my Word Hunt score! Play: ${inviteUrl}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: "Word Hunt",
          text: message,
          url: inviteUrl,
        });
        setInfo("Shared!");
        return;
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(message);
      setInfo("Link copied! Paste it to your friend.");
    } catch {
      setInfo("Could not copy. Share the link manually.");
    }
  }

  function getShareResultText() {
    const myScore = yourScore ?? 0;
    const theirScore = friendScore ?? 0;
    const result =
      myScore > theirScore ? "I won" : myScore < theirScore ? "I lost" : "We tied";
    const topWords = allWords?.slice(0, 5).map((w) => w.word).join(", ") ?? "";
    const wordsPart = topWords ? `\nTop 5 words: ${topWords}.\n` : "\n";
    return `${result}! Final score: you ${theirScore}, me ${myScore}.${wordsPart}${inviteUrl}`;
  }

  async function handleShareResult() {
    const text = getShareResultText();
    try {
      if (navigator.share) {
        await navigator.share({
          title: "Word Hunt result",
          text,
          url: inviteUrl,
        });
        setInfo("Shared!");
        return;
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setInfo("Result copied! Paste to share.");
    } catch {
      setInfo("Could not copy. Share the link manually.");
    }
  }

  if (hasPlayed) {
    const resultsReady = !isCompleted || allWords !== null;
    return (
      <main className="relative flex h-[100dvh] min-h-screen max-w-md flex-col overflow-hidden bg-gradient-to-br from-amber-50 via-orange-50 to-amber-100 dark:from-zinc-950 dark:via-zinc-900 dark:to-zinc-950 text-center">
        <Link
          href="/"
          className="absolute top-6 left-6 z-10 text-sm font-medium text-amber-700/80 dark:text-amber-300/80 hover:text-amber-800 dark:hover:text-amber-200 transition-colors"
        >
          ← Home
        </Link>
        {!resultsReady ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-6 px-6">
            <h1 className="text-3xl font-bold tracking-tight text-amber-900 dark:text-amber-100">
              Word Hunt
            </h1>
            <div className="flex flex-col items-center gap-2">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-amber-400 border-t-transparent" />
              <p className="text-sm font-medium text-amber-700 dark:text-amber-300">
                Loading your results...
              </p>
            </div>
          </div>
        ) : (
          <>
        <div className="flex-shrink-0 px-6 pt-6 pb-2">
          <h1 className="text-2xl font-bold tracking-tight text-amber-900 dark:text-amber-100">
            Word Hunt
          </h1>
        </div>
        <div className="flex-shrink-0 px-6 mb-2">
          <div className="w-full max-w-xs mx-auto rounded-2xl bg-amber-200/40 dark:bg-amber-900/20 py-3 px-4">
            <p className="text-lg font-bold text-amber-900 dark:text-amber-100">
              Time&apos;s up!
            </p>
            <p className="text-3xl font-bold tabular-nums text-amber-700 dark:text-amber-300 mt-1">
              {yourScore ?? 0} pts
            </p>
            {isSubmitting && (
              <div className="mt-2 flex items-center justify-center gap-2">
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-amber-500 border-t-transparent" />
                <p className="text-sm font-medium text-amber-700 dark:text-amber-300">
                  Submitting...
                </p>
              </div>
            )}
          </div>
        </div>
        {yourFoundWords.length > 0 && (
          <div className="flex-shrink-0 px-6 w-full max-w-xs mx-auto">
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400 mb-2">
              Your words ({yourFoundWords.length})
            </p>
            <div className="rounded-2xl bg-white/90 dark:bg-zinc-800/90 p-3 shadow-lg border border-amber-200/50 dark:border-zinc-700/50 max-h-32 overflow-y-auto">
              <div className="space-y-1">
                {yourFoundWords.map(({ word, score }) => (
                  <div
                    key={word}
                    className="flex justify-between items-center text-sm"
                  >
                    <span className="font-medium text-amber-900 dark:text-amber-100">
                      {word}
                    </span>
                    <span className="text-amber-600 dark:text-amber-400 tabular-nums font-medium">
                      {score} pts
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
        <div className="flex-shrink-0 px-6">
          <div className="w-full max-w-xs mx-auto rounded-2xl bg-white/90 dark:bg-zinc-800/90 p-5 shadow-xl shadow-amber-900/5 dark:shadow-black/20 border border-amber-200/50 dark:border-zinc-700/50">
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400 mb-3">
              Final scores
            </p>
            <div className="flex justify-between items-center py-2 border-b border-amber-200/50 dark:border-zinc-600/50">
              <span className="text-amber-800 dark:text-amber-200">You</span>
              <span className="text-xl font-bold tabular-nums text-amber-700 dark:text-amber-300">
                {yourScore}
              </span>
            </div>
            <div className="flex justify-between items-center py-2">
              <span className="text-amber-800 dark:text-amber-200">Friend</span>
              <span className="text-xl font-bold tabular-nums text-amber-700 dark:text-amber-300">
                {friendScore ?? "—"}
              </span>
            </div>
            {resultText && (
              <p className="mt-3 pt-3 border-t border-amber-200/50 dark:border-zinc-600/50 text-base font-semibold text-amber-800 dark:text-amber-200">
                {resultText}
              </p>
            )}
          </div>
        </div>
        {role === "player1" && friendScore == null && (
          <div className="flex-shrink-0 w-full max-w-xs mx-auto px-6 py-2 space-y-2">
            <p className="text-sm text-amber-700 dark:text-amber-300">
              Share the link so your friend can play the same board.
            </p>
            <button
              type="button"
              onClick={handleShareInvite}
              className="w-full rounded-xl bg-amber-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-amber-500/25 hover:bg-amber-600 active:scale-[0.98] transition-all"
            >
              Share invite link
            </button>
          </div>
        )}
        {isCompleted && (
          <div className="flex-1 min-h-0 flex flex-col w-full max-w-xs mx-auto px-6 py-2 overflow-hidden max-h-[50vh]">
            <p className="flex-shrink-0 text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400 mb-2">
              {wordsLoading ? "Loading words..." : `All valid words (${allWords?.length ?? 0})`}
            </p>
            <div
              className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden rounded-2xl bg-white/90 dark:bg-zinc-800/90 shadow-xl shadow-amber-900/5 dark:shadow-black/20 border border-amber-200/50 dark:border-zinc-700/50 overscroll-contain"
              style={{ WebkitOverflowScrolling: "touch" }}
            >
              <div className="p-3 space-y-1.5">
                {wordsLoading && <p className="text-sm text-amber-600 dark:text-amber-400 py-4">Fetching words from the board...</p>}
                {!wordsLoading && allWords && allWords.length > 0 && allWords.map(({ word, score }) => (
                  <div
                    key={word}
                    className="flex justify-between items-center py-1 px-2 rounded-md hover:bg-amber-100/50 dark:hover:bg-zinc-700/50 text-sm"
                  >
                    <span className="font-medium text-amber-900 dark:text-amber-100">{word}</span>
                    <span className="text-amber-600 dark:text-amber-400 tabular-nums font-medium">
                      {score} pts
                    </span>
                  </div>
                ))}
                {!wordsLoading && allWords && allWords.length === 0 && (
                  <p className="text-sm text-amber-600 dark:text-amber-400 py-4">No words found.</p>
                )}
              </div>
            </div>
          </div>
        )}
        {!isCompleted && <div className="flex-1 min-h-4" />}
        <div className="flex-shrink-0 flex flex-col gap-2 w-full max-w-xs mx-auto px-6 py-4 bg-gradient-to-t from-amber-50/90 to-transparent dark:from-zinc-950/90">
          {isCompleted && (
            <button
              type="button"
              onClick={handleShareResult}
              className="w-full rounded-xl border-2 border-amber-400 px-4 py-3 text-sm font-semibold text-amber-800 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-zinc-800 transition"
            >
              Share result
            </button>
          )}
          <Link
            href="/"
            className="w-full rounded-xl bg-white/80 dark:bg-zinc-800/80 border border-amber-300 dark:border-zinc-600 px-4 py-3 text-sm font-semibold text-amber-800 dark:text-amber-200 hover:bg-amber-50 dark:hover:bg-zinc-700 transition text-center"
          >
            New game
          </Link>
          {info && (
            <p className="text-sm text-green-700 dark:text-green-400">{info}</p>
          )}
          {error && (
            <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
          )}
        </div>
          </>
        )}
      </main>
    );
  }

  return (
    <WordHuntBoard
      key={game.gameId}
      boardSeed={game.boardSeed}
      boardSize={game.boardSize}
      boardLetters={game.boardLetters}
      onGameEnd={submitScore}
      isSubmitting={isSubmitting}
      error={error}
    />
  );
}

type WordHuntBoardProps = {
  boardSeed: string;
  boardSize: number;
  boardLetters?: string[][];
  onGameEnd: (score: number, wordsFound: string[]) => Promise<void>;
  isSubmitting: boolean;
  error: string | null;
};

function WordHuntBoard({
  boardSeed,
  boardSize,
  boardLetters,
  onGameEnd,
  isSubmitting,
  error,
}: WordHuntBoardProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const lastAddedCellRef = useRef<[number, number] | null>(null);
  const board = useMemo(() => {
    if (boardLetters && boardLetters.length === boardSize && boardLetters[0]?.length === boardSize) {
      return boardLetters;
    }
    return generateBoard(boardSeed, boardSize);
  }, [boardSeed, boardSize, boardLetters]);
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION_MS / 1000);
  const [isRunning, setIsRunning] = useState(true);
  const [path, setPath] = useState<[number, number][]>([]);
  const [foundWords, setFoundWords] = useState<string[]>([]);
  const [totalScore, setTotalScore] = useState(0);
  const [validWordsSet, setValidWordsSet] = useState<Set<string>>(new Set());
  const [linePoints, setLinePoints] = useState<{ x: number; y: number }[]>([]);
  const hasAutoSubmittedRef = useRef(false);

  useEffect(() => {
    fetch("/api/words-list")
      .then((r) => r.json())
      .then((words: string[]) => setValidWordsSet(new Set(words)))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!isRunning || timeLeft <= 0) return;
    const t = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [isRunning, timeLeft]);

  useEffect(() => {
    if (timeLeft === 0 && !hasAutoSubmittedRef.current && !isSubmitting) {
      hasAutoSubmittedRef.current = true;
      onGameEnd(totalScore, foundWords);
    }
  }, [timeLeft, totalScore, foundWords, onGameEnd, isSubmitting]);

  const pathWord = useMemo(() => {
    return path.map(([r, c]) => board[r]?.[c] ?? "").join("");
  }, [path, board]);

  const isCurrentPathValidWord = path.length >= 3 && validWordsSet.has(pathWord);
  const isAlreadyFound = path.length >= 3 && foundWords.includes(pathWord);
  const lineColor =
    path.length < 2
      ? "transparent"
      : isAlreadyFound
        ? "#eab308"
        : isCurrentPathValidWord
          ? "#22c55e"
          : "#ef4444";

  useEffect(() => {
    if (path.length < 2 || !gridRef.current) {
      setLinePoints([]);
      return;
    }
    const grid = gridRef.current;
    const gridRect = grid.getBoundingClientRect();
    const points: { x: number; y: number }[] = [];
    for (const [r, c] of path) {
      const el = grid.querySelector(`[data-r="${r}"][data-c="${c}"]`) as HTMLElement | null;
      if (el) {
        const rect = el.getBoundingClientRect();
        points.push({
          x: rect.left - gridRect.left + rect.width / 2,
          y: rect.top - gridRect.top + rect.height / 2,
        });
      }
    }
    setLinePoints(points);
  }, [path]);

  const getCellFromPoint = useCallback(
    (clientX: number, clientY: number): [number, number] | null => {
      const grid = gridRef.current;
      if (!grid) return null;
      const rect = grid.getBoundingClientRect();
      const cellW = rect.width / boardSize;
      const cellH = rect.height / boardSize;
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      if (x < 0 || x >= rect.width || y < 0 || y >= rect.height) return null;
      const c = Math.floor(x / cellW);
      const r = Math.floor(y / cellH);
      const col = Math.min(Math.max(0, c), boardSize - 1);
      const row = Math.min(Math.max(0, r), boardSize - 1);

      const cellEl = grid.querySelector(
        `[data-r="${row}"][data-c="${col}"]`
      ) as HTMLElement | null;
      if (!cellEl) return [row, col];

      const cellRect = cellEl.getBoundingClientRect();
      const centerX = cellRect.left + cellRect.width / 2;
      const centerY = cellRect.top + cellRect.height / 2;
      const radius = Math.min(cellRect.width, cellRect.height) / 2;
      const dist = Math.hypot(clientX - centerX, clientY - centerY);
      if (dist <= radius) return [row, col];

      return null;
    },
    [boardSize]
  );

  const isAdjacent = useCallback(
    (a: [number, number], b: [number, number]) => {
      const [ar, ac] = a;
      const [br, bc] = b;
      return Math.abs(ar - br) <= 1 && Math.abs(ac - bc) <= 1;
    },
    []
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (!isRunning || timeLeft <= 0) return;
      const cell = getCellFromPoint(e.clientX, e.clientY);
      if (cell && gridRef.current) {
        gridRef.current.setPointerCapture(e.pointerId);
        lastAddedCellRef.current = cell;
        setPath([cell]);
      }
    },
    [isRunning, timeLeft, getCellFromPoint]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (path.length === 0) return;
      const cell = getCellFromPoint(e.clientX, e.clientY);
      if (!cell) return;
      const lastAdded = lastAddedCellRef.current;
      if (lastAdded && lastAdded[0] === cell[0] && lastAdded[1] === cell[1]) {
        return;
      }
      const inPath = path.some(([r, c]) => r === cell[0] && c === cell[1]);
      if (inPath) {
        const idx = path.findIndex(([r, c]) => r === cell[0] && c === cell[1]);
        if (idx === path.length - 1 && path.length > 1) {
          lastAddedCellRef.current = path[path.length - 2];
          setPath((prev) => prev.slice(0, -1));
        }
        return;
      }
      const last = path[path.length - 1];
      if (last && isAdjacent(last, cell)) {
        lastAddedCellRef.current = cell;
        setPath((prev) => [...prev, cell]);
      }
    },
    [path, getCellFromPoint, isAdjacent]
  );

  const handlePointerUp = useCallback(
    async (e: React.PointerEvent) => {
      gridRef.current?.releasePointerCapture(e.pointerId);
      if (path.length < 3) {
        setPath([]);
        return;
      }
      const w = path.map(([r, c]) => board[r]?.[c] ?? "").join("");
      if (foundWords.includes(w)) {
        setPath([]);
        return;
      }
      const res = await fetch("/api/validate-word", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ word: w, board }),
      });
      const data = (await res.json()) as { valid?: boolean; error?: string };
      if (data.valid) {
        const pts = scoreWord(w);
        setFoundWords((prev) => [...prev, w].sort());
        setTotalScore((prev) => prev + pts);
      }
      setPath([]);
    },
    [path, board, foundWords]
  );

  const handlePointerCancel = useCallback(() => {
    setPath([]);
  }, []);

  return (
    <main className="flex min-h-screen max-w-md flex-col items-center px-4 py-6 pb-12 bg-gradient-to-br from-amber-50 via-orange-50 to-amber-100 dark:from-zinc-950 dark:via-zinc-900 dark:to-zinc-950">
      <Link
        href="/"
        className="self-start text-sm font-medium text-amber-700/80 dark:text-amber-300/80 hover:text-amber-800 dark:hover:text-amber-200 transition-colors mb-2"
      >
        ← Home
      </Link>
      <div className="flex w-full max-w-xs items-center justify-between mb-4">
        <span className="text-2xl font-bold tabular-nums text-amber-800 dark:text-amber-200">
          {totalScore}
        </span>
        <div className="flex items-center gap-2">
          <span
            className={`text-2xl font-mono font-bold tabular-nums ${
              timeLeft <= 10 ? "text-red-600 animate-pulse" : "text-amber-700 dark:text-amber-300"
            }`}
          >
            {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, "0")}
          </span>
          {isRunning && timeLeft > 0 && (
            <button
              type="button"
              onClick={() => {
                setIsRunning(false);
                setTimeLeft(0);
              }}
              className="rounded-lg border-2 border-amber-400 px-3 py-1.5 text-sm font-semibold text-amber-800 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-zinc-800 transition"
            >
              I&apos;m done
            </button>
          )}
        </div>
      </div>

      <div className="relative mb-4 rounded-[1.75rem] bg-sky-700/90 p-3 shadow-lg" style={{ width: "min(90vw, 320px)" }}>
        <div
          ref={gridRef}
          className="grid gap-2 select-none touch-none p-2"
          style={{
            gridTemplateColumns: `repeat(${boardSize}, minmax(0, 1fr))`,
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
        >
          {board.map((row, r) =>
            row.map((letter, c) => {
              const isAlt = (r + c) % 2 === 1;
              const isInPath = path.some(([pr, pc]) => pr === r && pc === c);
              return (
                <div
                  key={`${r}-${c}`}
                  data-r={r}
                  data-c={c}
                  className={`
                    aspect-square rounded-2xl bg-white text-xl font-bold uppercase
                    flex items-center justify-center p-1.5 shadow-md
                    ${isInPath ? "bg-amber-300 dark:bg-amber-500 text-amber-950" : ""}
                    ${!isInPath && !isRunning ? "opacity-70" : ""}
                  `}
                >
                  {letter}
                </div>
              );
            })
          )}
        </div>
        {linePoints.length >= 2 && (
          <svg
            className="absolute inset-0 pointer-events-none w-full h-full"
            style={{ left: 0, top: 0 }}
          >
            <polyline
              fill="none"
              stroke={lineColor}
              strokeWidth={6}
              strokeLinecap="round"
              strokeLinejoin="round"
              points={linePoints.map((p) => `${p.x},${p.y}`).join(" ")}
            />
          </svg>
        )}
      </div>

      <div className="w-full max-w-xs mb-4">
        <div className="rounded-xl bg-white/90 dark:bg-zinc-800/90 px-4 py-3 shadow-md">
          <p className="text-xs text-amber-700/80 dark:text-amber-300/80 mb-1">
            Drag to spell · release to submit
          </p>
          <p className="font-mono text-lg text-amber-900 dark:text-amber-100 min-h-[1.5rem]">
            {pathWord || "—"}
          </p>
        </div>
      </div>

      <div className="w-full max-w-xs flex-1 min-h-[80px]">
        <p className="text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400 mb-2">
          Found ({foundWords.length})
        </p>
        <div className="flex flex-col gap-2 max-h-24 overflow-y-auto rounded-lg bg-white/80 dark:bg-zinc-800/80 p-2">
          {foundWords.map((w) => {
            const pts = scoreWord(w);
            const bgClass =
              pts >= 500
                ? "bg-emerald-500/40"
                : pts >= 300
                ? "bg-emerald-400/30"
                : pts >= 200
                ? "bg-emerald-300/30"
                : pts >= 100
                ? "bg-zinc-200/70"
                : "bg-zinc-100/70";
            return (
              <div
                key={w}
                className={`flex justify-between items-center rounded-lg px-3 py-1.5 text-sm font-medium text-amber-900 dark:text-amber-100 shadow-sm ${bgClass}`}
              >
                <span>{w}</span>
                <span className="ml-4 text-amber-800 dark:text-amber-200 text-xs font-semibold tabular-nums">
                  {pts} pts
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {error && (
        <p className="mt-4 text-sm text-red-600 dark:text-red-400">{error}</p>
      )}
    </main>
  );
}
