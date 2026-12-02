import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { requireUser } from "@/server/auth-guard";
import { IdSchema } from "@/shared/lib/schemas";
import { UpdateRecurringTransactionSchema } from "@/features/finance/domain/finance.schema";
import {
  createServerRecurringTransactionsRepository,
  RecurringTransactionNotFoundError,
} from "@/server/db/repositories/finance.server";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, ctx: Ctx) {
  const auth = await requireUser();
  if (auth.response) return auth.response;

  const id = IdSchema.safeParse((await ctx.params).id);
  const body = await request.json().catch(() => ({}));
  const parsed = UpdateRecurringTransactionSchema.safeParse(body);
  if (!id.success || !parsed.success) {
    return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });
  }

  try {
    return NextResponse.json(
      await createServerRecurringTransactionsRepository(auth.userId).update(id.data, parsed.data)
    );
  } catch (error) {
    if (error instanceof RecurringTransactionNotFoundError) {
      return NextResponse.json({ error: "Lançamento fixo não encontrado" }, { status: 404 });
    }
    if (error instanceof ZodError) {
      return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });
    }
    throw error;
  }
}

export async function DELETE(_request: Request, ctx: Ctx) {
  const auth = await requireUser();
  if (auth.response) return auth.response;

  const id = IdSchema.safeParse((await ctx.params).id);
  if (!id.success) return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });

  await createServerRecurringTransactionsRepository(auth.userId).remove(id.data);
  return new NextResponse(null, { status: 204 });
}
