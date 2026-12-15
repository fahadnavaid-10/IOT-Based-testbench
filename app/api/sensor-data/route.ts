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
    const range = searchParams.get("range") || "24h";
    const fromParam = searchParams.get("from");
    const toParam = searchParams.get("to");
    const limit = parseInt(searchParams.get("limit") || "500");

    const conditions: string[] = [];
    const params: any[] = [];

    if (nodeId && nodeId !== "ALL") {
      params.push(nodeId);
      conditions.push(`node_id = $${params.length}`);
    }

    if (fromParam) {
      const fromDate = new Date(fromParam);
      if (!isNaN(fromDate.getTime())) {
        params.push(fromDate.toISOString());
        conditions.push(`timestamp >= $${params.length}::timestamptz`);
      }
    } else if (range && range !== "all") {
      const intervalMap: Record<string, string> = {
        "1h": "1 hour",
        "6h": "6 hours",
        "24h": "24 hours",
        "7d": "7 days",
        "30d": "30 days",
      };
      const interval = intervalMap[range];
      if (interval) {
        conditions.push(`timestamp >= NOW() - INTERVAL '${interval}'`);
      }
    }

    if (toParam) {
      const toDate = new Date(toParam);
      if (!isNaN(toDate.getTime())) {
        params.push(toDate.toISOString());
        conditions.push(`timestamp <= $${params.length}::timestamptz`);
      }
    }

    const whereClause = conditions.length > 0 ? ` WHERE ${conditions.join(" AND ")}` : "";

    const readingsSql = `SELECT * FROM sensor_data${whereClause} ORDER BY timestamp DESC LIMIT $${params.length + 1}`;
    const readingsParams = [...params, Math.min(Math.max(limit, 1), 2000)];
    const readings = await query(readingsSql, readingsParams);

    const statsSql = `
      SELECT 
        COUNT(*)::int as total_readings,
        ROUND(AVG(temperature)::numeric, 1) as avg_temp,
        ROUND(AVG(humidity)::numeric, 1) as avg_humidity,
        ROUND(AVG(light)::numeric, 1) as avg_light,
        ROUND(AVG(battery)::numeric, 0) as avg_battery,
        MAX(temperature) as max_temp,
        MIN(temperature) as min_temp
      FROM sensor_data${whereClause}
    `;
    const stats = await queryOne(statsSql, params);

    return NextResponse.json({ readings, stats });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
