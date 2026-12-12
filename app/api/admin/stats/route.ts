import { NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { runExperimentScheduler } from "@/lib/scheduler";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await runExperimentScheduler();

    const nodeStats = await queryOne(`
      SELECT 
        COUNT(*)::int as total_nodes,
        COUNT(CASE WHEN status = 'ONLINE' OR status = 'IDLE' THEN 1 END)::int as online_nodes,
        COUNT(CASE WHEN status = 'BUSY' THEN 1 END)::int as busy_nodes,
        COUNT(CASE WHEN status = 'OFFLINE' THEN 1 END)::int as offline_nodes
      FROM nodes
    `);

    const expStats = await queryOne(`
      SELECT 
        COUNT(*)::int as total_experiments,
        COUNT(CASE WHEN NOW() >= start_time AND NOW() <= end_time THEN 1 END)::int as active_experiments
      FROM experiments
    `);

    const sensorStats = await queryOne(`
      SELECT 
        COUNT(*)::int as total_packets,
        ROUND(AVG(temperature)::numeric, 1) as avg_temp,
        ROUND(AVG(humidity)::numeric, 1) as avg_humidity,
        ROUND(AVG(light)::numeric, 1) as avg_light,
        MAX(timestamp) as last_packet_time
      FROM sensor_data
    `);

    const userStats = await queryOne(`
      SELECT COUNT(*)::int as total_users FROM users
    `);

    const firmwareStats = await queryOne(`
      SELECT COUNT(*)::int as total_firmwares FROM firmware
    `);

    return NextResponse.json({
      stats: {
        nodes: nodeStats,
        experiments: expStats,
        telemetry: sensorStats,
        users: userStats?.total_users || 0,
        firmwareCount: firmwareStats?.total_firmwares || 0,
      },
    });
  } catch (err: any) {
    console.error("GET /api/admin/stats error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
