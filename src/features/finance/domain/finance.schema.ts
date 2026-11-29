import { z } from "zod";
import { DateKeySchema, ColorSchema, IconSchema, IdSchema } from "@/shared/lib/schemas";

export const TransactionTypeSchema = z.enum(["income", "expense"]);
export type TransactionType = z.infer<typeof TransactionTypeSchema>;

export const PaymentMethodSchema = z.enum(["pix", "cartao", "dinheiro", "boleto", "transferencia"]);
export type PaymentMethod = z.infer<typeof PaymentMethodSchema>;

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  pix: "PIX",
  cartao: "Cartão",
  boleto: "Boleto",
  transferencia: "Transferência",
  dinheiro: "Dinheiro",
};

export const FinanceCategorySchema = z.object({
  id: IdSchema,
  name: z.string().trim().min(1).max(60),
  type: TransactionTypeSchema,
  color: ColorSchema,
  icon: IconSchema,
  monthlyBudgetCents: z.number().int().positive().optional(),
});
export type FinanceCategory = z.infer<typeof FinanceCategorySchema>;

export const CreateFinanceCategorySchema = FinanceCategorySchema.omit({ id: true });
export type CreateFinanceCategoryInput = z.infer<typeof CreateFinanceCategorySchema>;

export const UpdateFinanceCategorySchema = CreateFinanceCategorySchema.partial().extend({
  monthlyBudgetCents: z.number().int().positive().nullable().optional(),
});
export type UpdateFinanceCategoryInput = z.infer<typeof UpdateFinanceCategorySchema>;

export const TransactionSchema = z.object({
  id: IdSchema,
  description: z.string().trim().min(1).max(200),
  amountCents: z.number().int().positive(),
  type: TransactionTypeSchema,
  categoryId: IdSchema.nullable(),
  date: DateKeySchema,
  paymentMethod: PaymentMethodSchema,
  notes: z.string().max(2000).optional(),
  /** Presente só em lançamentos importados do banco (id da transação na Pluggy). */
  externalId: z.string().min(1).max(100).optional(),
  institution: z.string().min(1).max(60).optional(),
  /** Ausente ou true conta no saldo de planejamento. False marca pagamento de fatura. */
  countsInBalance: z.boolean().optional(),
  /** Compra de cartão ainda não postada na fatura fechada. */
  pending: z.boolean().optional(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type Transaction = z.infer<typeof TransactionSchema>;

export const CreateTransactionSchema = TransactionSchema.omit({
  id: true,
  externalId: true,
  institution: true,
  countsInBalance: true,
  pending: true,
  createdAt: true,
  updatedAt: true,
});
export type CreateTransactionInput = z.infer<typeof CreateTransactionSchema>;

export const UpdateTransactionSchema = CreateTransactionSchema.partial().extend({
  notes: z.string().max(2000).nullable().optional(),
});
export type UpdateTransactionInput = z.infer<typeof UpdateTransactionSchema>;
