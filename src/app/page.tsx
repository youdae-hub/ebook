import Link from "next/link";
import { Book, Upload, PenTool } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen">
      <header className="border-b">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2 font-bold text-xl">
            <Book className="h-6 w-6" />
            Ebook Platform
          </Link>
          <nav className="flex items-center gap-4">
            <Link href="/library">
              <Button variant="ghost">내 서재</Button>
            </Link>
            <Link href="/auth/login">
              <Button>로그인</Button>
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="container mx-auto px-4 py-24 text-center">
          <h1 className="text-4xl font-bold tracking-tight sm:text-6xl">
            나만의 Ebook을 만들고
            <br />
            <span className="text-primary/70">세상과 공유하세요</span>
          </h1>
          <p className="mt-6 text-lg text-muted-foreground max-w-2xl mx-auto">
            EPUB 파일을 업로드하거나, 내장 저작 도구로 직접 ebook을
            제작하세요. 완성된 ebook은 웹에서 바로 읽을 수 있습니다.
          </p>
          <div className="mt-10 flex items-center justify-center gap-4">
            <Link href="/auth/register">
              <Button size="lg">시작하기</Button>
            </Link>
            <Link href="/explore">
              <Button variant="outline" size="lg">
                둘러보기
              </Button>
            </Link>
          </div>
        </section>

        <section className="container mx-auto px-4 py-16">
          <div className="grid gap-8 md:grid-cols-3">
            <Card>
              <CardHeader>
                <Upload className="h-10 w-10 mb-2 text-primary/70" />
                <CardTitle>EPUB 업로드</CardTitle>
                <CardDescription>
                  보유한 EPUB 파일을 업로드하여 웹에서 바로 읽을 수 있습니다.
                  메타데이터가 자동으로 추출됩니다.
                </CardDescription>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader>
                <PenTool className="h-10 w-10 mb-2 text-primary/70" />
                <CardTitle>직접 제작</CardTitle>
                <CardDescription>
                  내장 에디터로 챕터별 ebook을 작성하고 EPUB으로 내보낼 수
                  있습니다.
                </CardDescription>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader>
                <Book className="h-10 w-10 mb-2 text-primary/70" />
                <CardTitle>웹 리더</CardTitle>
                <CardDescription>
                  페이지 넘기기, 북마크, 하이라이트 등 풍부한 읽기 경험을
                  제공합니다.
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </section>
      </main>

      <footer className="border-t py-8">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          © 2026 Ebook Platform. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
