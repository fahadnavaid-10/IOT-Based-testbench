import { NextRequest, NextResponse } from "next/server";
import { queryOne, query } from "@/lib/db";
import { hashPassword, signToken } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const { email, password, fullName, institution, researchPurpose } = await req.json();

    if (!email || !password || !fullName) {
      return NextResponse.json({ error: "Name, email, and password are required" }, { status: 400 });
    }

    const existing = await queryOne("SELECT id FROM users WHERE email = $1", [email.toLowerCase().trim()]);
    if (existing) {
      return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });
    }

    const pwdHash = hashPassword(password);

    const newUser = await queryOne<{
      id: number;
      email: string;
      full_name: string;
      role: string;
      institution: string;
    }>(
      `INSERT INTO users (email, password_hash, full_name, role, institution, research_purpose, approved)
       VALUES ($1, $2, $3, 'researcher', $4, $5, true)
       RETURNING id, email, full_name, role, institution`,
      [email.toLowerCase().trim(), pwdHash, fullName, institution || null, researchPurpose || null]
    );

    if (!newUser) {
      return NextResponse.json({ error: "Failed to create user" }, { status: 500 });
    }

    const payload = {
      id: newUser.id,
      email: newUser.email,
      role: newUser.role,
      fullName: newUser.full_name,
    };

    const token = signToken(payload);

    const response = NextResponse.json({
      token,
      user: newUser,
    });

    response.cookies.set({
      name: "token",
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60,
      path: "/",
    });

    return response;
  } catch (err: any) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
