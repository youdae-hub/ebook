"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth/session";

export async function createBook() {
  const session = await getSession();
  if (!session) redirect("/auth/login");

  const book = await prisma.book.create({
    data: {
      title: "새 Ebook",
      status: "DRAFT",
      source: "AUTHORED",
      userId: session.userId,
    },
  });

  await prisma.chapter.create({
    data: {
      bookId: book.id,
      title: "챕터 1",
      order: 0,
      content: {},
    },
  });

  redirect(`/editor/${book.id}`);
}
