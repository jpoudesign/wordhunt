"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function Home() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleStartGame() {
    try {
      setIsLoading(true);
      setError(null);

      const res = await fetch("/api/games", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ boardSize: 4 }),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const details = (json as { details?: string })?.details;
        const code = (json as { code?: string })?.code;
        const msg =
          details ??
          (json as { error?: string })?.error ??
          "Failed to create game";
        throw new Error(code ? `[${code}] ${msg}` : msg);
      }

      const data = json as {
        gameId: string;
      };

      router.push(`/g/${data.gameId}?p=p1`);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Something went wrong starting game"
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-amber-50 to-orange-50 font-sans dark:from-zinc-950 dark:to-zinc-900">
      <main className="flex min-h-screen w-full max-w-md flex-col items-center justify-center gap-8 px-6 py-16 text-center">
        <div>
          <h1 className="text-4xl font-bold tracking-tight text-amber-900 dark:text-amber-100">
            Word Hunt
          </h1>
          <p className="mt-2 text-base text-amber-700/80 dark:text-amber-300/80">
            1-minute word hunt. Share the link with a friend to compete.
          </p>
        </div>
        <button
          onClick={handleStartGame}
          disabled={isLoading}
          className="w-full max-w-xs rounded-2xl bg-amber-500 px-8 py-4 text-lg font-semibold text-white shadow-lg transition hover:bg-amber-600 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isLoading ? "Starting..." : "Start game"}
        </button>
        {error && (
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
        )}
      </main>
    </div>
  );
}
