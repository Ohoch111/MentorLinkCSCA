import Link from "next/link";
import { redirect } from "next/navigation";
import { MathText } from "@/components/MathText";
import { ru } from "@/lib/i18n/ru";
import { requireMentor, type QuestionRow } from "@/lib/mentor";
import { deleteQuestion, duplicateQuestion } from "./actions";
import { QuestionFilters } from "./question-filters";

interface QuestionsPageProps {
  searchParams: Promise<{
    subject?: string;
    topic?: string;
    difficulty?: string;
    mine?: string;
    error?: string;
  }>;
}

export default async function MentorQuestionsPage({ searchParams }: QuestionsPageProps) {
  let ctx;
  try {
    ctx = await requireMentor();
  } catch {
    redirect("/dashboard");
  }
  const { supabase, user, role } = ctx;
  const params = await searchParams;

  const subject = params.subject === "math" || params.subject === "physics" ? params.subject : "";
  const difficulty =
    params.difficulty === "easy" || params.difficulty === "medium" || params.difficulty === "hard"
      ? params.difficulty
      : "";
  const topic = (params.topic ?? "").trim();
  const mineOnly = params.mine === "1";

  let query = supabase
    .from("questions")
    .select("*")
    .eq("is_archived", false)
    .order("created_at", { ascending: false });

  if (subject) query = query.eq("subject", subject);
  if (difficulty) query = query.eq("difficulty", difficulty);
  if (topic) query = query.ilike("topic", `%${topic}%`);
  if (mineOnly) query = query.eq("author_id", user.id);

  const { data } = await query;
  const questions = (data ?? []) as QuestionRow[];

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:py-8">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E9F2] pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-sm text-[#64748B]">
            <Link href="/mentor" className="ml-focus rounded font-medium text-[#1B3573] hover:underline">
              {ru.nav.mentorPanel}
            </Link>
            <span>/</span>
            <Link href="/mentor/mocks" className="ml-focus rounded font-medium text-[#1B3573] hover:underline">
              {ru.nav.mocks}
            </Link>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">{ru.questions.title}</h1>
        </div>
        <Link
          href="/mentor/questions/new"
          className="ml-btn-primary inline-flex min-h-10 items-center rounded-lg px-4 py-2 text-sm font-medium"
        >
          {ru.questions.createButton}
        </Link>
      </header>

      {params.error && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {params.error}
        </p>
      )}

      <QuestionFilters
        subject={subject}
        topic={topic}
        difficulty={difficulty}
        mineOnly={mineOnly}
      />

      {questions.length === 0 ? (
        <p className="rounded-xl border border-[#E5E9F2] bg-white p-6 text-center text-sm text-[#64748B]">
          {ru.questions.empty}
        </p>
      ) : (
        <div className="space-y-3">
          {questions.map((q) => {
            const canEdit = role === "owner" || q.author_id === user.id;
            const isMine = q.author_id === user.id;

            return (
              <article
                key={q.id}
                className="ml-card flex flex-col gap-3 rounded-xl p-4 sm:flex-row sm:items-start sm:justify-between sm:p-5"
              >
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-md border border-[#E5E9F2] bg-[#F1F5F9] px-2 py-0.5 font-medium text-[#0F172A]">
                      {ru.subjects[q.subject]}
                    </span>
                    <span className="max-w-full break-words rounded-md border border-[#E5E9F2] px-2 py-0.5 text-[#64748B]">
                      {q.topic}
                    </span>
                    <span className="rounded-md border border-[#E5E9F2] px-2 py-0.5 text-[#64748B]">
                      {ru.difficulty[q.difficulty]}
                    </span>
                    <span
                      className={`rounded-md border px-2 py-0.5 font-medium ${
                        isMine
                          ? "border-[#CBD6EC] bg-[#EEF2FA] text-[#1B3573]"
                          : "border-[#E5E9F2] bg-[#F1F5F9] text-[#64748B]"
                      }`}
                    >
                      {isMine ? ru.questions.mineBadge : ru.questions.otherAuthorBadge}
                    </span>
                  </div>
                  <div className="line-clamp-3 text-[15px] leading-relaxed text-[#0F172A]">
                    <MathText text={q.prompt_en} />
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2 text-sm">
                  <Link
                    href={`/mentor/questions/${q.id}`}
                    className="ml-btn-secondary inline-flex min-h-9 items-center rounded-lg px-3 py-1.5 font-medium"
                  >
                    {canEdit ? ru.buttons.edit : ru.questions.viewTitle}
                  </Link>

                  {!isMine && (
                    <form action={duplicateQuestion}>
                      <input type="hidden" name="id" value={q.id} />
                      <button
                        type="submit"
                        className="ml-btn-secondary min-h-9 rounded-lg px-3 py-1.5 font-medium"
                      >
                        {ru.buttons.duplicate}
                      </button>
                    </form>
                  )}

                  {canEdit && (
                    <form action={deleteQuestion}>
                      <input type="hidden" name="id" value={q.id} />
                      <button
                        type="submit"
                        className="ml-focus min-h-9 rounded-lg border border-red-200 bg-white px-3 py-1.5 font-medium text-red-700 hover:bg-red-50"
                      >
                        {ru.buttons.delete}
                      </button>
                    </form>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
