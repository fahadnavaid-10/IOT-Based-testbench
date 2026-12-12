import { NextRequest, NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { nodeId, deviceId, temperature, humidity, light, battery } = body;

    const rawId = nodeId || deviceId;
    if (!rawId) {
      return NextResponse.json({ error: "nodeId or deviceId is required" }, { status: 400 });
    }

    const cleanNodeId = String(rawId).trim();
    const temp = temperature !== undefined ? parseFloat(temperature) : null;
    const hum = humidity !== undefined ? parseFloat(humidity) : null;
    const lgt = light !== undefined ? parseFloat(light) : null;
    const batt = battery !== undefined ? parseInt(battery) : null;

    // Insert telemetry into sensor_data
    const reading = await queryOne(
      `INSERT INTO sensor_data (node_id, temperature, humidity, light, battery, timestamp)
       VALUES ($1, $2, $3, $4, $5, NOW())
       RETURNING *`,
      [cleanNodeId, temp, hum, lgt, batt]
    );

    // Update node's latest status & sensor values
    await query(
      `UPDATE nodes 
       SET temperature = COALESCE($1, temperature),
           humidity = COALESCE($2, humidity),
           light = COALESCE($3, light),
           battery_level = COALESCE($4, battery_level),
           last_heartbeat = NOW(),
           last_active = NOW(),
           status = CASE WHEN current_experiment_id IS NOT NULL THEN 'BUSY' ELSE 'IDLE' END,
           updated_at = NOW()
       WHERE node_id = $5`,
      [temp, hum, lgt, batt, cleanNodeId]
    );

    return NextResponse.json({ success: true, reading }, { status: 201 });
  } catch (err: any) {
    console.error("Sensor data error:", err);
    return NextResponse.json({ error: err.message || "Failed to record sensor data" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const nodeId = searchParams.get("nodeId");
    const limit = parseInt(searchParams.get("limit") || "100");

    let sql = `SELECT * FROM sensor_data`;
    const params: any[] = [];

    if (nodeId && nodeId !== "ALL") {
      sql += ` WHERE node_id = $1`;
      params.push(nodeId);
    }

    sql += ` ORDER BY timestamp DESC LIMIT $${params.length + 1}`;
    params.push(Math.min(limit, 500));

    const readings = await query(sql, params);

    // Also calculate summary statistics
    const stats = await queryOne(`
      SELECT 
        COUNT(*)::int as total_readings,
        ROUND(AVG(temperature)::numeric, 1) as avg_temp,
        ROUND(AVG(humidity)::numeric, 1) as avg_humidity,
        ROUND(AVG(light)::numeric, 1) as avg_light,
        MAX(temperature) as max_temp,
        MIN(temperature) as min_temp
      FROM sensor_data
      WHERE timestamp >= NOW() - INTERVAL '24 hours'
    `);

    return NextResponse.json({ readings, stats });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
