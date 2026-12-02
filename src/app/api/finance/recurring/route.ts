import { NextResponse } from "next/server";
import { requireUser } from "@/server/auth-guard";
import { CreateRecurringTransactionSchema } from "@/features/finance/domain/finance.schema";
import { createServerRecurringTransactionsRepository } from "@/server/db/repositories/finance.server";

export async function GET() {
  const auth = await requireUser();
  if (auth.response) return auth.response;

  return NextResponse.json(await createServerRecurringTransactionsRepository(auth.userId).list());
}

export async function POST(request: Request) {
  const auth = await requireUser();
  if (auth.response) return auth.response;

  const body = await request.json().catch(() => ({}));
  const parsed = CreateRecurringTransactionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });
  }

  return NextResponse.json(await createServerRecurringTransactionsRepository(auth.userId).create(parsed.data));
}
