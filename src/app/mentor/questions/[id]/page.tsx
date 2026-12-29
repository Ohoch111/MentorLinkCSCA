import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { QuestionCard } from "@/components/QuestionCard";
import { ru } from "@/lib/i18n/ru";
import { requireMentor, type OptionKey, type QuestionAnswerRow, type QuestionRow } from "@/lib/mentor";
import { duplicateQuestion } from "../actions";
import { QuestionForm } from "../question-form";

export default async function QuestionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  let ctx;
  try {
    ctx = await requireMentor();
  } catch {
    redirect("/dashboard");
  }
  const { supabase, user, role } = ctx;
  const { id } = await params;

  const { data: qData } = await supabase
    .from("questions")
    .select("*")
    .eq("id", id)
    .single();

  if (!qData) notFound();
  const question = qData as QuestionRow;

  const { data: aData } = await supabase
    .from("question_answers")
    .select("question_id, correct_option, explanation_en, explanation_image_url")
    .eq("question_id", id)
    .single();
  const answer = aData as QuestionAnswerRow | null;

  const canEdit = role === "owner" || question.author_id === user.id;

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:py-8">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E4E4E7] pb-4">
        <div className="space-y-1">
          <Link
            href="/mentor/questions"
            className="ml-focus rounded text-sm font-medium text-[#1A3270] hover:underline"
          >
            ← {ru.questions.title}
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-[#111827]">
            {canEdit ? ru.questions.editTitle : ru.questions.viewTitle}
          </h1>
        </div>

        {!canEdit && (
          <form action={duplicateQuestion}>
            <input type="hidden" name="id" value={question.id} />
            <button
              type="submit"
              className="ml-btn-primary min-h-10 rounded-lg px-4 py-2 text-sm font-medium"
            >
              {ru.questions.duplicateButton}
            </button>
          </form>
        )}
      </header>

      {canEdit ? (
        <QuestionForm
          userId={user.id}
          initial={{
            id: question.id,
            subject: question.subject,
            topic: question.topic,
            difficulty: question.difficulty,
            prompt_en: question.prompt_en,
            image_url: question.image_url,
            option_a: question.option_a,
            option_b: question.option_b,
            option_c: question.option_c,
            option_d: question.option_d,
            correct_option: (answer?.correct_option ?? "A") as OptionKey,
            explanation_en: answer?.explanation_en ?? "",
          }}
        />
      ) : (
        <div className="space-y-4">
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
            {ru.questions.readOnlyHint}
          </p>
          <QuestionCard
            subject={question.subject}
            topic={question.topic}
            difficulty={question.difficulty}
            prompt={question.prompt_en}
            imageUrl={question.image_url}
            options={{
              A: question.option_a,
              B: question.option_b,
              C: question.option_c,
              D: question.option_d,
            }}
            correctOption={(answer?.correct_option ?? null) as OptionKey | null}
            explanation={answer?.explanation_en ?? null}
          />
        </div>
      )}
    </main>
  );
}
