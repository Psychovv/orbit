"use client";

import { useState } from "react";
import { Check, Plus } from "lucide-react";
import { Dialog } from "@/shared/ui/dialog";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { cn } from "@/shared/lib/utils";
import type { CreateSavingsGoalInput, SavingsGoal } from "../domain/goals";
import { centsToInput, parseAmountInput } from "../domain/money";

const ICONS = ["🎯", "✈️", "🛟", "🏠", "🚗", "💻", "🎓", "💍", "🎁", "📈"];
const COLORS = ["#844DFE", "#0ea5e9", "#22c55e", "#f59e0b", "#ef4444", "#ec4899"];

interface SavingsGoalModalProps {
  isOpen: boolean;
  onClose: () => void;
  goal?: SavingsGoal | null;
  onSubmit: (input: CreateSavingsGoalInput) => void;
}

/** Criar ou editar uma meta de economia. */
export function SavingsGoalModal({ isOpen, onClose, goal, onSubmit }: SavingsGoalModalProps) {
  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={goal ? "Editar meta" : "Nova meta"}
      description="Quanto você quer juntar e, se quiser, até quando."
    >
      {isOpen && <GoalForm key={goal?.id ?? "new"} goal={goal} onSubmit={onSubmit} onClose={onClose} />}
    </Dialog>
  );
}

function GoalForm({
  goal,
  onSubmit,
  onClose,
}: {
  goal?: SavingsGoal | null;
  onSubmit: (input: CreateSavingsGoalInput) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(goal?.name ?? "");
  const [icon, setIcon] = useState(goal?.icon ?? ICONS[0]);
  const [color, setColor] = useState(goal?.color ?? COLORS[0]);
  const [target, setTarget] = useState(goal ? centsToInput(goal.targetCents) : "");
  const [saved, setSaved] = useState(goal ? centsToInput(goal.savedCents) : "");
  const [deadline, setDeadline] = useState(goal?.deadline ?? "");
  const [error, setError] = useState<string | null>(null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetCents = parseAmountInput(target);
    const savedCents = saved.trim() ? parseAmountInput(saved) : 0;
    if (!name.trim()) return setError("Dê um nome para a meta.");
    if (targetCents === null) return setError("Informe um valor de meta maior que zero.");
    if (savedCents === null) return setError("O valor já guardado não é válido.");
    onSubmit({ name: name.trim(), icon, color, targetCents, savedCents, deadline: deadline || undefined });
    onClose();
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <Input label="Nome" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder="ex: Viagem, reserva de emergência, notebook..." autoFocus />

      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Meta (R$)" inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} placeholder="6000,00" />
        <Input label="Já guardado (R$)" inputMode="decimal" value={saved} onChange={(e) => setSaved(e.target.value)} placeholder="0,00" />
      </div>

      <Input label="Prazo (opcional)" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />

      <fieldset className="space-y-2">
        <legend className="text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-300">Ícone e cor</legend>
        <div className="flex flex-wrap gap-1.5">
          {ICONS.map((i) => (
            <button
              key={i}
              type="button"
              aria-label={`Ícone ${i}`}
              aria-pressed={icon === i}
              onClick={() => setIcon(i)}
              className={cn(
                "h-9 w-9 cursor-pointer rounded-xl border text-base transition-colors",
                icon === i ? "border-brand bg-brand/10" : "border-zinc-200 hover:border-brand/40 dark:border-zinc-800"
              )}
            >
              {i}
            </button>
          ))}
        </div>
        <div className="flex gap-2 pt-1">
          {COLORS.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`Cor ${c}`}
              aria-pressed={color === c}
              onClick={() => setColor(c)}
              className={cn("h-7 w-7 cursor-pointer rounded-full ring-offset-2 ring-offset-white dark:ring-offset-[#110e20]", color === c && "ring-2 ring-zinc-900 dark:ring-white")}
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
      </fieldset>

      {error && <p className="text-sm text-rose-500">{error}</p>}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onClose}>
          Cancelar
        </Button>
        <Button type="submit">
          {goal ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {goal ? "Salvar meta" : "Criar meta"}
        </Button>
      </div>
    </form>
  );
}
