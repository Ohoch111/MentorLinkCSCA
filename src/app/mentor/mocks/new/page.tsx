import Link from "next/link";
import { redirect } from "next/navigation";
import { ru } from "@/lib/i18n/ru";
import { requireMentor } from "@/lib/mentor";
import { MockForm, type SelectableQuestion } from "../mock-form";

export default async function NewMockPage() {
  let ctx;
  try {
    ctx = await requireMentor();
  } catch {
    redirect("/dashboard");
  }

  const { data } = await ctx.supabase
    .from("questions")
    .select("id, subject, topic, difficulty, prompt_en")
    .eq("is_archived", false)
    .order("created_at", { ascending: false });

  const questions = (data ?? []) as SelectableQuestion[];

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-8">
      <header className="space-y-1 border-b border-slate-200 pb-4">
        <Link
          href="/mentor/mocks"
          className="text-sm text-slate-600 underline hover:text-slate-900"
        >
          ← {ru.mocks.title}
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">{ru.mocks.newTitle}</h1>
      </header>

      <MockForm questions={questions} />
    </main>
  );
}
