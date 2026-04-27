"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import UnderlineExt from "@tiptap/extension-underline";
import TextAlign from "@tiptap/extension-text-align";
import Highlight from "@tiptap/extension-highlight";
import { TextStyle } from "@tiptap/extension-text-style";
import Color from "@tiptap/extension-color";
import Link from "next/link";
import {
  Book,
  Save,
  Download,
  Loader2,
  Eye,
  ArrowLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import EditorToolbar from "./EditorToolbar";
import ChapterSidebar, { type ChapterItem } from "./ChapterSidebar";

interface BookEditorProps {
  bookId: string;
  initialTitle: string;
  initialChapters: ChapterItem[];
  initialContents: Record<string, string>;
}

export default function BookEditor({
  bookId,
  initialTitle,
  initialChapters,
  initialContents,
}: BookEditorProps) {
  const router = useRouter();
  const [title, setTitle] = useState(initialTitle);
  const [chapters, setChapters] = useState<ChapterItem[]>(initialChapters);
  const [activeChapterId, setActiveChapterId] = useState<string | null>(
    initialChapters[0]?.id || null
  );
  const [contents, setContents] = useState<Record<string, string>>(initialContents);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout>>(null);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Image,
      Placeholder.configure({ placeholder: "여기에 내용을 입력하세요..." }),
      UnderlineExt,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Highlight,
      TextStyle,
      Color,
    ],
    content: activeChapterId ? contents[activeChapterId] || "" : "",
    onUpdate: ({ editor: ed }) => {
      if (activeChapterId) {
        const html = ed.getHTML();
        setContents((prev) => ({ ...prev, [activeChapterId]: html }));

        if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
        autoSaveTimerRef.current = setTimeout(() => {
          saveChapter(activeChapterId, html);
        }, 3000);
      }
    },
    immediatelyRender: false,
  });

  useEffect(() => {
    if (editor && activeChapterId) {
      const currentContent = contents[activeChapterId] || "";
      if (editor.getHTML() !== currentContent) {
        editor.commands.setContent(currentContent);
      }
    }
  }, [activeChapterId]);

  const saveChapter = useCallback(
    async (chapterId: string, html: string) => {
      await fetch(`/api/books/${bookId}/chapters`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chapterId, content: html }),
      }).catch(() => {});
    },
    [bookId]
  );

  const handleSave = async () => {
    setSaving(true);
    try {
      await fetch(`/api/books/${bookId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title }),
      });

      if (activeChapterId && editor) {
        await saveChapter(activeChapterId, editor.getHTML());
      }

      const sorted = [...chapters].sort((a, b) => a.order - b.order);
      for (const ch of sorted) {
        const html = contents[ch.id] || "";
        await saveChapter(ch.id, html);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      if (activeChapterId && editor) {
        await saveChapter(activeChapterId, editor.getHTML());
      }

      const res = await fetch(`/api/books/${bookId}/export`, {
        method: "POST",
      });

      if (!res.ok) {
        const data = await res.json();
        alert(data.error || "EPUB 내보내기에 실패했습니다.");
        return;
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${title || "ebook"}.epub`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  const switchChapter = (id: string) => {
    if (activeChapterId && editor) {
      const html = editor.getHTML();
      setContents((prev) => ({ ...prev, [activeChapterId]: html }));
      saveChapter(activeChapterId, html);
    }
    setActiveChapterId(id);
  };

  const addChapter = async (chapterTitle: string) => {
    const res = await fetch(`/api/books/${bookId}/chapters`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: chapterTitle }),
    });
    if (res.ok) {
      const { chapter } = await res.json();
      setChapters((prev) => [
        ...prev,
        { id: chapter.id, title: chapter.title, order: chapter.order },
      ]);
      setActiveChapterId(chapter.id);
    }
  };

  const deleteChapter = async (id: string) => {
    if (chapters.length <= 1) return;
    const res = await fetch(`/api/books/${bookId}/chapters`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chapterId: id }),
    });
    if (res.ok) {
      setChapters((prev) => prev.filter((ch) => ch.id !== id));
      setContents((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      if (activeChapterId === id) {
        const remaining = chapters.filter((ch) => ch.id !== id);
        setActiveChapterId(remaining[0]?.id || null);
      }
    }
  };

  const reorderChapter = async (id: string, direction: "up" | "down") => {
    const sorted = [...chapters].sort((a, b) => a.order - b.order);
    const idx = sorted.findIndex((ch) => ch.id === id);
    const swapIdx = direction === "up" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= sorted.length) return;

    const updated = [...sorted];
    const tempOrder = updated[idx].order;
    updated[idx] = { ...updated[idx], order: updated[swapIdx].order };
    updated[swapIdx] = { ...updated[swapIdx], order: tempOrder };
    setChapters(updated);

    await fetch(`/api/books/${bookId}/chapters`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        reorder: [
          { id: updated[idx].id, order: updated[idx].order },
          { id: updated[swapIdx].id, order: updated[swapIdx].order },
        ],
      }),
    }).catch(() => {});
  };

  const renameChapter = async (id: string, newTitle: string) => {
    setChapters((prev) =>
      prev.map((ch) => (ch.id === id ? { ...ch, title: newTitle } : ch))
    );
    await fetch(`/api/books/${bookId}/chapters`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chapterId: id, title: newTitle }),
    }).catch(() => {});
  };

  return (
    <div className="flex flex-col h-screen">
      <header className="flex items-center justify-between border-b px-4 h-14">
        <div className="flex items-center gap-3">
          <Link href="/library">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <Book className="h-5 w-5" />
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="h-8 w-64 font-semibold border-none shadow-none focus-visible:ring-0 text-base"
            placeholder="책 제목"
          />
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleSave} disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Save className="h-4 w-4 mr-1" />}
            저장
          </Button>
          <Button variant="outline" size="sm" onClick={handleExport} disabled={exporting}>
            {exporting ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Download className="h-4 w-4 mr-1" />}
            EPUB 내보내기
          </Button>
          <Link href={`/reader/${bookId}`}>
            <Button variant="outline" size="sm">
              <Eye className="h-4 w-4 mr-1" />
              미리보기
            </Button>
          </Link>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        <ChapterSidebar
          chapters={chapters}
          activeChapterId={activeChapterId}
          onSelectChapter={switchChapter}
          onAddChapter={addChapter}
          onDeleteChapter={deleteChapter}
          onReorderChapter={reorderChapter}
          onRenameChapter={renameChapter}
        />

        <div className="flex-1 flex flex-col overflow-hidden">
          <EditorToolbar editor={editor} bookId={bookId} />
          <div className="flex-1 overflow-y-auto p-8">
            <div className="max-w-3xl mx-auto prose prose-sm">
              <EditorContent editor={editor} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
