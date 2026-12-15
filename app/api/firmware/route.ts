import { NextRequest, NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { getUserFromRequest } from "@/lib/auth";

async function ensureFirmwareOwnerColumn() {
  await query(`ALTER TABLE firmware ADD COLUMN IF NOT EXISTS user_id INTEGER REFERENCES users(id)`);
}

export async function GET(req: NextRequest) {
  try {
    const user = getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ensureFirmwareOwnerColumn();

    const isAdmin = user.role === "admin";
    const whereClause = isAdmin ? "" : "WHERE f.user_id = $1";
    const params = isAdmin ? [] : [user.id];

    const firmwareList = await query(`
      SELECT f.id, f.version, f.filename, f.file_size, f.uploaded_at, f.user_id, u.email as uploader_email
      FROM firmware f
      LEFT JOIN users u ON f.user_id = u.id
      ${whereClause}
      ORDER BY f.id DESC
    `, params);

    return NextResponse.json({ firmware: firmwareList });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = getUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await ensureFirmwareOwnerColumn();

    const formData = await req.formData();
    const version = formData.get("version") as string;
    const file = formData.get("file") as File | null;

    if (!version || !file) {
      return NextResponse.json({ error: "Version and firmware file (.bin) are required" }, { status: 400 });
    }

    const filename = file.name || `firmware_${version}.bin`;
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const fileSize = buffer.length;

    // Insert directly into Neon DB with BYTEA column + owner user_id
    const newFw = await queryOne(
      `INSERT INTO firmware (version, filename, bin_data, file_size, user_id, uploaded_at)
       VALUES ($1, $2, $3, $4, $5, NOW())
       RETURNING id, version, filename, file_size, user_id, uploaded_at`,
      [version.trim(), filename, buffer, fileSize, user.id]
    );

    await query(
      `INSERT INTO system_logs (user_id, action, details) VALUES ($1, 'UPLOAD_FIRMWARE', $2)`,
      [user?.id || null, `Uploaded firmware ${version} (${fileSize} bytes)`]
    );

    return NextResponse.json({ success: true, firmware: newFw }, { status: 201 });
  } catch (err: any) {
    console.error("Upload firmware error:", err);
    return NextResponse.json({ error: err.message || "Failed to upload firmware" }, { status: 500 });
  }
}
