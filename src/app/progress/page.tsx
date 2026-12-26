import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { MathText } from "@/components/MathText";
import { ru } from "@/lib/i18n/ru";
import { aggregateTopics, formatDate, formatDuration } from "@/lib/analytics";
import type { OptionKey, SubjectType } from "@/lib/mentor-types";

interface FinishedAttemptRow {
  id: string;
  mock_id: string;
  status: "submitted" | "expired";
  started_at: string;
  submitted_at: string | null;
  time_spent_sec: number | null;
  total_questions: number;
  correct_count: number | null;
  score: number | null;
  mocks: { title: string; subject: SubjectType } | null;
}

interface AnswerWithQuestionRow {
  attempt_id: string;
  question_id: string;
  selected_option: OptionKey | null;
  is_correct: boolean | null;
  correct_option_snapshot: OptionKey | null;
  topic_snapshot: string | null;
  questions: { prompt_en: string; subject: SubjectType } | null;
}

const MAX_MISTAKES = 50;

export default async function ProgressPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: attemptsRaw } = await supabase
    .from("attempts")
    .select(
      "id, mock_id, status, started_at, submitted_at, time_spent_sec, total_questions, correct_count, score, mocks(title, subject)"
    )
    .eq("user_id", user.id)
    .in("status", ["submitted", "expired"])
    .order("submitted_at", { ascending: false });

  const attempts = (attemptsRaw ?? []) as unknown as FinishedAttemptRow[];
  const attemptIds = attempts.map((a) => a.id);
  const attemptMap = new Map(attempts.map((a) => [a.id, a]));

  let answers: AnswerWithQuestionRow[] = [];
  if (attemptIds.length > 0) {
    const { data: answersRaw } = await supabase
      .from("attempt_answers")
      .select(
        "attempt_id, question_id, selected_option, is_correct, correct_option_snapshot, topic_snapshot, questions(prompt_en, subject)"
      )
      .in("attempt_id", attemptIds);
    answers = (answersRaw ?? []) as unknown as AnswerWithQuestionRow[];
  }

  const topicStats = aggregateTopics(answers);

  const mistakes = answers
    .filter((row) => row.is_correct !== true)
    .sort((a, b) => {
      const aDate = attemptMap.get(a.attempt_id)?.submitted_at ?? "";
      const bDate = attemptMap.get(b.attempt_id)?.submitted_at ?? "";
      return bDate.localeCompare(aDate);
    });
  const shownMistakes = mistakes.slice(0, MAX_MISTAKES);

  return (
    <main className="mx-auto max-w-4xl space-y-8 px-4 py-6 sm:py-8">
      <header className="space-y-2 border-b border-slate-200 pb-4">
        <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
          <Link href="/dashboard" className="underline hover:text-slate-900">
            {ru.exam.backToDashboard}
          </Link>
        </div>
        <h1 className="text-2xl font-bold tracking-tight">
          {ru.progress.title}
        </h1>
        <p className="text-sm text-slate-600">{ru.progress.subtitle}</p>
      </header>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">
          {ru.progress.topicsTitle}
        </h2>
        {topicStats.length === 0 ? (
          <p className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-center text-sm text-slate-600">
            {ru.progress.noTopics}
          </p>
        ) : (
          <div className="space-y-2">
            {topicStats.map((item) => (
              <div
                key={item.topic}
                className="space-y-1.5 rounded-xl border border-slate-200 bg-white p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="min-w-0 break-words font-medium text-slate-900">
                    {item.topic}
                  </span>
                  <span className="text-slate-600">
                    <span className="font-semibold text-slate-900">
                      {item.accuracy}%
                    </span>{" "}
                    · {item.correct}/{item.total}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${
                      item.accuracy >= 80
                        ? "bg-emerald-500"
                        : item.accuracy >= 50
                        ? "bg-amber-500"
                        : "bg-rose-500"
                    }`}
                    style={{ width: `${item.accuracy}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">
          {ru.progress.attemptsTitle}
        </h2>
        {attempts.length === 0 ? (
          <p className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-center text-sm text-slate-600">
            {ru.progress.noAttempts}
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-medium">{ru.progress.mockCol}</th>
                  <th className="px-4 py-3 font-medium">{ru.progress.dateCol}</th>
                  <th className="px-4 py-3 font-medium">{ru.progress.statusCol}</th>
                  <th className="px-4 py-3 font-medium">
                    {ru.progress.scoreCol}{" "}
                    <span className="font-normal text-slate-400">
                      ({ru.approxScoreLabel})
                    </span>
                  </th>
                  <th className="px-4 py-3 font-medium">{ru.progress.timeCol}</th>
                  <th className="px-4 py-3 font-medium" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {attempts.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {a.mocks?.title ?? "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                      {formatDate(a.submitted_at ?? a.started_at)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          a.status === "expired"
                            ? "bg-amber-50 text-amber-800"
                            : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {ru.attemptStatus[a.status]}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-900">
                      <span className="font-semibold">{a.score ?? 0}%</span>{" "}
                      <span className="text-xs text-slate-500">
                        ({a.correct_count ?? 0}/{a.total_questions})
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                      {formatDuration(a.time_spent_sec)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <Link
                        href={`/attempts/${a.id}`}
                        className="font-medium text-slate-900 underline hover:text-slate-700"
                      >
                        {ru.progress.openReview}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold text-slate-900">
            {ru.progress.mistakesTitle} ({mistakes.length})
          </h2>
          {mistakes.length > MAX_MISTAKES && (
            <p className="text-xs text-slate-500">
              {ru.progress.mistakesLimitHint}
            </p>
          )}
        </div>

        {shownMistakes.length === 0 ? (
          <p className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-center text-sm text-slate-600">
            {ru.progress.noMistakes}
          </p>
        ) : (
          <div className="space-y-3">
            {shownMistakes.map((m) => {
              const attempt = attemptMap.get(m.attempt_id);
              return (
                <article
                  key={`${m.attempt_id}-${m.question_id}`}
                  className="min-w-0 space-y-2 rounded-xl border border-slate-200 bg-white p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      {m.questions?.subject && (
                        <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-medium text-slate-700">
                          {ru.subjects[m.questions.subject]}
                        </span>
                      )}
                      {m.topic_snapshot && (
                        <span className="max-w-full break-words rounded-full border border-slate-200 px-2.5 py-0.5 text-slate-600">
                          {m.topic_snapshot}
                        </span>
                      )}
                      <span className="text-slate-500">
                        {attempt?.mocks?.title ?? "—"} ·{" "}
                        {formatDate(attempt?.submitted_at ?? attempt?.started_at ?? null)}
                      </span>
                    </div>
                    <Link
                      href={`/attempts/${m.attempt_id}?filter=wrong`}
                      className="font-medium text-slate-900 underline hover:text-slate-700"
                    >
                      {ru.progress.openReview}
                    </Link>
                  </div>

                  <div className="text-sm text-slate-900">
                    {m.questions?.prompt_en ? (
                      <MathText text={m.questions.prompt_en} />
                    ) : (
                      <span className="italic text-slate-500">
                        {ru.progress.deletedQuestionHint}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-3 text-xs">
                    <span className="rounded-md bg-rose-50 px-2 py-1 text-rose-800">
                      {ru.progress.yourAnswerLabel}:{" "}
                      <strong>
                        {m.selected_option ?? ru.progress.unansweredLabel}
                      </strong>
                    </span>
                    <span className="rounded-md bg-emerald-50 px-2 py-1 text-emerald-800">
                      {ru.progress.correctAnswerLabel}:{" "}
                      <strong>{m.correct_option_snapshot ?? "—"}</strong>
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}
