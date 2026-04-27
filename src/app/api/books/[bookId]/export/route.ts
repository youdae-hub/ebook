import { NextRequest, NextResponse } from "next/server";
import epub from "epub-gen-memory";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth/session";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ bookId: string }> }
) {
  const { bookId } = await params;
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const book = await prisma.book.findFirst({
    where: { id: bookId, userId: session.userId },
    include: {
      chapters: { orderBy: { order: "asc" } },
    },
  });

  if (!book) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (book.chapters.length === 0) {
    return NextResponse.json({ error: "챕터가 없습니다." }, { status: 400 });
  }

  const chapters = book.chapters.map((ch) => {
    const content = ch.content as { html?: string } | null;
    return {
      title: ch.title,
      content: content?.html || "<p></p>",
    };
  });

  try {
    const epubBuffer = await epub(
      {
        title: book.title,
        author: book.author || "Unknown",
        description: book.description || undefined,
        lang: book.language || "ko",
      },
      chapters
    );

    return new NextResponse(new Uint8Array(epubBuffer), {
      headers: {
        "Content-Type": "application/epub+zip",
        "Content-Disposition": `attachment; filename="${encodeURIComponent(book.title)}.epub"`,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "EPUB 생성 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
