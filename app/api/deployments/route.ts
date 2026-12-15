import { NextRequest, NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { getUserFromRequest } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const isAdmin = user.role === "admin";
    const whereClause = isAdmin ? "" : "WHERE e.user_id = $1";
    const params = isAdmin ? [] : [user.id];

    const deployments = await query(`
      SELECT 
        d.*,
        e.name as experiment_name,
        e.firmware_original_name,
        COUNT(dns.id)::int as total_nodes,
        COUNT(CASE WHEN dns.status = 'SUCCESS' THEN 1 END)::int as completed_nodes,
        COUNT(CASE WHEN dns.status = 'FAILED' THEN 1 END)::int as failed_nodes
      FROM deployments d
      JOIN experiments e ON d.experiment_id = e.id
      LEFT JOIN deployment_node_statuses dns ON dns.deployment_id = d.id
      ${whereClause}
      GROUP BY d.id, e.name, e.firmware_original_name
      ORDER BY d.started_at DESC
    `, params);

    return NextResponse.json({ deployments });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const { experimentId } = await req.json();

    if (!experimentId) {
      return NextResponse.json({ error: "experimentId is required" }, { status: 400 });
    }

    const exp = await queryOne<{ id: number; name: string; user_id: number | null }>(
      "SELECT id, name, user_id FROM experiments WHERE id = $1",
      [experimentId]
    );

    if (!exp) {
      return NextResponse.json({ error: "Experiment not found" }, { status: 404 });
    }

    if (user.role !== "admin" && exp.user_id !== user.id) {
      return NextResponse.json({ error: "Forbidden: You do not own this experiment" }, { status: 403 });
    }

    // Get nodes assigned to experiment
    const nodes = await query<{ node_id: string }>(
      "SELECT node_id FROM experiment_nodes WHERE experiment_id = $1",
      [experimentId]
    );

    if (nodes.length === 0) {
      return NextResponse.json({ error: "No nodes assigned to this experiment" }, { status: 400 });
    }

    // Create deployment record
    const dep = await queryOne<{ id: number }>(
      `INSERT INTO deployments (experiment_id, status, started_at)
       VALUES ($1, 'IN_PROGRESS', NOW())
       RETURNING id`,
      [experimentId]
    );

    if (!dep) {
      return NextResponse.json({ error: "Failed to initialize deployment" }, { status: 500 });
    }

    // Create node deployment status for each node
    for (const n of nodes) {
      await query(
        `INSERT INTO deployment_node_statuses (deployment_id, node_id, progress, status, updated_at)
         VALUES ($1, $2, 0, 'INITIALIZING', NOW())`,
        [dep.id, n.node_id]
      );
    }

    await query(
      `INSERT INTO system_logs (user_id, action, details) VALUES ($1, 'START_DEPLOYMENT', $2)`,
      [user?.id || null, `Triggered OTA deployment #${dep.id} for experiment "${exp.name}" on ${nodes.length} nodes`]
    );

    return NextResponse.json({ success: true, deploymentId: dep.id, nodeCount: nodes.length }, { status: 201 });
  } catch (err: any) {
    console.error("POST /api/deployments error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
