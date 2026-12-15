import { NextRequest, NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { getUserFromRequest } from "@/lib/auth";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const id = params.id;

    const deployment = await queryOne(`
      SELECT 
        d.*,
        e.name as experiment_name,
        e.firmware_original_name,
        e.user_id as owner_id
      FROM deployments d
      JOIN experiments e ON d.experiment_id = e.id
      WHERE d.id = $1
    `, [id]);

    if (!deployment) {
      return NextResponse.json({ error: "Deployment not found" }, { status: 404 });
    }

    if (user.role !== "admin" && deployment.owner_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const nodeStatuses = await query(
      `SELECT * FROM deployment_node_statuses WHERE deployment_id = $1 ORDER BY node_id ASC`,
      [id]
    );

    return NextResponse.json({ deployment, nodeStatuses });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const id = params.id;
    const deployment = await queryOne<{ owner_id: number | null }>(
      `SELECT e.user_id as owner_id FROM deployments d JOIN experiments e ON d.experiment_id = e.id WHERE d.id = $1`,
      [id]
    );
    if (!deployment) {
      return NextResponse.json({ error: "Deployment not found" }, { status: 404 });
    }
    if (user.role !== "admin" && deployment.owner_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const { nodeId, progress, status, errorMessage } = body;

    if (!nodeId) {
      return NextResponse.json({ error: "nodeId is required" }, { status: 400 });
    }

    const updated = await queryOne(
      `UPDATE deployment_node_statuses
       SET progress = COALESCE($1, progress),
           status = COALESCE($2, status),
           error_message = $3,
           updated_at = NOW()
       WHERE deployment_id = $4 AND node_id = $5
       RETURNING *`,
      [progress, status, errorMessage || null, id, nodeId]
    );

    // If all nodes finished, complete deployment
    const pendingCount = await queryOne<{ count: string }>(
      `SELECT COUNT(*)::text as count FROM deployment_node_statuses 
       WHERE deployment_id = $1 AND status NOT IN ('SUCCESS', 'FAILED')`,
      [id]
    );

    if (pendingCount && parseInt(pendingCount.count) === 0) {
      const failedCount = await queryOne<{ count: string }>(
        `SELECT COUNT(*)::text as count FROM deployment_node_statuses WHERE deployment_id = $1 AND status = 'FAILED'`,
        [id]
      );
      const isFailed = failedCount && parseInt(failedCount.count) > 0;
      await query(
        `UPDATE deployments SET status = $1, completed_at = NOW() WHERE id = $2`,
        [isFailed ? "FAILED" : "SUCCESS", id]
      );
    }

    return NextResponse.json({ success: true, updated });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
