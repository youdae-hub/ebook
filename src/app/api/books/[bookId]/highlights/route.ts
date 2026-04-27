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

  const highlights = await prisma.highlight.findMany({
    where: { bookId, userId: session.userId },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ highlights });
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ bookId: string }> }
) {
  const { bookId } = await params;
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { cfi, text, color, note } = await request.json();
  if (!cfi || !text) {
    return NextResponse.json({ error: "CFI and text are required" }, { status: 400 });
  }

  const highlight = await prisma.highlight.create({
    data: {
      userId: session.userId,
      bookId,
      cfi,
      text,
      color: color || "#FFFF00",
      note: note || null,
    },
  });

  return NextResponse.json({ highlight }, { status: 201 });
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ bookId: string }> }
) {
  const { bookId } = await params;
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { highlightId } = await request.json();

  await prisma.highlight.deleteMany({
    where: { id: highlightId, bookId, userId: session.userId },
  });

  return NextResponse.json({ success: true });
}
