import { NextResponse } from "next/server";
import { runExperimentScheduler } from "@/lib/scheduler";

export const dynamic = "force-dynamic";

export async function GET() {
  const result = await runExperimentScheduler(true);
  return NextResponse.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    result,
  });
}
