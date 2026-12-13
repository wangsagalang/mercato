import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { EVIDENCE_DIR } from "@/lib/uploads";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const types: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ file: string }> },
) {
  const user = await getCurrentUser();
  if (!user || !["admin", "moderator"].includes(user.role)) {
    return new NextResponse("Tidak diizinkan", { status: 403 });
  }

  const { file } = await params;
  if (!/^[a-f0-9-]{36}\.(jpg|png|webp)$/i.test(file)) {
    return new NextResponse("Berkas tidak valid", { status: 400 });
  }

  const ext = file.split(".").pop()?.toLowerCase() ?? "";
  try {
    const data = await fs.readFile(path.join(EVIDENCE_DIR, file));
    return new NextResponse(new Uint8Array(data), {
      headers: {
        "Content-Type": types[ext] ?? "application/octet-stream",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new NextResponse("Berkas tidak ditemukan", { status: 404 });
  }
}
