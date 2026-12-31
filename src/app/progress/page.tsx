import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ProgressView } from "@/components/ProgressView";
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

  const attemptItems = attempts.map((a, index) => ({
    id: a.id,
    title: a.mocks?.title ?? "Пробный вариант",
    subject: a.mocks?.subject ?? null,
    dateLabel: formatDate(a.submitted_at ?? a.started_at),
    status: a.status,
    score: a.score ?? 0,
    correctCount: a.correct_count ?? 0,
    totalQuestions: a.total_questions,
    durationLabel: formatDuration(a.time_spent_sec),
    isNewest: index === 0,
  }));

  const mistakeItems = mistakes.slice(0, MAX_MISTAKES).map((m) => {
    const attempt = attemptMap.get(m.attempt_id);
    return {
      key: `${m.attempt_id}-${m.question_id}`,
      attemptId: m.attempt_id,
      subject: m.questions?.subject ?? null,
      topic: m.topic_snapshot,
      mockTitle: attempt?.mocks?.title ?? "—",
      dateLabel: formatDate(attempt?.submitted_at ?? attempt?.started_at ?? null),
      prompt: m.questions?.prompt_en ?? null,
      selectedOption: m.selected_option,
      correctOption: m.correct_option_snapshot,
    };
  });

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <ProgressView
        attempts={attemptItems}
        topics={topicStats}
        mistakes={mistakeItems}
        totalMistakes={mistakes.length}
      />
    </main>
  );
}
