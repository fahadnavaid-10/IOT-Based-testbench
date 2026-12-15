import { NextRequest, NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { runExperimentScheduler } from "@/lib/scheduler";
import { getUserFromRequest } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = getUserFromRequest(req);
    const isAdmin = user?.role === "admin";

    await runExperimentScheduler();

    const nodeStats = await queryOne(`
      SELECT 
        COUNT(*)::int as total_nodes,
        COUNT(CASE WHEN status = 'ONLINE' OR status = 'IDLE' THEN 1 END)::int as online_nodes,
        COUNT(CASE WHEN status = 'BUSY' THEN 1 END)::int as busy_nodes,
        COUNT(CASE WHEN status = 'OFFLINE' THEN 1 END)::int as offline_nodes
      FROM nodes
    `);

    const expStats = isAdmin || !user
      ? await queryOne(`
          SELECT 
            COUNT(*)::int as total_experiments,
            COUNT(CASE WHEN NOW() >= start_time AND NOW() <= end_time THEN 1 END)::int as active_experiments
          FROM experiments
        `)
      : await queryOne(`
          SELECT 
            COUNT(*)::int as total_experiments,
            COUNT(CASE WHEN NOW() >= start_time AND NOW() <= end_time THEN 1 END)::int as active_experiments
          FROM experiments
          WHERE user_id = $1
        `, [user.id]);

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

    let firmwareStats: { total_firmwares: number } | null = { total_firmwares: 0 };
    try {
      await query(`ALTER TABLE firmware ADD COLUMN IF NOT EXISTS user_id INTEGER REFERENCES users(id)`);
      firmwareStats = isAdmin || !user
        ? await queryOne(`SELECT COUNT(*)::int as total_firmwares FROM firmware`)
        : await queryOne(`SELECT COUNT(*)::int as total_firmwares FROM firmware WHERE user_id = $1`, [user.id]);
    } catch {
      firmwareStats = await queryOne(`SELECT COUNT(*)::int as total_firmwares FROM firmware`);
    }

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
