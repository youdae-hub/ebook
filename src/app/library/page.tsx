import Link from "next/link";
import { redirect } from "next/navigation";
import { Book, LogOut, PenTool } from "lucide-react";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth/session";
import { logout } from "@/lib/auth/actions";
import { createBook } from "@/lib/book-actions";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import UploadButton from "@/components/library/UploadButton";

export default async function LibraryPage() {
  const session = await getSession();
  if (!session) redirect("/auth/login");

  const books = await prisma.book.findMany({
    where: { userId: session.userId },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <div className="flex flex-col min-h-screen">
      <header className="border-b">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2 font-bold text-xl">
            <Book className="h-6 w-6" />
            Ebook Platform
          </Link>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">
              {session.name || session.email}
            </span>
            <form action={logout}>
              <Button variant="ghost" size="sm" type="submit">
                <LogOut className="h-4 w-4 mr-1" />
                로그아웃
              </Button>
            </form>
          </div>
        </div>
      </header>

      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold">내 서재</h1>
          <div className="flex items-center gap-2">
            <form action={createBook}>
              <Button variant="outline" type="submit">
                <PenTool className="h-4 w-4 mr-2" />
                새 Ebook 만들기
              </Button>
            </form>
            <UploadButton />
          </div>
        </div>

        {books.length === 0 ? (
          <div className="text-center py-20">
            <Book className="h-16 w-16 mx-auto text-muted-foreground/50 mb-4" />
            <h2 className="text-xl font-semibold mb-2">
              아직 등록된 ebook이 없습니다
            </h2>
            <p className="text-muted-foreground mb-6">
              EPUB 파일을 업로드하여 시작하세요
            </p>
            <UploadButton />
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {books.map((book) => {
              const href =
                book.source === "AUTHORED" && book.status === "DRAFT"
                  ? `/editor/${book.id}`
                  : `/reader/${book.id}`;
              return (
                <Link key={book.id} href={href}>
                  <Card className="h-full hover:shadow-lg transition-shadow cursor-pointer">
                    <div className="aspect-[3/4] bg-muted rounded-t-xl overflow-hidden relative">
                      {book.coverImage ? (
                        <img
                          src={book.coverImage}
                          alt={book.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          {book.source === "AUTHORED" ? (
                            <PenTool className="h-12 w-12 text-muted-foreground/30" />
                          ) : (
                            <Book className="h-12 w-12 text-muted-foreground/30" />
                          )}
                        </div>
                      )}
                      {book.status === "DRAFT" && (
                        <span className="absolute top-2 right-2 bg-yellow-500 text-white text-xs px-2 py-0.5 rounded">
                          임시저장
                        </span>
                      )}
                    </div>
                    <CardHeader className="p-4">
                      <CardTitle className="text-sm line-clamp-2">
                        {book.title}
                      </CardTitle>
                      {book.author && (
                        <CardDescription className="text-xs">
                          {book.author}
                        </CardDescription>
                      )}
                    </CardHeader>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
