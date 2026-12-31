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
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {ru.attempts.notFound}
        </p>
        <Link
          href="/dashboard"
          className="ml-btn-secondary inline-flex min-h-11 items-center rounded-lg px-4 py-2 text-sm font-medium"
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
      <div className="flex flex-wrap items-center gap-2 text-sm text-[#64748B]">
        {isStaffViewingOther ? (
          <>
            <Link href="/mentor" className="ml-focus rounded font-medium text-[#1B3573] hover:underline">
              {ru.nav.mentorPanel}
            </Link>
            <span>/</span>
            <Link
              href={`/mentor/students/${attempt.user_id}`}
              className="ml-focus rounded font-medium text-[#1B3573] hover:underline"
            >
              {ru.attempts.backToStudent}
            </Link>
          </>
        ) : (
          <>
            <Link href="/dashboard" className="ml-focus rounded font-medium text-[#1B3573] hover:underline">
              {ru.exam.backToDashboard}
            </Link>
            <span>/</span>
            <Link href="/progress" className="ml-focus rounded font-medium text-[#1B3573] hover:underline">
              {ru.attempts.backToProgress}
            </Link>
          </>
        )}
      </div>

      <section className="ml-card space-y-4 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 space-y-1">
            <h1 className="break-words text-xl font-bold tracking-tight text-[#0F172A]">
              {mockData?.title ?? ru.attempts.title}
            </h1>
            <p className="text-xs text-[#64748B]">
              {ru.attempts.dateLabel}:{" "}
              {formatDate(attempt.submitted_at ?? attempt.started_at)}
            </p>
          </div>
          <span
            className={`shrink-0 rounded-md border px-2.5 py-0.5 text-xs font-medium ${
              attempt.status === "expired"
                ? "border-amber-200 bg-amber-50 text-amber-800"
                : "border-emerald-200 bg-emerald-50 text-emerald-700"
            }`}
          >
            {ru.attemptStatus[attempt.status]}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center sm:gap-3">
          <div className="min-w-0 rounded-lg border border-[#CBD6EC] bg-[#EEF2FA] p-2.5 sm:p-3.5">
            <p className="text-lg font-bold text-[#1B3573] sm:text-2xl">
              {attempt.score ?? 0}%
            </p>
            <p className="text-[11px] text-[#64748B]">{ru.approxScoreLabel}</p>
          </div>
          <div className="min-w-0 rounded-lg border border-[#E5E9F2] bg-[#F8FAFC] p-2.5 sm:p-3.5">
            <p className="text-lg font-bold text-[#0F172A] sm:text-2xl">
              {attempt.correct_count ?? 0}/{attempt.total_questions}
            </p>
            <p className="text-[11px] text-[#64748B]">{ru.exam.correctLabel}</p>
          </div>
          <div className="min-w-0 rounded-lg border border-[#E5E9F2] bg-[#F8FAFC] p-2.5 sm:p-3.5">
            <p className="text-sm font-semibold text-[#0F172A] sm:text-base">
              {formatDuration(attempt.time_spent_sec)}
            </p>
            <p className="text-[11px] text-[#64748B]">
              {ru.exam.timeSpentLabel}
            </p>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <Link
          href={`/attempts/${id}`}
          className={`ml-focus inline-flex min-h-10 items-center rounded-lg border px-3.5 py-1.5 font-medium transition ${
            !wrongOnly
              ? "border-[#1B3573] bg-[#1B3573] text-white"
              : "border-[#CBD5E1] bg-white text-[#64748B] hover:bg-[#F1F5F9]"
          }`}
        >
          {ru.attempts.filterAll} ({items.length})
        </Link>
        <Link
          href={`/attempts/${id}?filter=wrong`}
          className={`ml-focus inline-flex min-h-10 items-center rounded-lg border px-3.5 py-1.5 font-medium transition ${
            wrongOnly
              ? "border-red-600 bg-red-600 text-white"
              : "border-[#CBD5E1] bg-white text-[#64748B] hover:bg-[#F1F5F9]"
          }`}
        >
          {ru.attempts.filterWrongOnly} ({wrongItems.length})
        </Link>
      </div>

      <section className="space-y-4">
        {items.length === 0 ? (
          <p className="rounded-xl border border-[#E5E9F2] bg-white p-6 text-center text-sm text-[#64748B]">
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
