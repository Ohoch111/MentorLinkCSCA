import Link from "next/link";
import { redirect } from "next/navigation";
import { MathText } from "@/components/MathText";
import { ru } from "@/lib/i18n/ru";
import { requireMentor, type QuestionRow } from "@/lib/mentor";
import { getTopicGroupsForSubject, getTopicsForSubject } from "@/lib/mentor-types";
import { deleteQuestion, duplicateQuestion } from "./actions";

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
  const topicGroups = getTopicGroupsForSubject(subject);
  const knownTopics = getTopicsForSubject(subject);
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
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
            <Link href="/mentor" className="underline hover:text-slate-900">
              {ru.nav.mentorPanel}
            </Link>
            <span>/</span>
            <Link href="/mentor/mocks" className="underline hover:text-slate-900">
              {ru.nav.mocks}
            </Link>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">{ru.questions.title}</h1>
        </div>
        <Link
          href="/mentor/questions/new"
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          {ru.questions.createButton}
        </Link>
      </header>

      {params.error && (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {params.error}
        </p>
      )}

      <form
        method="get"
        className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-5"
      >
        <select
          name="subject"
          defaultValue={subject}
          className="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">{ru.questions.filterAllSubjects}</option>
          <option value="math">{ru.subjects.math}</option>
          <option value="physics">{ru.subjects.physics}</option>
        </select>

        <select
          name="topic"
          defaultValue={topic}
          className="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">{ru.questions.filterAllTopics}</option>
          {topic && !knownTopics.includes(topic) && (
            <option value={topic}>{topic}</option>
          )}
          {topicGroups.map((group) => (
            <optgroup key={group.label} label={group.label}>
              {group.topics.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </optgroup>
          ))}
        </select>

        <select
          name="difficulty"
          defaultValue={difficulty}
          className="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">{ru.questions.filterAllDifficulties}</option>
          <option value="easy">{ru.difficulty.easy}</option>
          <option value="medium">{ru.difficulty.medium}</option>
          <option value="hard">{ru.difficulty.hard}</option>
        </select>

        <select
          name="mine"
          defaultValue={mineOnly ? "1" : ""}
          className="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="">{ru.questions.filterScopeAll}</option>
          <option value="1">{ru.questions.filterScopeMine}</option>
        </select>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="submit"
            className="flex-1 rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            {ru.questions.applyFilters}
          </button>
          <Link
            href="/mentor/questions"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
          >
            {ru.questions.resetFilters}
          </Link>
        </div>
      </form>

      {questions.length === 0 ? (
        <p className="rounded-xl border border-slate-200 p-6 text-center text-sm text-slate-600">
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
                className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-medium text-slate-700">
                      {ru.subjects[q.subject]}
                    </span>
                    <span className="max-w-full break-words rounded-full border border-slate-200 px-2.5 py-0.5 text-slate-600">
                      {q.topic}
                    </span>
                    <span className="rounded-full border border-slate-200 px-2.5 py-0.5 text-slate-600">
                      {ru.difficulty[q.difficulty]}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-medium ${
                        isMine
                          ? "bg-blue-50 text-blue-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {isMine ? ru.questions.mineBadge : ru.questions.otherAuthorBadge}
                    </span>
                  </div>
                  <div className="line-clamp-3 text-sm text-slate-900">
                    <MathText text={q.prompt_en} />
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2 text-sm">
                  <Link
                    href={`/mentor/questions/${q.id}`}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 hover:bg-slate-50"
                  >
                    {canEdit ? ru.buttons.edit : ru.questions.viewTitle}
                  </Link>

                  {!isMine && (
                    <form action={duplicateQuestion}>
                      <input type="hidden" name="id" value={q.id} />
                      <button
                        type="submit"
                        className="rounded-lg border border-slate-300 px-3 py-1.5 hover:bg-slate-50"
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
                        className="rounded-lg border border-rose-200 px-3 py-1.5 text-rose-700 hover:bg-rose-50"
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
