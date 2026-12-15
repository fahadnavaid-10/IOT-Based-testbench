import { NextRequest, NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { getUserFromRequest } from "@/lib/auth";
import { runExperimentScheduler } from "@/lib/scheduler";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await runExperimentScheduler();

    const isAdmin = user.role === "admin";
    const whereClause = isAdmin ? "" : "WHERE e.user_id = $1";
    const params = isAdmin ? [] : [user.id];

    const experiments = await query(`
      SELECT 
        e.*,
        u.full_name as creator_name,
        u.email as creator_email,
        CASE
          WHEN NOW() < e.start_time THEN 'SCHEDULED'
          WHEN NOW() >= e.start_time AND NOW() <= e.end_time THEN 'ACTIVE'
          ELSE 'COMPLETED'
        END as calculated_status,
        COALESCE(
          json_agg(en.node_id) FILTER (WHERE en.node_id IS NOT NULL), 
          '[]'
        ) as assigned_nodes
      FROM experiments e
      LEFT JOIN users u ON e.user_id = u.id
      LEFT JOIN experiment_nodes en ON en.experiment_id = e.id
      ${whereClause}
      GROUP BY e.id, u.full_name, u.email
      ORDER BY e.created_at DESC
    `, params);

    return NextResponse.json({ experiments });
  } catch (err: any) {
    console.error("GET /api/experiments error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const contentType = req.headers.get("content-type") || "";

    let name = "";
    let description = "";
    let startTime = "";
    let endTime = "";
    let nodeIds: string[] = [];
    let firmwareName = "";
    let firmwareBuffer: Buffer | null = null;

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      name = (formData.get("name") as string) || "";
      description = (formData.get("description") as string) || "";
      startTime = (formData.get("startTime") as string) || "";
      endTime = (formData.get("endTime") as string) || "";
      
      const rawNodeIds = formData.get("nodeIds");
      if (rawNodeIds) {
        try {
          nodeIds = JSON.parse(rawNodeIds as string);
        } catch {
          nodeIds = (rawNodeIds as string).split(",").map((s) => s.trim());
        }
      }

      const file = formData.get("firmware") as File | null;
      if (file && file.size > 0) {
        firmwareName = file.name;
        const ab = await file.arrayBuffer();
        firmwareBuffer = Buffer.from(ab);
      }
    } else {
      const body = await req.json();
      name = body.name || "";
      description = body.description || "";
      startTime = body.startTime || "";
      endTime = body.endTime || "";
      nodeIds = body.nodeIds || [];
      firmwareName = body.firmwareName || "";
    }

    if (!name) {
      return NextResponse.json({ error: "Experiment name is required" }, { status: 400 });
    }

    // Default start/end time if not set: now to now + 2 hours
    const start = startTime ? new Date(startTime).toISOString() : new Date().toISOString();
    const end = endTime ? new Date(endTime).toISOString() : new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();

    // 1. Insert experiment
    const newExp = await queryOne<{ id: number }>(
      `INSERT INTO experiments (name, description, start_time, end_time, user_id, firmware_original_name, firmware_bin, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
       RETURNING id, name, start_time, end_time`,
      [name, description, start, end, user?.id || null, firmwareName || null, firmwareBuffer]
    );

    if (!newExp) {
      return NextResponse.json({ error: "Failed to create experiment" }, { status: 500 });
    }

    // 2. If firmware was uploaded, also register in firmware repository
    if (firmwareBuffer && firmwareName) {
      const version = `exp-${newExp.id}-${Date.now().toString().slice(-4)}`;
      await query(
        `INSERT INTO firmware (version, filename, bin_data, file_size, uploaded_at)
         VALUES ($1, $2, $3, $4, NOW())`,
        [version, firmwareName, firmwareBuffer, firmwareBuffer.length]
      );
    }

    // 3. Assign nodes
    if (Array.isArray(nodeIds)) {
      for (const nid of nodeIds) {
        if (nid) {
          await query(
            `INSERT INTO experiment_nodes (experiment_id, node_id) VALUES ($1, $2)`,
            [newExp.id, String(nid).trim()]
          );
        }
      }
    }

    // 4. Log
    await query(
      `INSERT INTO system_logs (user_id, action, details) VALUES ($1, 'CREATE_EXPERIMENT', $2)`,
      [user?.id || null, `Created experiment "${name}" (ID ${newExp.id}) with ${nodeIds.length} nodes`]
    );

    // Run scheduler immediately to update node states if experiment is active right now
    await runExperimentScheduler(true);

    return NextResponse.json({ success: true, experiment: newExp }, { status: 201 });
  } catch (err: any) {
    console.error("Create experiment error:", err);
    return NextResponse.json({ error: err.message || "Failed to create experiment" }, { status: 500 });
  }
}
