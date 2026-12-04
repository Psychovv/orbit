import { describe, expect, it } from "vitest";
import {
  addChecklistItem,
  checklistProgress,
  moveChecklistItem,
  removeChecklistItem,
  renameChecklistItem,
  resetChecklist,
  toggleChecklistItem,
} from "./checklist";
import { ChecklistSchema } from "./task.schema";

const items = [
  { id: "a", text: "Passaporte", done: true },
  { id: "b", text: "Seguro viagem", done: false },
  { id: "c", text: "Câmbio", done: false },
];

describe("checklist", () => {
  it("progresso conta os feitos e some sem itens", () => {
    expect(checklistProgress(items)).toEqual({ done: 1, total: 3 });
    expect(checklistProgress([])).toBeNull();
    expect(checklistProgress(undefined)).toBeNull();
  });

  it("adiciona com texto limpo e ignora vazio", () => {
    const next = addChecklistItem(undefined, "  Malas  ");
    expect(next).toHaveLength(1);
    expect(next[0]).toMatchObject({ text: "Malas", done: false });
    expect(addChecklistItem(items, "   ")).toBe(items);
    expect(ChecklistSchema.safeParse(next).success).toBe(true);
  });

  it("marca, renomeia e remove", () => {
    expect(toggleChecklistItem(items, "b")[1].done).toBe(true);
    expect(renameChecklistItem(items, "c", " Trocar euros ")[2].text).toBe("Trocar euros");
    expect(renameChecklistItem(items, "c", "  ").map((i) => i.id)).toEqual(["a", "b"]);
    expect(removeChecklistItem(items, "a").map((i) => i.id)).toEqual(["b", "c"]);
  });

  it("move dentro dos limites", () => {
    expect(moveChecklistItem(items, "b", -1).map((i) => i.id)).toEqual(["b", "a", "c"]);
    expect(moveChecklistItem(items, "c", 1)).toBe(items);
    expect(moveChecklistItem(items, "a", -1)).toBe(items);
  });

  it("reinicia para a próxima ocorrência", () => {
    const reset = resetChecklist(items)!;
    expect(reset.map((i) => i.text)).toEqual(["Passaporte", "Seguro viagem", "Câmbio"]);
    expect(reset.every((i) => !i.done)).toBe(true);
    expect(reset.some((i) => items.some((o) => o.id === i.id))).toBe(false);
    expect(resetChecklist([])).toBeUndefined();
  });
});
