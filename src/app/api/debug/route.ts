import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function GET() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  const envOk = Boolean(url && key);

  if (!envOk) {
    return NextResponse.json({
      env: "missing",
      message: "NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY not set in .env.local",
    });
  }

  try {
    const supabase = createClient(url!, key!);

    // Test SELECT first (read access)
    const { error: selectError } = await supabase
      .from("games")
      .select("id")
      .limit(1);

    if (selectError) {
      return NextResponse.json({
        env: "ok",
        select: "failed",
        errorCode: selectError.code,
        errorMessage: selectError.message,
        errorDetails: selectError.details,
      });
    }

    // Test INSERT (write access)
    const { data, error: insertError } = await supabase
      .from("games")
      .insert({
        board_seed: "debug-test-" + Date.now(),
        board_size: 4,
        status: "waiting_for_opponent",
      })
      .select("id")
      .single();

    if (insertError) {
      return NextResponse.json({
        env: "ok",
        select: "ok",
        insert: "failed",
        errorCode: insertError.code,
        errorMessage: insertError.message,
        errorDetails: insertError.details,
      });
    }

    return NextResponse.json({
      env: "ok",
      select: "ok",
      insert: "ok",
      gameId: data?.id,
    });
  } catch (err) {
    return NextResponse.json({
      env: "ok",
      insert: "exception",
      error: err instanceof Error ? err.message : String(err),
    });
  }
}
