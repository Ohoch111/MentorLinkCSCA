import Link from "next/link";
import { redirect } from "next/navigation";
import { ru } from "@/lib/i18n/ru";
import { requireMentor } from "@/lib/mentor";
import { QuestionForm } from "../question-form";

export default async function NewQuestionPage() {
  let ctx;
  try {
    ctx = await requireMentor();
  } catch {
    redirect("/dashboard");
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <header className="space-y-1 border-b border-slate-200 pb-4">
        <Link
          href="/mentor/questions"
          className="text-sm text-slate-600 underline hover:text-slate-900"
        >
          ← {ru.questions.title}
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">{ru.questions.newTitle}</h1>
      </header>

      <QuestionForm userId={ctx.user.id} />
    </main>
  );
}
