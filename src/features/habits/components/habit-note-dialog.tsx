"use client";

import { useState } from "react";
import { Dialog } from "@/shared/ui/dialog";
import { Button } from "@/shared/ui/button";
import { formatLongDate } from "@/shared/lib/date-utils";

const MAX = 2000;

interface HabitNoteDialogProps {
  isOpen: boolean;
  onClose: () => void;
  habitName: string;
  date: string;
  initialNote?: string;
  onSave: (notes: string) => void;
}

/** "Como foi hoje?": uma nota curta por hábito e dia. Texto vazio apaga. */
export function HabitNoteDialog({ isOpen, onClose, habitName, date, initialNote, onSave }: HabitNoteDialogProps) {
  return (
    <Dialog isOpen={isOpen} onClose={onClose} title={habitName} description={`Nota de ${formatLongDate(date).date}`}>
      {/* `key` reinicia o texto a cada abertura, sem efeito para sincronizar. */}
      {isOpen && <NoteForm key={`${date}-${initialNote ?? ""}`} initialNote={initialNote} onSave={onSave} onClose={onClose} />}
    </Dialog>
  );
}

function NoteForm({
  initialNote,
  onSave,
  onClose,
}: {
  initialNote?: string;
  onSave: (notes: string) => void;
  onClose: () => void;
}) {
  const [text, setText] = useState(initialNote ?? "");
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(text);
    onClose();
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <label className="sr-only" htmlFor="habit-note">Nota</label>
      <textarea
        id="habit-note"
        autoFocus
        value={text}
        maxLength={MAX}
        rows={4}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit(e);
        }}
        placeholder="Como foi hoje? Ex.: corri 5 km no parque, sem dor no joelho."
        className="w-full resize-none rounded-xl border border-zinc-200 bg-white/70 px-3.5 py-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus-visible:border-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/20 dark:border-zinc-800 dark:bg-zinc-900/40 dark:text-zinc-100"
      />
      <div className="flex items-center justify-between gap-3">
        <span className="text-[11px] text-zinc-400">{text.length}/{MAX}</span>
        <div className="flex gap-2">
          {initialNote && (
            <Button type="button" variant="ghost" onClick={() => { onSave(""); onClose(); }}>
              Apagar
            </Button>
          )}
          <Button type="submit">Salvar</Button>
        </div>
      </div>
    </form>
  );
}
