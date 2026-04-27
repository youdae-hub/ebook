import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth/session";
import EpubReader from "@/components/reader/EpubReader";

export default async function ReaderPage({
  params,
}: {
  params: Promise<{ bookId: string }>;
}) {
  const { bookId } = await params;
  const session = await getSession();
  if (!session) notFound();

  const book = await prisma.book.findFirst({
    where: { id: bookId, userId: session.userId },
  });

  if (!book || !book.epubUrl) notFound();

  return <EpubReader url={book.epubUrl} bookId={book.id} />;
}
