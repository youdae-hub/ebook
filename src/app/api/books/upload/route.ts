import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth/session";
import { parseEpubMetadata, extractCoverImage } from "@/lib/epub/parser";
import { saveFile } from "@/lib/storage";

export async function POST(request: NextRequest) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get("file") as File | null;

  if (!file) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  if (!file.name.endsWith(".epub")) {
    return NextResponse.json(
      { error: "Only EPUB files are supported" },
      { status: 400 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  let metadata;
  try {
    metadata = parseEpubMetadata(buffer);
  } catch {
    return NextResponse.json(
      { error: "Invalid EPUB file" },
      { status: 400 }
    );
  }

  const id = randomUUID();
  const epubFilename = `${id}.epub`;
  const epubUrl = await saveFile(epubFilename, buffer);

  let coverImage: string | null = null;
  if (metadata.coverImagePath) {
    const coverBuffer = extractCoverImage(buffer, metadata.coverImagePath);
    if (coverBuffer) {
      const ext = metadata.coverImagePath.split(".").pop() || "jpg";
      const coverFilename = `${id}-cover.${ext}`;
      coverImage = await saveFile(coverFilename, coverBuffer);
    }
  }

  const book = await prisma.book.create({
    data: {
      title: metadata.title,
      author: metadata.author,
      description: metadata.description,
      language: metadata.language,
      coverImage,
      epubUrl,
      status: "PRIVATE",
      source: "UPLOADED",
      userId: session.userId,
    },
  });

  return NextResponse.json({ book }, { status: 201 });
}
