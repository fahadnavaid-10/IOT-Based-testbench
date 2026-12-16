import { NextRequest, NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      nodeId,
      batteryLevel,
      battery,
      temperature,
      humidity,
      light,
      ipAddress,
      ip,
      firmwareVersion,
    } = body;

    if (!nodeId) {
      return NextResponse.json({ error: "nodeId is required" }, { status: 400 });
    }

    const cleanId = String(nodeId).trim();
    const batt = batteryLevel !== undefined ? batteryLevel : battery;
    const clientIp = ipAddress || ip || req.headers.get("x-forwarded-for")?.split(",")[0] || null;

    // Check if node exists
    let node = await queryOne("SELECT * FROM nodes WHERE node_id = $1", [cleanId]);

    if (!node) {
      // Auto-register node if it discovers testbed
      node = await queryOne(
        `INSERT INTO nodes (node_id, status, ip_address, battery_level, firmware_version, last_heartbeat, last_active)
         VALUES ($1, 'IDLE', $2, $3, $4, NOW(), NOW())
         RETURNING *`,
        [cleanId, clientIp, batt || 100, firmwareVersion || "1.0.0"]
      );
    } else {
      // Update existing node
      const newStatus = node.current_experiment_id ? "BUSY" : "IDLE";
      node = await queryOne(
        `UPDATE nodes 
         SET status = $1,
             last_heartbeat = NOW(),
             last_active = NOW(),
             battery_level = COALESCE($2, battery_level),
             temperature = COALESCE($3, temperature),
             humidity = COALESCE($4, humidity),
             light = COALESCE($5, light),
             ip_address = COALESCE($6, ip_address),
             firmware_version = COALESCE($7, firmware_version),
             updated_at = NOW()
         WHERE node_id = $8
         RETURNING *`,
        [newStatus, batt, temperature, humidity, light, clientIp, firmwareVersion, cleanId]
      );
    }

    // If telemetry values were attached with heartbeat, record into sensor_data
    if (temperature !== undefined || humidity !== undefined || light !== undefined) {
      await query(
        `INSERT INTO sensor_data (node_id, temperature, humidity, light, battery, timestamp)
         VALUES ($1, $2, $3, $4, $5, NOW())`,
        [cleanId, temperature || null, humidity || null, light || null, batt || null]
      );
    }

    // Complete any IN_PROGRESS OTA deployment for this node once it checks in after flashing
    const activeDns = await query<{ deployment_id: number }>(
      `UPDATE deployment_node_statuses dns
       SET progress = 100, status = 'SUCCESS', updated_at = NOW()
       FROM deployments d
       WHERE dns.deployment_id = d.id
         AND d.status = 'IN_PROGRESS'
         AND dns.node_id = $1
         AND dns.status IN ('DOWNLOADING', 'FLASHING')
       RETURNING dns.deployment_id`,
      [cleanId]
    );

    for (const row of activeDns) {
      const pending = await queryOne<{ count: string }>(
        `SELECT COUNT(*)::text as count FROM deployment_node_statuses
         WHERE deployment_id = $1 AND status NOT IN ('SUCCESS', 'FAILED')`,
        [row.deployment_id]
      );
      if (pending && parseInt(pending.count) === 0) {
        await query(
          `UPDATE deployments SET status = 'SUCCESS', completed_at = NOW() WHERE id = $1`,
          [row.deployment_id]
        );
      }
    }

    return NextResponse.json({
      success: true,
      nodeId: cleanId,
      status: node.status,
      currentExperimentId: node.current_experiment_id,
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error("Heartbeat error:", err);
    return NextResponse.json({ error: err.message || "Failed to process heartbeat" }, { status: 500 });
  }
}
