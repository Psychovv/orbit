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
  /** Lançamento fixo que gerou esta transação. */
  recurringId: IdSchema.optional(),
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

export const YearMonthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "Mês inválido (YYYY-MM)");

/** Lançamento fixo (aluguel, salário, assinatura): um modelo que vira transação uma vez por mês. */
export const RecurringTransactionSchema = z
  .object({
    id: IdSchema,
    description: z.string().trim().min(1).max(200),
    amountCents: z.number().int().positive(),
    type: TransactionTypeSchema,
    categoryId: IdSchema.nullable(),
    paymentMethod: PaymentMethodSchema,
    /** Dia do vencimento. Em meses mais curtos cai no último dia (31 → 28/29/30). */
    dayOfMonth: z.number().int().min(1).max(31),
    /** Primeiro mês em que o lançamento vale. */
    startMonth: YearMonthSchema,
    /** Último mês (inclusive). Ausente = sem fim. */
    endMonth: YearMonthSchema.optional(),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
  })
  .refine((r) => !r.endMonth || r.endMonth >= r.startMonth, {
    message: "O mês final não pode ser antes do inicial",
    path: ["endMonth"],
  });
export type RecurringTransaction = z.infer<typeof RecurringTransactionSchema>;

const RecurringFieldsSchema = z.object({
  description: z.string().trim().min(1).max(200),
  amountCents: z.number().int().positive(),
  type: TransactionTypeSchema,
  categoryId: IdSchema.nullable(),
  paymentMethod: PaymentMethodSchema,
  dayOfMonth: z.number().int().min(1).max(31),
  startMonth: YearMonthSchema,
  endMonth: YearMonthSchema.optional(),
});

export const CreateRecurringTransactionSchema = RecurringFieldsSchema.refine(
  (r) => !r.endMonth || r.endMonth >= r.startMonth,
  { message: "O mês final não pode ser antes do inicial", path: ["endMonth"] }
);
export type CreateRecurringTransactionInput = z.infer<typeof CreateRecurringTransactionSchema>;

export const UpdateRecurringTransactionSchema = RecurringFieldsSchema.partial().extend({
  /** `null` remove o mês final (volta a ser sem fim). */
  endMonth: YearMonthSchema.nullable().optional(),
});
export type UpdateRecurringTransactionInput = z.infer<typeof UpdateRecurringTransactionSchema>;
