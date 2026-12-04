import { NextResponse } from "next/server";
import { requireUser } from "@/server/auth-guard";
import { CreateSavingsGoalSchema } from "@/features/finance/domain/goals";
import { createServerSavingsGoalsRepository } from "@/server/db/repositories/goals.server";

export async function GET() {
  const auth = await requireUser();
  if (auth.response) return auth.response;

  return NextResponse.json(await createServerSavingsGoalsRepository(auth.userId).list());
}

export async function POST(request: Request) {
  const auth = await requireUser();
  if (auth.response) return auth.response;

  const body = await request.json().catch(() => ({}));
  const parsed = CreateSavingsGoalSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Dados inválidos" }, { status: 400 });
  }

  return NextResponse.json(await createServerSavingsGoalsRepository(auth.userId).create(parsed.data));
}
