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
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:py-8">
      <header className="space-y-1 border-b border-[#E4E4E7] pb-4">
        <Link
          href="/mentor/questions"
          className="ml-focus rounded text-sm font-medium text-[#1A3270] hover:underline"
        >
          ← {ru.questions.title}
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">{ru.questions.newTitle}</h1>
      </header>

      <QuestionForm userId={ctx.user.id} />
    </main>
  );
}
