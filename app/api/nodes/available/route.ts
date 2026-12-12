import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { runExperimentScheduler } from "@/lib/scheduler";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await runExperimentScheduler();

    const nodes = await query(
      `SELECT * FROM nodes 
       WHERE current_experiment_id IS NULL 
       ORDER BY node_id ASC`
    );

    return NextResponse.json({ nodes });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
