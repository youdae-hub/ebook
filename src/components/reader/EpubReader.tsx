"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import ePub, { type Book, type Rendition } from "epubjs";
import {
  ChevronLeft,
  ChevronRight,
  List,
  Bookmark,
  X,
  Search,
  Highlighter,
  MessageSquare,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

interface TocItem {
  label: string;
  href: string;
}

interface HighlightItem {
  id: string;
  cfi: string;
  text: string;
  color: string;
  note: string | null;
}

interface BookmarkItem {
  id: string;
  cfi: string;
  label: string | null;
}

interface SearchResult {
  cfi: string;
  excerpt: string;
}

interface EpubReaderProps {
  url: string;
  bookId: string;
}

type SidebarTab = "toc" | "bookmarks" | "highlights" | "search";

export default function EpubReader({ url, bookId }: EpubReaderProps) {
  const viewerRef = useRef<HTMLDivElement>(null);
  const bookRef = useRef<Book | null>(null);
  const renditionRef = useRef<Rendition | null>(null);

  const [toc, setToc] = useState<TocItem[]>([]);
  const [sidebarTab, setSidebarTab] = useState<SidebarTab | null>(null);
  const [currentLocation, setCurrentLocation] = useState<string>("");
  const [progress, setProgress] = useState(0);

  const [highlights, setHighlights] = useState<HighlightItem[]>([]);
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);

  const goNext = useCallback(() => renditionRef.current?.next(), []);
  const goPrev = useCallback(() => renditionRef.current?.prev(), []);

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
      setToc(
        nav.toc.map((item) => ({ label: item.label.trim(), href: item.href }))
      );
    });

    rendition.on(
      "relocated",
      (location: { start: { cfi: string; percentage: number } }) => {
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
      }
    );

    rendition.on("selected", (cfiRange: string) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const mgr = (rendition as any).manager;
      const selection = mgr?.getContents().reduce(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (acc: string, content: any) => {
          const sel = content.window.getSelection();
          return sel ? acc + sel.toString() : acc;
        },
        ""
      );
      if (selection && selection.trim()) {
        addHighlight(cfiRange, selection.trim());
      }
    });

    const handleKeydown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") rendition.prev();
      if (e.key === "ArrowRight") rendition.next();
    };
    document.addEventListener("keydown", handleKeydown);

    fetch(`/api/books/${bookId}/highlights`)
      .then((r) => r.json())
      .then(({ highlights: h }) => {
        setHighlights(h || []);
        (h || []).forEach((hl: HighlightItem) => {
          rendition.annotations.highlight(
            hl.cfi,
            {},
            () => {},
            "hl",
            { fill: hl.color, "fill-opacity": "0.3" }
          );
        });
      })
      .catch(() => {});

    fetch(`/api/books/${bookId}/bookmarks`)
      .then((r) => r.json())
      .then(({ bookmarks: b }) => setBookmarks(b || []))
      .catch(() => {});

    return () => {
      document.removeEventListener("keydown", handleKeydown);
      book.destroy();
    };
  }, [url, bookId]);

  const toggleSidebar = (tab: SidebarTab) => {
    setSidebarTab((prev) => (prev === tab ? null : tab));
  };

  const navigateTo = (href: string) => {
    renditionRef.current?.display(href);
  };

  const addBookmark = async () => {
    if (!currentLocation) return;
    try {
      const res = await fetch(`/api/books/${bookId}/bookmarks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cfi: currentLocation }),
      });
      if (res.ok) {
        const { bookmark } = await res.json();
        setBookmarks((prev) => [bookmark, ...prev]);
      }
    } catch {}
  };

  const addHighlight = async (cfi: string, text: string) => {
    const color = "#FFFF00";
    try {
      const res = await fetch(`/api/books/${bookId}/highlights`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cfi, text, color }),
      });
      if (res.ok) {
        const { highlight } = await res.json();
        setHighlights((prev) => [highlight, ...prev]);
        renditionRef.current?.annotations.highlight(
          cfi,
          {},
          () => {},
          "hl",
          { fill: color, "fill-opacity": "0.3" }
        );
      }
    } catch {}
  };

  const deleteHighlight = async (hl: HighlightItem) => {
    try {
      await fetch(`/api/books/${bookId}/highlights`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ highlightId: hl.id }),
      });
      setHighlights((prev) => prev.filter((h) => h.id !== hl.id));
      renditionRef.current?.annotations.remove(hl.cfi, "highlight");
    } catch {}
  };

  const handleSearch = async () => {
    if (!searchQuery.trim() || !bookRef.current) return;
    setSearching(true);
    setSearchResults([]);

    try {
      const book = bookRef.current;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const spine = book.spine as any;
      const results: SearchResult[] = [];

      await new Promise<void>((resolve) => {
        let pending = 0;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        spine.each((section: any) => {
          pending++;
          section
            .load(book.load.bind(book))
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            .then((contents: any) => {
              const found = contents.find(searchQuery.trim());
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              results.push(...found.map((r: any) => ({ cfi: r.cfi, excerpt: r.excerpt })));
              pending--;
              if (pending === 0) resolve();
            });
        });
        if (pending === 0) resolve();
      });

      setSearchResults(results);
    } catch {
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-background">
      <div className="flex items-center justify-between border-b px-4 h-12">
        <div className="flex items-center gap-1">
          <Button
            variant={sidebarTab === "toc" ? "secondary" : "ghost"}
            size="icon"
            onClick={() => toggleSidebar("toc")}
            title="목차"
          >
            <List className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={addBookmark} title="북마크 추가">
            <Bookmark className="h-4 w-4" />
          </Button>
          <Button
            variant={sidebarTab === "bookmarks" ? "secondary" : "ghost"}
            size="icon"
            onClick={() => toggleSidebar("bookmarks")}
            title="북마크 목록"
          >
            <MessageSquare className="h-4 w-4" />
          </Button>
          <Button
            variant={sidebarTab === "highlights" ? "secondary" : "ghost"}
            size="icon"
            onClick={() => toggleSidebar("highlights")}
            title="하이라이트"
          >
            <Highlighter className="h-4 w-4" />
          </Button>
          <Button
            variant={sidebarTab === "search" ? "secondary" : "ghost"}
            size="icon"
            onClick={() => toggleSidebar("search")}
            title="검색"
          >
            <Search className="h-4 w-4" />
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
        {sidebarTab && (
          <div className="w-80 border-r overflow-y-auto p-4 shrink-0">
            {sidebarTab === "toc" && (
              <>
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
              </>
            )}

            {sidebarTab === "bookmarks" && (
              <>
                <h3 className="font-semibold mb-3">북마크</h3>
                {bookmarks.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    아직 북마크가 없습니다
                  </p>
                ) : (
                  <ul className="space-y-1">
                    {bookmarks.map((bm) => (
                      <li key={bm.id}>
                        <button
                          onClick={() => navigateTo(bm.cfi)}
                          className="text-sm text-left w-full px-2 py-1.5 rounded hover:bg-accent transition-colors"
                        >
                          {bm.label || "북마크"}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}

            {sidebarTab === "highlights" && (
              <>
                <h3 className="font-semibold mb-3">하이라이트</h3>
                <p className="text-xs text-muted-foreground mb-3">
                  리더에서 텍스트를 선택하면 자동으로 하이라이트됩니다
                </p>
                {highlights.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    아직 하이라이트가 없습니다
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {highlights.map((hl) => (
                      <li
                        key={hl.id}
                        className="group p-2 rounded border text-sm"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            onClick={() => navigateTo(hl.cfi)}
                            className="text-left flex-1"
                          >
                            <span
                              className="px-1 rounded"
                              style={{ backgroundColor: hl.color + "40" }}
                            >
                              {hl.text.slice(0, 100)}
                              {hl.text.length > 100 && "..."}
                            </span>
                          </button>
                          <button
                            onClick={() => deleteHighlight(hl)}
                            className="opacity-0 group-hover:opacity-100 p-1 hover:bg-destructive/10 rounded"
                          >
                            <Trash2 className="h-3 w-3 text-destructive" />
                          </button>
                        </div>
                        {hl.note && (
                          <p className="text-xs text-muted-foreground mt-1">
                            {hl.note}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </>
            )}

            {sidebarTab === "search" && (
              <>
                <h3 className="font-semibold mb-3">검색</h3>
                <div className="flex gap-1 mb-3">
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleSearch();
                    }}
                    placeholder="검색어 입력..."
                    className="h-8 text-sm"
                  />
                  <Button
                    size="sm"
                    className="h-8"
                    onClick={handleSearch}
                    disabled={searching}
                  >
                    {searching ? "..." : "검색"}
                  </Button>
                </div>
                {searchResults.length > 0 && (
                  <p className="text-xs text-muted-foreground mb-2">
                    {searchResults.length}개 결과
                  </p>
                )}
                <ul className="space-y-1">
                  {searchResults.map((r, i) => (
                    <li key={i}>
                      <button
                        onClick={() => navigateTo(r.cfi)}
                        className="text-sm text-left w-full px-2 py-1.5 rounded hover:bg-accent transition-colors"
                      >
                        {r.excerpt}
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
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
