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
  attempt_answers: AnswerWithQuestionRow[];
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
      "id, mock_id, status, started_at, submitted_at, time_spent_sec, total_questions, correct_count, score, mocks(title, subject), attempt_answers(attempt_id, question_id, selected_option, is_correct, correct_option_snapshot, topic_snapshot, questions(prompt_en, subject))"
    )
    .eq("user_id", user.id)
    .in("status", ["submitted", "expired"])
    .order("submitted_at", { ascending: false });

  const attempts = (attemptsRaw ?? []) as unknown as FinishedAttemptRow[];
  const attemptMap = new Map(attempts.map((a) => [a.id, a]));
  const answers = attempts.flatMap((a) => a.attempt_answers ?? []);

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
      <header className="space-y-2 border-b border-[#E4E4E7] pb-4">
        <div className="flex flex-wrap items-center gap-3 text-sm text-[#52525B]">
          <Link href="/dashboard" className="ml-focus rounded font-medium text-[#1A3270] hover:underline">
            {ru.exam.backToDashboard}
          </Link>
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">
          {ru.progress.title}
        </h1>
        <p className="text-sm text-[#52525B]">{ru.progress.subtitle}</p>
      </header>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight text-[#111827]">
          {ru.progress.topicsTitle}
        </h2>
        {topicStats.length === 0 ? (
          <p className="rounded-xl border border-[#E4E4E7] bg-white p-5 text-center text-sm text-[#52525B]">
            {ru.progress.noTopics}
          </p>
        ) : (
          <div className="space-y-2">
            {topicStats.map((item) => (
              <div
                key={item.topic}
                className="ml-card space-y-2 rounded-xl p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="min-w-0 break-words font-medium text-[#111827]">
                    {item.topic}
                  </span>
                  <span className="text-[#52525B]">
                    <span className="font-semibold text-[#1A3270]">
                      {item.accuracy}%
                    </span>{" "}
                    · {item.correct}/{item.total}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#F4F4F5]">
                  <div
                    className={`h-full rounded-full ${
                      item.accuracy >= 80
                        ? "bg-emerald-600"
                        : item.accuracy >= 50
                        ? "bg-amber-500"
                        : "bg-red-600"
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
        <h2 className="text-lg font-semibold tracking-tight text-[#111827]">
          {ru.progress.attemptsTitle}
        </h2>
        {attempts.length === 0 ? (
          <p className="rounded-xl border border-[#E4E4E7] bg-white p-5 text-center text-sm text-[#52525B]">
            {ru.progress.noAttempts}
          </p>
        ) : (
          <div className="ml-card overflow-x-auto rounded-xl">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-xs text-[#52525B]">
                <tr>
                  <th className="px-4 py-3 font-medium">{ru.progress.mockCol}</th>
                  <th className="px-4 py-3 font-medium">{ru.progress.dateCol}</th>
                  <th className="px-4 py-3 font-medium">{ru.progress.statusCol}</th>
                  <th className="px-4 py-3 font-medium">
                    {ru.progress.scoreCol}{" "}
                    <span className="font-normal text-[#71717A]">
                      ({ru.approxScoreLabel})
                    </span>
                  </th>
                  <th className="px-4 py-3 font-medium">{ru.progress.timeCol}</th>
                  <th className="px-4 py-3 font-medium" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4F4F5]">
                {attempts.map((a) => (
                  <tr key={a.id} className="hover:bg-[#FAFAFA]">
                    <td className="px-4 py-3 font-medium text-[#111827]">
                      {a.mocks?.title ?? "—"}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-[#52525B]">
                      {formatDate(a.submitted_at ?? a.started_at)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium ${
                          a.status === "expired"
                            ? "border-amber-200 bg-amber-50 text-amber-800"
                            : "border-emerald-200 bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {ru.attemptStatus[a.status]}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-[#111827]">
                      <span className="font-semibold text-[#1A3270]">{a.score ?? 0}%</span>{" "}
                      <span className="text-xs text-[#71717A]">
                        ({a.correct_count ?? 0}/{a.total_questions})
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-[#52525B]">
                      {formatDuration(a.time_spent_sec)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <Link
                        href={`/attempts/${a.id}`}
                        className="ml-focus rounded font-medium text-[#1A3270] hover:underline"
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
          <h2 className="text-lg font-semibold tracking-tight text-[#111827]">
            {ru.progress.mistakesTitle} ({mistakes.length})
          </h2>
          {mistakes.length > MAX_MISTAKES && (
            <p className="text-xs text-[#71717A]">
              {ru.progress.mistakesLimitHint}
            </p>
          )}
        </div>

        {shownMistakes.length === 0 ? (
          <p className="rounded-xl border border-[#E4E4E7] bg-white p-5 text-center text-sm text-[#52525B]">
            {ru.progress.noMistakes}
          </p>
        ) : (
          <div className="space-y-3">
            {shownMistakes.map((m) => {
              const attempt = attemptMap.get(m.attempt_id);
              return (
                <article
                  key={`${m.attempt_id}-${m.question_id}`}
                  className="ml-card min-w-0 space-y-3 rounded-xl p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      {m.questions?.subject && (
                        <span className="rounded-md border border-[#E4E4E7] bg-[#F4F4F5] px-2 py-0.5 font-medium text-[#111827]">
                          {ru.subjects[m.questions.subject]}
                        </span>
                      )}
                      {m.topic_snapshot && (
                        <span className="max-w-full break-words rounded-md border border-[#E4E4E7] px-2 py-0.5 text-[#52525B]">
                          {m.topic_snapshot}
                        </span>
                      )}
                      <span className="text-[#71717A]">
                        {attempt?.mocks?.title ?? "—"} ·{" "}
                        {formatDate(attempt?.submitted_at ?? attempt?.started_at ?? null)}
                      </span>
                    </div>
                    <Link
                      href={`/attempts/${m.attempt_id}?filter=wrong`}
                      className="ml-focus rounded font-medium text-[#1A3270] hover:underline"
                    >
                      {ru.progress.openReview}
                    </Link>
                  </div>

                  <div className="text-[15px] leading-relaxed text-[#111827] sm:text-base">
                    {m.questions?.prompt_en ? (
                      <MathText text={m.questions.prompt_en} />
                    ) : (
                      <span className="italic text-[#71717A]">
                        {ru.progress.deletedQuestionHint}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-red-800">
                      {ru.progress.yourAnswerLabel}:{" "}
                      <strong>
                        {m.selected_option ?? ru.progress.unansweredLabel}
                      </strong>
                    </span>
                    <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-emerald-800">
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
