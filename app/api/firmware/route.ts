import { NextRequest, NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { getUserFromRequest } from "@/lib/auth";

export async function GET() {
  try {
    const firmwareList = await query(`
      SELECT id, version, filename, file_size, uploaded_at 
      FROM firmware 
      ORDER BY id DESC
    `);

    return NextResponse.json({ firmware: firmwareList });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = getUserFromRequest(req);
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

    // Insert directly into Neon DB with BYTEA column!
    const newFw = await queryOne(
      `INSERT INTO firmware (version, filename, bin_data, file_size, uploaded_at)
       VALUES ($1, $2, $3, $4, NOW())
       RETURNING id, version, filename, file_size, uploaded_at`,
      [version.trim(), filename, buffer, fileSize]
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
