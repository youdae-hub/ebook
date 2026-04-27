"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import ePub, { type Book, type Rendition } from "epubjs";
import {
  ChevronLeft,
  ChevronRight,
  List,
  Bookmark,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface TocItem {
  label: string;
  href: string;
}

interface EpubReaderProps {
  url: string;
  bookId: string;
}

export default function EpubReader({ url, bookId }: EpubReaderProps) {
  const viewerRef = useRef<HTMLDivElement>(null);
  const bookRef = useRef<Book | null>(null);
  const renditionRef = useRef<Rendition | null>(null);

  const [toc, setToc] = useState<TocItem[]>([]);
  const [showToc, setShowToc] = useState(false);
  const [currentLocation, setCurrentLocation] = useState<string>("");
  const [progress, setProgress] = useState(0);

  const goNext = useCallback(() => {
    renditionRef.current?.next();
  }, []);

  const goPrev = useCallback(() => {
    renditionRef.current?.prev();
  }, []);

  useEffect(() => {
    if (!viewerRef.current) return;

    const book = ePub(url);
    bookRef.current = book;

    const rendition = book.renderTo(viewerRef.current, {
      width: "100%",
      height: "100%",
      spread: "none",
    });

    renditionRef.current = rendition;

    const savedLocation = localStorage.getItem(`reading-progress-${bookId}`);
    if (savedLocation) {
      rendition.display(savedLocation);
    } else {
      rendition.display();
    }

    book.loaded.navigation.then((nav) => {
      const items = nav.toc.map((item) => ({
        label: item.label.trim(),
        href: item.href,
      }));
      setToc(items);
    });

    rendition.on("relocated", (location: { start: { cfi: string; percentage: number } }) => {
      const cfi = location.start.cfi;
      setCurrentLocation(cfi);
      setProgress(Math.round(location.start.percentage * 100));
      localStorage.setItem(`reading-progress-${bookId}`, cfi);

      fetch(`/api/books/${bookId}/progress`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cfi,
          percentage: location.start.percentage * 100,
        }),
      }).catch(() => {});
    });

    const handleKeydown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") rendition.prev();
      if (e.key === "ArrowRight") rendition.next();
    };
    document.addEventListener("keydown", handleKeydown);

    return () => {
      document.removeEventListener("keydown", handleKeydown);
      book.destroy();
    };
  }, [url, bookId]);

  const navigateTo = (href: string) => {
    renditionRef.current?.display(href);
    setShowToc(false);
  };

  const addBookmark = async () => {
    if (!currentLocation) return;
    try {
      await fetch(`/api/books/${bookId}/bookmarks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cfi: currentLocation }),
      });
    } catch {}
  };

  return (
    <div className="flex flex-col h-screen bg-background">
      <div className="flex items-center justify-between border-b px-4 h-12">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={() => setShowToc(!showToc)}>
            <List className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={addBookmark}>
            <Bookmark className="h-4 w-4" />
          </Button>
        </div>
        <span className="text-sm text-muted-foreground">{progress}%</span>
        <Button variant="ghost" size="icon" asChild>
          <a href="/library">
            <X className="h-4 w-4" />
          </a>
        </Button>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {showToc && (
          <div className="w-72 border-r overflow-y-auto p-4">
            <h3 className="font-semibold mb-3">목차</h3>
            <ul className="space-y-1">
              {toc.map((item, i) => (
                <li key={i}>
                  <button
                    onClick={() => navigateTo(item.href)}
                    className="text-sm text-left w-full px-2 py-1.5 rounded hover:bg-accent transition-colors"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex-1 relative">
          <Button
            variant="ghost"
            size="icon"
            className="absolute left-2 top-1/2 -translate-y-1/2 z-10 opacity-50 hover:opacity-100"
            onClick={goPrev}
          >
            <ChevronLeft className="h-6 w-6" />
          </Button>

          <div ref={viewerRef} className="h-full w-full" />

          <Button
            variant="ghost"
            size="icon"
            className="absolute right-2 top-1/2 -translate-y-1/2 z-10 opacity-50 hover:opacity-100"
            onClick={goNext}
          >
            <ChevronRight className="h-6 w-6" />
          </Button>
        </div>
      </div>

      <div className="border-t px-4 h-2">
        <div
          className="h-full bg-primary/30 transition-all"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}
