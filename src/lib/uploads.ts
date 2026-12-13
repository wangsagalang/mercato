import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

export const EVIDENCE_DIR = path.join(process.cwd(), "data", "evidence");
const MAX_BYTES = 3 * 1024 * 1024;

const types: Record<string, { ext: string; magic: number[] }> = {
  "image/jpeg": { ext: "jpg", magic: [0xff, 0xd8, 0xff] },
  "image/png": { ext: "png", magic: [0x89, 0x50, 0x4e, 0x47] },
  "image/webp": { ext: "webp", magic: [0x52, 0x49, 0x46, 0x46] },
};

export async function saveEvidence(
  file: File,
): Promise<{ path?: string; error?: string }> {
  if (!file || file.size === 0) return {};
  if (file.size > MAX_BYTES) return { error: "Ukuran bukti maksimal 3 MB." };

  const type = types[file.type];
  if (!type) return { error: "Format bukti harus JPG, PNG, atau WebP." };

  const buffer = Buffer.from(await file.arrayBuffer());
  const magicMatches = type.magic.every((byte, index) => buffer[index] === byte);
  if (!magicMatches) return { error: "Isi file tidak sesuai dengan tipe gambar yang diklaim." };

  await fs.mkdir(EVIDENCE_DIR, { recursive: true });
  const filename = `${randomUUID()}.${type.ext}`;
  await fs.writeFile(path.join(EVIDENCE_DIR, filename), buffer);
  return { path: `/api/evidence/${filename}` };
}

/** Remove a stored evidence file. External URLs and bad names are ignored. */
export async function deleteEvidence(url: string | null | undefined): Promise<void> {
  if (!url) return;
  const name = url.split("/").pop() ?? "";
  if (!/^[a-f0-9-]{36}\.(jpg|png|webp)$/i.test(name)) return;
  await fs.rm(path.join(EVIDENCE_DIR, name), { force: true });
}
