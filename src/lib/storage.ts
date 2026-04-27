import { writeFile, readFile, mkdir } from "fs/promises";
import path from "path";

const UPLOAD_DIR = path.join(process.cwd(), "uploads");

export async function saveFile(
  filename: string,
  data: Buffer
): Promise<string> {
  await mkdir(UPLOAD_DIR, { recursive: true });
  const filePath = path.join(UPLOAD_DIR, filename);
  await writeFile(filePath, data);
  return `/api/files/${filename}`;
}

export async function getFile(filename: string): Promise<Buffer> {
  const filePath = path.join(UPLOAD_DIR, filename);
  return readFile(filePath);
}
