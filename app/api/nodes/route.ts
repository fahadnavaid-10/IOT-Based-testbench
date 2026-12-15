import { NextRequest, NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { runExperimentScheduler } from "@/lib/scheduler";
import { getUserFromRequest } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    // Keep nodes and experiments synced with real-time timestamps
    await runExperimentScheduler();

    const nodes = await query(`
      SELECT 
        n.*,
        e.name as current_experiment_name
      FROM nodes n
      LEFT JOIN experiments e ON n.current_experiment_id = e.id
      ORDER BY n.node_id ASC
    `);

    return NextResponse.json({ nodes });
  } catch (err: any) {
    console.error("GET /api/nodes error:", err);
    return NextResponse.json({ error: "Failed to fetch nodes" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = getUserFromRequest(req);
    if (!user || user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden: Admin access required to register nodes" }, { status: 403 });
    }
    const body = await req.json();
    const { nodeId, ipAddress, macAddress, firmwareVersion } = body;

    if (!nodeId) {
      return NextResponse.json({ error: "Node ID is required" }, { status: 400 });
    }

    const cleanNodeId = nodeId.trim().toUpperCase();

    const existing = await queryOne("SELECT id FROM nodes WHERE node_id = $1", [cleanNodeId]);
    if (existing) {
      return NextResponse.json({ error: `Node ${cleanNodeId} already exists` }, { status: 409 });
    }

    const newNode = await queryOne(
      `INSERT INTO nodes (node_id, status, ip_address, mac_address, firmware_version, battery_level)
       VALUES ($1, 'OFFLINE', $2, $3, $4, 100)
       RETURNING *`,
      [cleanNodeId, ipAddress || null, macAddress || null, firmwareVersion || "1.0.0"]
    );

    await query(
      `INSERT INTO system_logs (user_id, action, details) VALUES ($1, 'ADD_NODE', $2)`,
      [user?.id || null, `Registered node ${cleanNodeId}`]
    );

    return NextResponse.json({ node: newNode }, { status: 201 });
  } catch (err: any) {
    console.error("POST /api/nodes error:", err);
    return NextResponse.json({ error: err.message || "Failed to add node" }, { status: 500 });
  }
}
