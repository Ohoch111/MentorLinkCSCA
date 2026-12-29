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
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:py-8">
      <header className="space-y-1 border-b border-[#E4E4E7] pb-4">
        <Link
          href="/mentor/mocks"
          className="ml-focus rounded text-sm font-medium text-[#1A3270] hover:underline"
        >
          ← {ru.mocks.title}
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">{ru.mocks.newTitle}</h1>
      </header>

      <MockForm questions={questions} />
    </main>
  );
}
