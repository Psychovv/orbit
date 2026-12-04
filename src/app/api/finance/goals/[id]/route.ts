import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { requireUser } from "@/server/auth-guard";
import { IdSchema } from "@/shared/lib/schemas";
import { UpdateSavingsGoalSchema } from "@/features/finance/domain/goals";
import {
  createServerSavingsGoalsRepository,
  SavingsGoalNotFoundError,
} from "@/server/db/repositories/goals.server";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, ctx: Ctx) {
  const auth = await requireUser();
  if (auth.response) return auth.response;

  const id = IdSchema.safeParse((await ctx.params).id);
  const body = await request.json().catch(() => ({}));
  const parsed = UpdateSavingsGoalSchema.safeParse(body);
  if (!id.success || !parsed.success) {
    return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });
  }

  try {
    return NextResponse.json(await createServerSavingsGoalsRepository(auth.userId).update(id.data, parsed.data));
  } catch (error) {
    if (error instanceof SavingsGoalNotFoundError) {
      return NextResponse.json({ error: "Meta não encontrada" }, { status: 404 });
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

  await createServerSavingsGoalsRepository(auth.userId).remove(id.data);
  return new NextResponse(null, { status: 204 });
}
