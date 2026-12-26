import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { QuestionCard } from "@/components/QuestionCard";
import { ru } from "@/lib/i18n/ru";
import { formatDate, formatDuration } from "@/lib/analytics";
import type { ReviewPayload } from "@/app/mocks/[id]/exam-runner";

interface AttemptReviewPageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ filter?: string }>;
}

export default async function AttemptReviewPage({
  params,
  searchParams,
}: AttemptReviewPageProps) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { id } = await params;
  const { filter } = await searchParams;
  const wrongOnly = filter === "wrong";

  const { data: reviewData, error: rpcError } = await supabase.rpc(
    "get_attempt_review",
    { p_attempt_id: id }
  );

  if (rpcError || !reviewData) {
    if (rpcError?.message.includes("ATTEMPT_NOT_FINISHED")) {
      const { data: row } = await supabase
        .from("attempts")
        .select("mock_id")
        .eq("id", id)
        .maybeSingle();
      if (row?.mock_id) {
        redirect(`/mocks/${row.mock_id}`);
      }
    }

    if (
      rpcError?.message.includes("ATTEMPT_NOT_FOUND") ||
      rpcError?.message.includes("FORBIDDEN") ||
      rpcError?.code === "22P02"
    ) {
      notFound();
    }

    return (
      <main className="mx-auto max-w-3xl space-y-4 px-4 py-12 text-center">
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {ru.attempts.notFound}
        </p>
        <Link
          href="/dashboard"
          className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-800 hover:bg-slate-50"
        >
          {ru.exam.backToDashboard}
        </Link>
      </main>
    );
  }

  const review = reviewData as ReviewPayload & {
    attempt: ReviewPayload["attempt"] & { user_id: string };
  };
  const { attempt, items } = review;

  if (attempt.status === "in_progress") {
    redirect(`/mocks/${attempt.mock_id}`);
  }

  const [{ data: mockData }, { data: profile }] = await Promise.all([
    supabase
      .from("mocks")
      .select("title")
      .eq("id", attempt.mock_id)
      .maybeSingle(),
    supabase.from("profiles").select("role").eq("id", user.id).single(),
  ]);

  const role = profile?.role ?? "student";
  const isStaffViewingOther =
    (role === "mentor" || role === "owner") && attempt.user_id !== user.id;

  const wrongItems = items.filter((item) => !item.is_correct);
  const visibleItems = wrongOnly ? wrongItems : items;

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-6 sm:py-8">
      <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
        {isStaffViewingOther ? (
          <>
            <Link href="/mentor" className="underline hover:text-slate-900">
              {ru.nav.mentorPanel}
            </Link>
            <span>/</span>
            <Link
              href={`/mentor/students/${attempt.user_id}`}
              className="underline hover:text-slate-900"
            >
              {ru.attempts.backToStudent}
            </Link>
          </>
        ) : (
          <>
            <Link href="/dashboard" className="underline hover:text-slate-900">
              {ru.exam.backToDashboard}
            </Link>
            <span>/</span>
            <Link href="/progress" className="underline hover:text-slate-900">
              {ru.attempts.backToProgress}
            </Link>
          </>
        )}
      </div>

      <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 space-y-1">
            <h1 className="break-words text-xl font-bold tracking-tight text-slate-900">
              {mockData?.title ?? ru.attempts.title}
            </h1>
            <p className="text-xs text-slate-500">
              {ru.attempts.dateLabel}:{" "}
              {formatDate(attempt.submitted_at ?? attempt.started_at)}
            </p>
          </div>
          <span
            className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
              attempt.status === "expired"
                ? "bg-amber-50 text-amber-800"
                : "bg-emerald-50 text-emerald-700"
            }`}
          >
            {ru.attemptStatus[attempt.status]}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center sm:gap-3">
          <div className="min-w-0 rounded-lg bg-slate-50 p-2.5 sm:p-3">
            <p className="text-lg font-bold text-slate-900 sm:text-2xl">
              {attempt.score ?? 0}%
            </p>
            <p className="text-[11px] text-slate-500">{ru.approxScoreLabel}</p>
          </div>
          <div className="min-w-0 rounded-lg bg-slate-50 p-2.5 sm:p-3">
            <p className="text-lg font-bold text-slate-900 sm:text-2xl">
              {attempt.correct_count ?? 0}/{attempt.total_questions}
            </p>
            <p className="text-[11px] text-slate-500">{ru.exam.correctLabel}</p>
          </div>
          <div className="min-w-0 rounded-lg bg-slate-50 p-2.5 sm:p-3">
            <p className="text-sm font-semibold text-slate-900 sm:text-base">
              {formatDuration(attempt.time_spent_sec)}
            </p>
            <p className="text-[11px] text-slate-500">
              {ru.exam.timeSpentLabel}
            </p>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <Link
          href={`/attempts/${id}`}
          className={`inline-flex min-h-10 items-center rounded-lg border px-3.5 py-1.5 font-medium transition ${
            !wrongOnly
              ? "border-slate-900 bg-slate-900 text-white"
              : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          {ru.attempts.filterAll} ({items.length})
        </Link>
        <Link
          href={`/attempts/${id}?filter=wrong`}
          className={`inline-flex min-h-10 items-center rounded-lg border px-3.5 py-1.5 font-medium transition ${
            wrongOnly
              ? "border-rose-700 bg-rose-700 text-white"
              : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          {ru.attempts.filterWrongOnly} ({wrongItems.length})
        </Link>
      </div>

      <section className="space-y-4">
        {items.length === 0 ? (
          <p className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-600">
            {ru.attempts.noItems}
          </p>
        ) : visibleItems.length === 0 ? (
          <p className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 text-center text-sm text-emerald-800">
            {ru.attempts.noWrongAnswers}
          </p>
        ) : (
          visibleItems.map((item) => (
            <div key={item.question_id} className="space-y-1.5">
              {item.selected_option === null && (
                <p className="px-1 text-xs font-medium text-amber-700">
                  {ru.attempts.unansweredBadge}
                </p>
              )}
              <QuestionCard
                index={item.position}
                subject={item.subject}
                topic={item.topic}
                difficulty={item.difficulty}
                prompt={item.prompt_en}
                imageUrl={item.image_url}
                options={{
                  A: item.option_a,
                  B: item.option_b,
                  C: item.option_c,
                  D: item.option_d,
                }}
                selectedOption={item.selected_option}
                correctOption={item.correct_option_snapshot}
                explanation={item.explanation_en || null}
              />
            </div>
          ))
        )}
      </section>
    </main>
  );
}
