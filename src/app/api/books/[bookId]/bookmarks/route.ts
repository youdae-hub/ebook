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

  const bookmarks = await prisma.bookmark.findMany({
    where: { bookId, userId: session.userId },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ bookmarks });
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ bookId: string }> }
) {
  const { bookId } = await params;
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { cfi, label } = await request.json();
  if (!cfi) {
    return NextResponse.json({ error: "CFI is required" }, { status: 400 });
  }

  const bookmark = await prisma.bookmark.create({
    data: {
      userId: session.userId,
      bookId,
      cfi,
      label: label || null,
    },
  });

  return NextResponse.json({ bookmark }, { status: 201 });
}
