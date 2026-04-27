import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth/session";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ bookId: string }> }
) {
  const { bookId } = await params;
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const book = await prisma.book.findFirst({
    where: { id: bookId, userId: session.userId },
  });

  if (!book) {
    return NextResponse.json({ error: "Book not found" }, { status: 404 });
  }

  return NextResponse.json({ book });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ bookId: string }> }
) {
  const { bookId } = await params;
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { title, author, description, status } = body;

  const book = await prisma.book.updateMany({
    where: { id: bookId, userId: session.userId },
    data: {
      ...(title !== undefined && { title }),
      ...(author !== undefined && { author }),
      ...(description !== undefined && { description }),
      ...(status !== undefined && { status }),
    },
  });

  if (book.count === 0) {
    return NextResponse.json({ error: "Book not found" }, { status: 404 });
  }

  const updated = await prisma.book.findUnique({ where: { id: bookId } });
  return NextResponse.json({ book: updated });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ bookId: string }> }
) {
  const { bookId } = await params;
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await prisma.book.deleteMany({
    where: { id: bookId, userId: session.userId },
  });

  if (result.count === 0) {
    return NextResponse.json({ error: "Book not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
