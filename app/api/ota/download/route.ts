import { NextRequest, NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    const version = searchParams.get("version");
    const nodeId = searchParams.get("nodeId");

    let fw: { id: number; version: string; filename: string; bin_data: Buffer | null; file_size: number } | null = null;

    if (id) {
      fw = await queryOne(
        `SELECT id, version, filename, bin_data, file_size FROM firmware WHERE id = $1`,
        [id]
      );
    } else if (version) {
      fw = await queryOne(
        `SELECT id, version, filename, bin_data, file_size FROM firmware WHERE version = $1 ORDER BY id DESC LIMIT 1`,
        [version]
      );
    } else {
      // Default to latest
      fw = await queryOne(
        `SELECT id, version, filename, bin_data, file_size FROM firmware ORDER BY id DESC LIMIT 1`
      );
    }

    if (!fw || !fw.bin_data) {
      return new NextResponse("Firmware binary not found", { status: 404 });
    }

    if (nodeId) {
      await query(
        `UPDATE deployment_node_statuses dns
         SET progress = 75, status = 'FLASHING', updated_at = NOW()
         FROM deployments d
         WHERE dns.deployment_id = d.id
           AND d.status = 'IN_PROGRESS'
           AND dns.node_id = $1`,
        [nodeId]
      );
    }

    const filename = fw.filename || `firmware_${fw.version}.bin`;

    return new NextResponse(fw.bin_data, {
      status: 200,
      headers: {
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Content-Length": String(fw.bin_data.length),
        "Cache-Control": "no-cache",
      },
    });
  } catch (err: any) {
    console.error("OTA download error:", err);
    return new NextResponse(`Error downloading firmware: ${err.message}`, { status: 500 });
  }
}
