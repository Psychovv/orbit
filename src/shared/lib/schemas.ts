import { z } from "zod";

export const DateKeySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida (YYYY-MM-DD)");
export const TimeSchema = z.string().regex(/^\d{2}:\d{2}$/, "Horário inválido (HH:MM)");

/** Ids gerados pelo app são UUIDs; o teto só barra valores enormes vindos de backup ou restore. */
export const IdSchema = z.string().min(1).max(100);
/** Cor de categoria/hábito (os presets são hex). */
export const ColorSchema = z.string().min(1).max(32);
/** Ícone de categoria: um emoji (emojis compostos ocupam vários caracteres). */
export const IconSchema = z.string().min(1).max(16);
