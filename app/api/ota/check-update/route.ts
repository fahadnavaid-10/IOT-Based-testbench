import { NextRequest, NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const currentVersion = searchParams.get("version") || "1.0.0";
    const nodeId = searchParams.get("nodeId");

    // 1. If nodeId is given, check if node has an active experiment with assigned firmware
    if (nodeId) {
      const activeExp = await queryOne<{ id: number; firmware_original_name: string }>(`
        SELECT e.id, e.firmware_original_name
        FROM experiments e
        JOIN experiment_nodes en ON en.experiment_id = e.id
        WHERE en.node_id = $1 
          AND e.start_time <= NOW() 
          AND e.end_time >= NOW()
        LIMIT 1
      `, [nodeId]);

      if (activeExp && activeExp.firmware_original_name) {
        // Find matching firmware in Neon DB
        const fw = await queryOne<{ id: number; version: string }>(
          `SELECT id, version FROM firmware WHERE filename = $1 OR id = $2 ORDER BY id DESC LIMIT 1`,
          [activeExp.firmware_original_name, activeExp.id]
        );

        if (fw && fw.version !== currentVersion) {
          await query(
            `UPDATE deployment_node_statuses dns
             SET progress = 25, status = 'DOWNLOADING', updated_at = NOW()
             FROM deployments d
             WHERE dns.deployment_id = d.id
               AND d.status = 'IN_PROGRESS'
               AND dns.node_id = $1`,
            [nodeId]
          );
          const host = req.headers.get("host") || "localhost:3000";
          const protocol = req.headers.get("x-forwarded-proto") || "http";
          return NextResponse.json({
            update: true,
            version: fw.version,
            url: `${protocol}://${host}/api/ota/download?id=${fw.id}&nodeId=${encodeURIComponent(nodeId)}`,
            message: `New firmware update available for experiment ${activeExp.id}`,
          });
        }
      }
    }

    // 2. Otherwise check latest firmware available
    const latestFw = await queryOne<{ id: number; version: string }>(
      `SELECT id, version FROM firmware ORDER BY id DESC LIMIT 1`
    );

    if (latestFw && latestFw.version !== currentVersion) {
      if (nodeId) {
        await query(
          `UPDATE deployment_node_statuses dns
           SET progress = 25, status = 'DOWNLOADING', updated_at = NOW()
           FROM deployments d
           WHERE dns.deployment_id = d.id
             AND d.status = 'IN_PROGRESS'
             AND dns.node_id = $1`,
          [nodeId]
        );
      }
      const host = req.headers.get("host") || "localhost:3000";
      const protocol = req.headers.get("x-forwarded-proto") || "http";
      const nodeParam = nodeId ? `&nodeId=${encodeURIComponent(nodeId)}` : "";
      return NextResponse.json({
        update: true,
        version: latestFw.version,
        url: `${protocol}://${host}/api/ota/download?id=${latestFw.id}${nodeParam}`,
      });
    }

    return NextResponse.json({ update: false, message: "Node firmware is up to date" });
  } catch (err: any) {
    console.error("OTA check update error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
