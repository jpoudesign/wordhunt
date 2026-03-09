"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { generateBoard, scoreWord } from "@/lib/board";

type Role = "player1" | "player2";

type GameSummary = {
  gameId: string;
  boardSeed: string;
  boardSize: number;
  status: string;
  player1Score: number | null;
  player2Score: number | null;
  winner: Role | "tie" | null;
};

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

  const yourScore =
    role === "player1" ? game.player1Score : game.player2Score;
  const friendScore =
    role === "player1" ? game.player2Score : game.player1Score;
  const hasPlayed = yourScore != null;
  const isCompleted = game.status === "completed";

  const inviteUrl = useMemo(() => {
    if (typeof window === "undefined") return "";
    const url = new URL(window.location.href);
    url.searchParams.set("p", "p2");
    return url.toString();
  }, []);

  const resultText = useMemo(() => {
    if (!isCompleted || game.winner == null) return null;
    if (game.winner === "tie") return "It's a tie!";
    const youWon = game.winner === role;
    return youWon ? "You win!" : "You lose!";
  }, [game.winner, isCompleted, role]);

  useEffect(() => {
    setGame(initialGame);
  }, [initialGame]);

  async function submitScore(score: number, wordsFound: string[]) {
    try {
      setIsSubmitting(true);
      setError(null);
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
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Word Hunt",
          text: message,
          url: inviteUrl,
        });
      } catch {
        /* cancelled */
      }
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(message);
      setInfo("Link copied! Paste it to your friend.");
    }
  }

  async function handleShareResult() {
    const you = yourScore ?? 0;
    const them = friendScore ?? 0;
    const result =
      you > them ? "I won" : you < them ? "I lost" : "We tied";
    const text = `Word Hunt: ${you} vs ${them} – ${result}! ${inviteUrl}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Word Hunt result",
          text,
          url: inviteUrl,
        });
      } catch {
        /* cancelled */
      }
    } else if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      setInfo("Result copied! Paste to share.");
    }
  }

  if (hasPlayed) {
    return (
      <main className="relative flex min-h-screen w-full max-w-md flex-col items-center justify-center gap-6 px-6 py-12 bg-gradient-to-b from-amber-50 to-orange-50 dark:from-zinc-900 dark:to-zinc-950 text-center">
        <Link
          href="/"
          className="absolute top-4 left-4 text-sm text-amber-700/70 dark:text-amber-300/70 hover:underline"
        >
          ← New game
        </Link>
        <h1 className="text-3xl font-bold tracking-tight text-amber-900 dark:text-amber-100">
          Word Hunt
        </h1>
        <div className="w-full max-w-xs rounded-2xl bg-white/80 dark:bg-zinc-800/80 p-6 shadow-lg">
          <p className="text-sm text-amber-800/80 dark:text-amber-200/80 mb-4">
            Final scores
          </p>
          <div className="flex justify-between text-lg">
            <span>You</span>
            <span className="font-bold text-amber-700 dark:text-amber-300">
              {yourScore}
            </span>
          </div>
          <div className="flex justify-between text-lg mt-2">
            <span>Friend</span>
            <span className="font-bold text-amber-700 dark:text-amber-300">
              {friendScore ?? "—"}
            </span>
          </div>
          {resultText && (
            <p className="mt-4 text-xl font-semibold text-amber-800 dark:text-amber-200">
              {resultText}
            </p>
          )}
        </div>
        <div className="flex flex-col gap-3 w-full max-w-xs">
          {role === "player1" && friendScore == null && (
            <button
              type="button"
              onClick={handleShareInvite}
              className="w-full rounded-xl bg-amber-500 px-4 py-3 text-sm font-medium text-white shadow-md hover:bg-amber-600 transition"
            >
              Share invite link
            </button>
          )}
          {isCompleted && (
            <button
              type="button"
              onClick={handleShareResult}
              className="w-full rounded-xl border-2 border-amber-400 px-4 py-3 text-sm font-medium text-amber-800 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-zinc-800 transition"
            >
              Share result
            </button>
          )}
          <Link
            href="/"
            className="w-full rounded-xl border border-amber-300 px-4 py-3 text-sm font-medium text-amber-800 dark:text-amber-200 hover:bg-amber-50 dark:hover:bg-zinc-800 transition text-center"
          >
            New game
          </Link>
        </div>
        {info && (
          <p className="text-sm text-green-700 dark:text-green-400">{info}</p>
        )}
        {error && (
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
        )}
      </main>
    );
  }

  return (
    <WordHuntBoard
      boardSeed={game.boardSeed}
      boardSize={game.boardSize}
      onGameEnd={submitScore}
      isSubmitting={isSubmitting}
      error={error}
    />
  );
}

type WordHuntBoardProps = {
  boardSeed: string;
  boardSize: number;
  onGameEnd: (score: number, wordsFound: string[]) => Promise<void>;
  isSubmitting: boolean;
  error: string | null;
};

function WordHuntBoard({
  boardSeed,
  boardSize,
  onGameEnd,
  isSubmitting,
  error,
}: WordHuntBoardProps) {
  const board = useMemo(
    () => generateBoard(boardSeed, boardSize),
    [boardSeed, boardSize]
  );
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION_MS / 1000);
  const [isRunning, setIsRunning] = useState(true);
  const [selected, setSelected] = useState<[number, number][]>([]);
  const [currentWord, setCurrentWord] = useState("");
  const [foundWords, setFoundWords] = useState<string[]>([]);
  const [totalScore, setTotalScore] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);

  const selectedSet = useMemo(
    () => new Set(selected.map(([r, c]) => `${r},${c}`)),
    [selected]
  );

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

  const submitWord = useCallback(async () => {
    const w = currentWord.trim().toUpperCase();
    if (w.length < 3) {
      setFeedback("Min 3 letters");
      return;
    }
    if (foundWords.includes(w)) {
      setFeedback("Already found");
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
      setCurrentWord("");
      setSelected([]);
      setFeedback(null);
    } else {
      setFeedback(data.error ?? "Invalid");
    }
  }, [currentWord, board, foundWords]);

  const handleCellClick = useCallback(
    (r: number, c: number) => {
      if (!isRunning || timeLeft <= 0) return;
      const key = `${r},${c}`;
      if (selectedSet.has(key)) {
        const idx = selected.findIndex(([a, b]) => a === r && b === c);
        if (idx === selected.length - 1) {
          setSelected((prev) => prev.slice(0, -1));
          setCurrentWord((prev) => prev.slice(0, -1));
        }
        return;
      }
      const last = selected[selected.length - 1];
      if (last) {
        const [lr, lc] = last;
        const dr = Math.abs(r - lr);
        const dc = Math.abs(c - lc);
        if (dr > 1 || dc > 1) return;
      }
      setSelected((prev) => [...prev, [r, c]]);
      setCurrentWord((prev) => prev + board[r][c]);
      setFeedback(null);
    },
    [isRunning, timeLeft, selected, selectedSet, board]
  );

  const handleSubmitScore = useCallback(() => {
    if (isSubmitting) return;
    onGameEnd(totalScore, foundWords);
  }, [isSubmitting, totalScore, foundWords, onGameEnd]);

  return (
    <main className="flex min-h-screen w-full max-w-md flex-col items-center px-4 py-6 pb-12 bg-gradient-to-b from-amber-50 to-orange-50 dark:from-zinc-900 dark:to-zinc-950">
      <Link
        href="/"
        className="self-start text-sm text-amber-700/70 dark:text-amber-300/70 hover:underline mb-2"
      >
        ← Back
      </Link>
      <div className="flex w-full max-w-sm items-center justify-between mb-4">
        <span className="text-2xl font-bold text-amber-800 dark:text-amber-200">
          {totalScore}
        </span>
        <span
          className={`text-2xl font-mono font-bold ${
            timeLeft <= 10 ? "text-red-600 animate-pulse" : "text-amber-700 dark:text-amber-300"
          }`}
        >
          {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, "0")}
        </span>
      </div>

      <div
        className="grid gap-2 mb-4"
        style={{
          gridTemplateColumns: `repeat(${boardSize}, minmax(0, 1fr))`,
          width: "min(90vw, 320px)",
        }}
      >
        {board.map((row, r) =>
          row.map((letter, c) => {
            const isSel = selectedSet.has(`${r},${c}`);
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                onClick={() => handleCellClick(r, c)}
                disabled={!isRunning || timeLeft <= 0}
                className={`
                  aspect-square rounded-xl text-xl font-bold uppercase
                  flex items-center justify-center
                  transition-all duration-150 touch-manipulation
                  ${isSel
                    ? "bg-amber-400 text-amber-950 shadow-inner"
                    : "bg-white/90 dark:bg-zinc-800 text-amber-900 dark:text-amber-100 shadow-md hover:bg-amber-100 dark:hover:bg-zinc-700"
                  }
                  ${!isRunning || timeLeft <= 0 ? "opacity-60 cursor-not-allowed" : "active:scale-95"}
                `}
              >
                {letter}
              </button>
            );
          })
        )}
      </div>

      <div className="w-full max-w-sm mb-4">
        <div className="flex items-center gap-2 rounded-xl bg-white/80 dark:bg-zinc-800/80 px-4 py-3 shadow">
          <span className="flex-1 font-mono text-lg text-amber-900 dark:text-amber-100 min-h-[1.5rem]">
            {currentWord || "Tap letters"}
          </span>
          <button
            type="button"
            onClick={submitWord}
            disabled={currentWord.length < 3 || !isRunning || timeLeft <= 0}
            className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-medium text-white disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Add
          </button>
        </div>
        {feedback && (
          <p className="mt-1 text-sm text-red-600 dark:text-red-400">{feedback}</p>
        )}
      </div>

      <div className="w-full max-w-sm flex-1 min-h-[80px]">
        <p className="text-xs text-amber-700/80 dark:text-amber-300/80 mb-1">
          Found ({foundWords.length})
        </p>
        <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
          {foundWords.map((w) => (
            <span
              key={w}
              className="rounded-md bg-amber-200/60 dark:bg-zinc-700 px-2 py-0.5 text-sm font-medium text-amber-900 dark:text-amber-100"
            >
              {w}
            </span>
          ))}
        </div>
      </div>

      {timeLeft === 0 && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-zinc-800 rounded-2xl p-6 max-w-xs w-full text-center shadow-xl">
            <p className="text-xl font-bold text-amber-900 dark:text-amber-100 mb-2">
              Time&apos;s up!
            </p>
            <p className="text-3xl font-bold text-amber-600 dark:text-amber-400 mb-4">
              {totalScore} pts
            </p>
            <button
              onClick={handleSubmitScore}
              disabled={isSubmitting}
              className="w-full rounded-xl bg-amber-500 py-3 font-medium text-white disabled:opacity-60"
            >
              {isSubmitting ? "Submitting..." : "Submit score"}
            </button>
          </div>
        </div>
      )}

      {error && (
        <p className="mt-4 text-sm text-red-600 dark:text-red-400">{error}</p>
      )}
    </main>
  );
}
