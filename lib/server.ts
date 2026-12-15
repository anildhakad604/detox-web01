import { promises as fs } from "fs";
import path from "path";
import { NextResponse } from "next/server";

const SITE_KEY = process.env.NEXT_PUBLIC_SITE_KEY || "";

/** Rejects requests that do not carry the page's x-site-key header. */
export function badKey(req: Request): NextResponse | null {
  if (SITE_KEY && req.headers.get("x-site-key") !== SITE_KEY) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  return null;
}

/** Appends one JSON line to data/<file>. Never throws: the order must still succeed if the disk is read-only. */
export async function save(file: string, record: Record<string, unknown>) {
  const line = JSON.stringify({ ...record, at: new Date().toISOString() });
  try {
    const dir = path.join(process.cwd(), "data");
    await fs.mkdir(dir, { recursive: true });
    await fs.appendFile(path.join(dir, file), line + "\n", "utf8");
  } catch {
    console.log(`[${file}]`, line);
  }
}

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    return (await req.json()) as Record<string, unknown>;
  } catch {
    return {};
  }
}
