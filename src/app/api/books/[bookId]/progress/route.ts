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

  const progress = await prisma.readingProgress.findUnique({
    where: {
      userId_bookId: { userId: session.userId, bookId },
    },
  });

  return NextResponse.json({ progress });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ bookId: string }> }
) {
  const { bookId } = await params;
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { cfi, percentage } = await request.json();

  const progress = await prisma.readingProgress.upsert({
    where: {
      userId_bookId: { userId: session.userId, bookId },
    },
    update: { cfi, percentage },
    create: {
      userId: session.userId,
      bookId,
      cfi,
      percentage,
    },
  });

  return NextResponse.json({ progress });
}
