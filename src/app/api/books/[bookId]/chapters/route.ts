import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth/session";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ bookId: string }> }
) {
  const { bookId } = await params;
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const book = await prisma.book.findFirst({
    where: { id: bookId, userId: session.userId },
  });
  if (!book) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const chapters = await prisma.chapter.findMany({
    where: { bookId },
    orderBy: { order: "asc" },
  });

  return NextResponse.json({ chapters });
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ bookId: string }> }
) {
  const { bookId } = await params;
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const book = await prisma.book.findFirst({
    where: { id: bookId, userId: session.userId },
  });
  if (!book) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { title } = await request.json();

  const maxOrder = await prisma.chapter.aggregate({
    where: { bookId },
    _max: { order: true },
  });

  const chapter = await prisma.chapter.create({
    data: {
      bookId,
      title: title || "새 챕터",
      order: (maxOrder._max.order ?? -1) + 1,
      content: {},
    },
  });

  return NextResponse.json({ chapter }, { status: 201 });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ bookId: string }> }
) {
  const { bookId } = await params;
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const book = await prisma.book.findFirst({
    where: { id: bookId, userId: session.userId },
  });
  if (!book) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { chapterId, title, content } = await request.json();

  const data: Record<string, unknown> = {};
  if (title !== undefined) data.title = title;
  if (content !== undefined) data.content = { html: content };

  const chapter = await prisma.chapter.update({
    where: { id: chapterId, bookId },
    data,
  });

  return NextResponse.json({ chapter });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ bookId: string }> }
) {
  const { bookId } = await params;
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const book = await prisma.book.findFirst({
    where: { id: bookId, userId: session.userId },
  });
  if (!book) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { reorder } = await request.json();

  for (const item of reorder) {
    await prisma.chapter.update({
      where: { id: item.id, bookId },
      data: { order: item.order },
    });
  }

  return NextResponse.json({ success: true });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ bookId: string }> }
) {
  const { bookId } = await params;
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const book = await prisma.book.findFirst({
    where: { id: bookId, userId: session.userId },
  });
  if (!book) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { chapterId } = await request.json();

  await prisma.chapter.delete({
    where: { id: chapterId, bookId },
  });

  return NextResponse.json({ success: true });
}
