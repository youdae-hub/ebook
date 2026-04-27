"use client";

import { useState } from "react";
import {
  Plus,
  GripVertical,
  Trash2,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export interface ChapterItem {
  id: string;
  title: string;
  order: number;
}

interface ChapterSidebarProps {
  chapters: ChapterItem[];
  activeChapterId: string | null;
  onSelectChapter: (id: string) => void;
  onAddChapter: (title: string) => void;
  onDeleteChapter: (id: string) => void;
  onReorderChapter: (id: string, direction: "up" | "down") => void;
  onRenameChapter: (id: string, title: string) => void;
}

export default function ChapterSidebar({
  chapters,
  activeChapterId,
  onSelectChapter,
  onAddChapter,
  onDeleteChapter,
  onReorderChapter,
  onRenameChapter,
}: ChapterSidebarProps) {
  const [newTitle, setNewTitle] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");

  const handleAdd = () => {
    const title = newTitle.trim() || `챕터 ${chapters.length + 1}`;
    onAddChapter(title);
    setNewTitle("");
  };

  const startRename = (chapter: ChapterItem) => {
    setEditingId(chapter.id);
    setEditTitle(chapter.title);
  };

  const finishRename = () => {
    if (editingId && editTitle.trim()) {
      onRenameChapter(editingId, editTitle.trim());
    }
    setEditingId(null);
  };

  const sorted = [...chapters].sort((a, b) => a.order - b.order);

  return (
    <div className="w-64 border-r flex flex-col h-full bg-muted/30">
      <div className="p-3 border-b font-semibold text-sm">목차</div>

      <div className="flex-1 overflow-y-auto">
        {sorted.map((ch, idx) => (
          <div
            key={ch.id}
            className={`group flex items-center gap-1 px-2 py-1.5 text-sm cursor-pointer hover:bg-accent ${
              ch.id === activeChapterId ? "bg-accent" : ""
            }`}
            onClick={() => onSelectChapter(ch.id)}
          >
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                className="p-0.5 hover:bg-background rounded disabled:opacity-30"
                onClick={(e) => {
                  e.stopPropagation();
                  onReorderChapter(ch.id, "up");
                }}
                disabled={idx === 0}
              >
                <GripVertical className="h-3 w-3" />
              </button>
            </div>

            <ChevronRight className="h-3 w-3 shrink-0 text-muted-foreground" />

            {editingId === ch.id ? (
              <input
                className="flex-1 bg-background border rounded px-1 py-0.5 text-sm"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                onBlur={finishRename}
                onKeyDown={(e) => {
                  if (e.key === "Enter") finishRename();
                  if (e.key === "Escape") setEditingId(null);
                }}
                onClick={(e) => e.stopPropagation()}
                autoFocus
              />
            ) : (
              <span
                className="flex-1 truncate"
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  startRename(ch);
                }}
              >
                {ch.title}
              </span>
            )}

            <button
              className="p-0.5 hover:bg-destructive/10 rounded opacity-0 group-hover:opacity-100 transition-opacity"
              onClick={(e) => {
                e.stopPropagation();
                if (chapters.length > 1) onDeleteChapter(ch.id);
              }}
              title="챕터 삭제"
            >
              <Trash2 className="h-3 w-3 text-destructive" />
            </button>
          </div>
        ))}
      </div>

      <div className="p-2 border-t flex gap-1">
        <Input
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="새 챕터 이름"
          className="h-8 text-sm"
          onKeyDown={(e) => {
            if (e.key === "Enter") handleAdd();
          }}
        />
        <Button size="icon" className="h-8 w-8 shrink-0" onClick={handleAdd}>
          <Plus className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
