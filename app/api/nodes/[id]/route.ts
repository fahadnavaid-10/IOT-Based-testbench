import { NextRequest, NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { getUserFromRequest } from "@/lib/auth";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const id = params.id;
    const node = await queryOne(
      `SELECT n.*, e.name as current_experiment_name 
       FROM nodes n 
       LEFT JOIN experiments e ON n.current_experiment_id = e.id 
       WHERE n.node_id = $1 OR n.id::text = $1`,
      [id]
    );

    if (!node) {
      return NextResponse.json({ error: "Node not found" }, { status: 404 });
    }

    const recentTelemetry = await query(
      `SELECT * FROM sensor_data WHERE node_id = $1 ORDER BY timestamp DESC LIMIT 50`,
      [node.node_id]
    );

    return NextResponse.json({ node, recentTelemetry });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = getUserFromRequest(req);
    if (!user || user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden: Admin access required to update nodes" }, { status: 403 });
    }
    const id = params.id;
    const body = await req.json();
    const { status, ipAddress, macAddress, firmwareVersion, batteryLevel } = body;

    const updated = await queryOne(
      `UPDATE nodes
       SET status = COALESCE($1, status),
           ip_address = COALESCE($2, ip_address),
           mac_address = COALESCE($3, mac_address),
           firmware_version = COALESCE($4, firmware_version),
           battery_level = COALESCE($5, battery_level),
           updated_at = NOW()
       WHERE node_id = $6 OR id::text = $6
       RETURNING *`,
      [status, ipAddress, macAddress, firmwareVersion, batteryLevel, id]
    );

    if (!updated) {
      return NextResponse.json({ error: "Node not found" }, { status: 404 });
    }

    return NextResponse.json({ node: updated });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const user = getUserFromRequest(req);
    if (!user || user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden: Admin access required to remove nodes" }, { status: 403 });
    }
    const id = params.id;
    const deleted = await queryOne(
      `DELETE FROM nodes WHERE node_id = $1 OR id::text = $1 RETURNING node_id`,
      [id]
    );

    if (!deleted) {
      return NextResponse.json({ error: "Node not found" }, { status: 404 });
    }

    return NextResponse.json({ message: `Node ${deleted.node_id} removed` });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
