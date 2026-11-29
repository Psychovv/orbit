import { z } from "zod";
import { DateKeySchema, TimeSchema, ColorSchema, IconSchema, IdSchema } from "@/shared/lib/schemas";

export const PrioritySchema = z.enum(["baixa", "media", "alta"]);
export type Priority = z.infer<typeof PrioritySchema>;

export const TaskCategorySchema = z.object({
  id: IdSchema,
  name: z.string().trim().min(1).max(60),
  color: ColorSchema,
  icon: IconSchema,
});
export type TaskCategory = z.infer<typeof TaskCategorySchema>;

export const CreateTaskCategorySchema = TaskCategorySchema.omit({ id: true });
export type CreateTaskCategoryInput = z.infer<typeof CreateTaskCategorySchema>;

export const UpdateTaskCategorySchema = CreateTaskCategorySchema.partial();
export type UpdateTaskCategoryInput = z.infer<typeof UpdateTaskCategorySchema>;

export const TaskSchema = z.object({
  id: IdSchema,
  title: z.string().trim().min(1).max(200),
  description: z.string().max(2000).optional(),
  date: DateKeySchema,
  time: TimeSchema.optional(),
  categoryId: IdSchema.nullable(),
  priority: PrioritySchema,
  completedAt: z.iso.datetime().nullable(),
  focusSeconds: z.number().int().nonnegative().default(0),
  focusStartedAt: z.iso.datetime().nullable().default(null),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type Task = z.infer<typeof TaskSchema>;

export const CreateTaskSchema = TaskSchema.pick({
  title: true,
  description: true,
  date: true,
  time: true,
  categoryId: true,
  priority: true,
});
export type CreateTaskInput = z.infer<typeof CreateTaskSchema>;

export const UpdateTaskSchema = CreateTaskSchema.partial().extend({
  description: z.string().max(2000).nullable().optional(),
  time: TimeSchema.nullable().optional(),
  completedAt: z.iso.datetime().nullable().optional(),
  focusSeconds: z.number().int().nonnegative().optional(),
  focusStartedAt: z.iso.datetime().nullable().optional(),
});
export type UpdateTaskInput = z.infer<typeof UpdateTaskSchema>;
