import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth/session";
import BookEditor from "@/components/editor/BookEditor";

export default async function EditorPage({
  params,
}: {
  params: Promise<{ bookId: string }>;
}) {
  const { bookId } = await params;
  const session = await getSession();
  if (!session) redirect("/auth/login");

  const book = await prisma.book.findFirst({
    where: { id: bookId, userId: session.userId },
    include: {
      chapters: { orderBy: { order: "asc" } },
    },
  });

  if (!book) notFound();

  if (book.chapters.length === 0) {
    await prisma.chapter.create({
      data: {
        bookId: book.id,
        title: "챕터 1",
        order: 0,
        content: {},
      },
    });
    redirect(`/editor/${bookId}`);
  }

  const chapters = book.chapters.map((ch) => ({
    id: ch.id,
    title: ch.title,
    order: ch.order,
  }));

  const contents: Record<string, string> = {};
  for (const ch of book.chapters) {
    const content = ch.content as { html?: string } | null;
    contents[ch.id] = content?.html || "";
  }

  return (
    <BookEditor
      bookId={book.id}
      initialTitle={book.title}
      initialChapters={chapters}
      initialContents={contents}
    />
  );
}
