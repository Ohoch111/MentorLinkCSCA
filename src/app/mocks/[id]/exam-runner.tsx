"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { ExamTimer } from "@/components/ExamTimer";
import { QuestionCard } from "@/components/QuestionCard";
import { ru } from "@/lib/i18n/ru";
import type {
  DifficultyType,
  OptionKey,
  SubjectType,
} from "@/lib/mentor-types";

export interface ExamQuestion {
  position: number;
  id: string;
  subject: SubjectType;
  topic: string;
  difficulty: DifficultyType;
  prompt_en: string;
  image_url: string | null;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
}

export interface AttemptData {
  id: string;
  mock_id: string;
  status: "in_progress" | "submitted" | "expired";
  started_at: string;
  expires_at: string;
  submitted_at: string | null;
  time_spent_sec: number | null;
  total_questions: number;
  correct_count: number | null;
  score: number | null;
}

export interface ReviewItem {
  position: number;
  question_id: string;
  subject: SubjectType;
  topic: string;
  difficulty: DifficultyType;
  prompt_en: string;
  image_url: string | null;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  selected_option: OptionKey | null;
  is_correct: boolean;
  correct_option_snapshot: OptionKey | null;
  explanation_en: string;
}

export interface ReviewPayload {
  attempt: AttemptData;
  items: ReviewItem[];
}

interface StartResponse {
  attempt: AttemptData;
  server_now: string;
  answers: Record<string, OptionKey>;
  auto_expired?: boolean;
}

type SaveStatus = "idle" | "saving" | "saved" | "offline";

interface ExamRunnerProps {
  mockId: string;
  mockTitle: string;
  questions: ExamQuestion[];
  initialReview?: ReviewPayload | null;
}

function queueKey(attemptId: string) {
  return `mentorlink:queue:${attemptId}`;
}

function readQueue(attemptId: string): Record<string, OptionKey> {
  try {
    const raw = window.localStorage.getItem(queueKey(attemptId));
    return raw ? (JSON.parse(raw) as Record<string, OptionKey>) : {};
  } catch {
    return {};
  }
}

function writeQueue(attemptId: string, queue: Record<string, OptionKey>) {
  try {
    if (Object.keys(queue).length === 0) {
      window.localStorage.removeItem(queueKey(attemptId));
    } else {
      window.localStorage.setItem(queueKey(attemptId), JSON.stringify(queue));
    }
  } catch {
    // Ignore storage quota errors.
  }
}

function formatDuration(sec: number | null): string {
  if (sec === null || sec < 0) return `0 ${ru.exam.secondsShort}`;
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${mins} ${ru.exam.minutesShort} ${rem} ${ru.exam.secondsShort}`;
}

export function ExamRunner({
  mockId,
  mockTitle,
  questions,
  initialReview = null,
}: ExamRunnerProps) {
  const [attempt, setAttempt] = useState<AttemptData | null>(
    initialReview?.attempt ?? null
  );
  const [serverNow, setServerNow] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, OptionKey>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [gridOpen, setGridOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [review, setReview] = useState<ReviewPayload | null>(initialReview);
  const [loading, setLoading] = useState(!initialReview);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadReview = useCallback(async (attemptId: string) => {
    const supabase = createClient();
    const { data, error: rpcErr } = await supabase.rpc("get_attempt_review", {
      p_attempt_id: attemptId,
    });
    if (rpcErr || !data) {
      setError(ru.errors.generic);
      return;
    }
    writeQueue(attemptId, {});
    const payload = data as ReviewPayload;
    setAttempt(payload.attempt);
    setReview(payload);
  }, []);

  const startOrResume = useCallback(async () => {
    setLoading(true);
    setError(null);
    setReview(null);
    try {
      const supabase = createClient();
      const { data, error: rpcErr } = await supabase.rpc(
        "start_or_resume_attempt",
        { p_mock_id: mockId }
      );
      if (rpcErr || !data) {
        setError(ru.exam.startFailed);
        return;
      }

      const res = data as StartResponse;
      if (res.auto_expired || res.attempt.status !== "in_progress") {
        await loadReview(res.attempt.id);
        return;
      }

      const pending = readQueue(res.attempt.id);
      setAttempt(res.attempt);
      setServerNow(res.server_now);
      setAnswers({ ...(res.answers ?? {}), ...pending });
      setCurrentIndex(0);
      setGridOpen(false);
      setConfirmOpen(false);
      setSaveStatus(Object.keys(pending).length > 0 ? "offline" : "idle");
    } finally {
      setLoading(false);
    }
  }, [mockId, loadReview]);

  useEffect(() => {
    if (!initialReview) {
      void startOrResume();
    }
  }, [initialReview, startOrResume]);

  const flushQueue = useCallback(async (attemptId: string) => {
    const pending = readQueue(attemptId);
    const entries = Object.entries(pending) as [string, OptionKey][];
    if (entries.length === 0) return;

    setSaveStatus("saving");
    const supabase = createClient();
    const remaining: Record<string, OptionKey> = { ...pending };
    let failed = false;

    for (const [questionId, option] of entries) {
      const { data: saveRes, error: rpcErr } = await supabase.rpc("save_answer", {
        p_attempt_id: attemptId,
        p_question_id: questionId,
        p_option: option,
      });
      if (!rpcErr && saveRes?.ok === true) {
        delete remaining[questionId];
      } else if (
        rpcErr?.message.includes("TIME_EXPIRED") ||
        saveRes?.error === "TIME_EXPIRED" ||
        saveRes?.error === "ATTEMPT_CLOSED"
      ) {
        writeQueue(attemptId, {});
        await loadReview(attemptId);
        return;
      } else {
        failed = true;
      }
    }

    writeQueue(attemptId, remaining);
    setSaveStatus(failed ? "offline" : "saved");
  }, [loadReview]);

  useEffect(() => {
    if (!attempt || attempt.status !== "in_progress") return;
    const attemptId = attempt.id;
    const onOnline = () => void flushQueue(attemptId);
    window.addEventListener("online", onOnline);
    void flushQueue(attemptId);
    return () => window.removeEventListener("online", onOnline);
  }, [attempt, flushQueue]);

  const handleSelectOption = async (questionId: string, option: OptionKey) => {
    if (!attempt || attempt.status !== "in_progress") return;
    setAnswers((prev) => ({ ...prev, [questionId]: option }));
    setSaveStatus("saving");

    const queue = readQueue(attempt.id);
    queue[questionId] = option;
    writeQueue(attempt.id, queue);

    try {
      const supabase = createClient();
      const { data: saveRes, error: rpcErr } = await supabase.rpc("save_answer", {
        p_attempt_id: attempt.id,
        p_question_id: questionId,
        p_option: option,
      });

      if (!rpcErr && saveRes?.ok === true) {
        const nextQueue = readQueue(attempt.id);
        if (nextQueue[questionId] === option) {
          delete nextQueue[questionId];
          writeQueue(attempt.id, nextQueue);
        }
        setSaveStatus(Object.keys(nextQueue).length > 0 ? "offline" : "saved");
      } else if (
        rpcErr?.message.includes("TIME_EXPIRED") ||
        saveRes?.error === "TIME_EXPIRED" ||
        saveRes?.error === "ATTEMPT_CLOSED"
      ) {
        writeQueue(attempt.id, {});
        await loadReview(attempt.id);
      } else {
        setSaveStatus("offline");
      }
    } catch {
      setSaveStatus("offline");
    }
  };

  const handleSubmit = useCallback(async () => {
    if (!attempt || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await flushQueue(attempt.id);
      const supabase = createClient();
      const { error: rpcErr } = await supabase.rpc("submit_attempt", {
        p_attempt_id: attempt.id,
      });
      if (rpcErr) {
        setError(ru.errors.generic);
        return;
      }
      setConfirmOpen(false);
      setGridOpen(false);
      await loadReview(attempt.id);
    } finally {
      setSubmitting(false);
    }
  }, [attempt, submitting, flushQueue, loadReview]);

  if (loading) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12 text-center text-sm text-slate-600">
        {ru.exam.loading}
      </main>
    );
  }

  if (error && !attempt) {
    return (
      <main className="mx-auto max-w-3xl space-y-4 px-4 py-12 text-center">
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => void startOrResume()}
            className="min-h-11 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            {ru.buttons.retry}
          </button>
          <Link
            href="/dashboard"
            className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
          >
            {ru.exam.backToDashboard}
          </Link>
        </div>
      </main>
    );
  }

  // Review / Result mode
  if (review) {
    return (
      <main className="mx-auto max-w-3xl space-y-6 px-4 py-6">
        <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h1 className="min-w-0 break-words text-xl font-bold tracking-tight text-slate-900">
              {mockTitle}
            </h1>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                review.attempt.status === "expired"
                  ? "bg-amber-50 text-amber-800"
                  : "bg-emerald-50 text-emerald-700"
              }`}
            >
              {ru.attemptStatus[review.attempt.status]}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="min-w-0 rounded-lg bg-slate-50 p-2.5 sm:p-3">
              <p className="text-lg font-bold text-slate-900 sm:text-2xl">
                {review.attempt.score ?? 0}%
              </p>
              <p className="text-[11px] text-slate-500">{ru.approxScoreLabel}</p>
            </div>
            <div className="min-w-0 rounded-lg bg-slate-50 p-2.5 sm:p-3">
              <p className="text-lg font-bold text-slate-900 sm:text-2xl">
                {review.attempt.correct_count ?? 0}/{review.attempt.total_questions}
              </p>
              <p className="text-[11px] text-slate-500">{ru.exam.correctLabel}</p>
            </div>
            <div className="min-w-0 rounded-lg bg-slate-50 p-2.5 sm:p-3">
              <p className="text-sm font-semibold text-slate-900">
                {formatDuration(review.attempt.time_spent_sec)}
              </p>
              <p className="text-[11px] text-slate-500">{ru.exam.timeSpentLabel}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <Link
              href="/dashboard"
              className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-800 hover:bg-slate-50"
            >
              {ru.exam.backToDashboard}
            </Link>
            <button
              type="button"
              onClick={() => void startOrResume()}
              className="min-h-11 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              {ru.buttons.retry}
            </button>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">
            {ru.exam.reviewTitle}
          </h2>
          {review.items.map((item) => (
            <QuestionCard
              key={item.question_id}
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
          ))}
        </section>
      </main>
    );
  }

  // Active exam mode
  const currentQuestion = questions[currentIndex];
  if (!currentQuestion || !attempt || !serverNow) {
    return (
      <main className="mx-auto max-w-3xl space-y-4 px-4 py-12 text-center text-sm text-slate-600">
        <p>{ru.exam.noQuestions}</p>
        <Link href="/dashboard" className="underline">
          {ru.exam.backToDashboard}
        </Link>
      </main>
    );
  }

  const answeredCount = questions.filter((q) => Boolean(answers[q.id])).length;
  const unansweredCount = questions.length - answeredCount;

  const statusText =
    saveStatus === "saving"
      ? ru.exam.saveStatusSaving
      : saveStatus === "saved"
      ? ru.exam.saveStatusSaved
      : saveStatus === "offline"
      ? ru.exam.saveStatusOffline
      : ru.exam.saveStatusIdle;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-2 px-3 py-2.5 sm:px-4">
          <div className="flex min-w-0 items-center gap-2">
            <ExamTimer
              expiresAt={attempt.expires_at}
              serverNow={serverNow}
              onExpire={() => void handleSubmit()}
            />
            <span className="shrink-0 text-sm font-semibold text-slate-800">
              {currentIndex + 1} / {questions.length}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setGridOpen((v) => !v)}
            className="min-h-10 shrink-0 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 sm:text-sm"
          >
            {ru.exam.gridButton}
          </button>
        </div>

        <div className="mx-auto flex max-w-3xl items-center justify-between gap-2 border-t border-slate-100 px-3 py-1 text-xs text-slate-500 sm:px-4">
          <span className="truncate">{mockTitle}</span>
          <span
            className={`shrink-0 font-medium ${
              saveStatus === "offline"
                ? "text-amber-700"
                : saveStatus === "saved"
                ? "text-emerald-700"
                : "text-slate-500"
            }`}
          >
            {statusText}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-4 px-3 py-4 sm:px-4 sm:py-6">
        {error && (
          <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {error}
          </p>
        )}

        {gridOpen && (
          <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900">
                {ru.exam.gridTitle} ({ru.exam.answeredCount}: {answeredCount}/
                {questions.length})
              </h2>
              <button
                type="button"
                onClick={() => setGridOpen(false)}
                className="text-xs text-slate-600 underline"
              >
                {ru.exam.gridClose}
              </button>
            </div>

            <div className="grid grid-cols-6 gap-2 sm:grid-cols-10">
              {questions.map((q, idx) => {
                const isCurrent = idx === currentIndex;
                const isAnswered = Boolean(answers[q.id]);
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      setCurrentIndex(idx);
                      setGridOpen(false);
                    }}
                    className={`flex h-11 items-center justify-center rounded-lg border text-sm font-semibold transition ${
                      isCurrent
                        ? "border-slate-900 bg-slate-900 text-white"
                        : isAnswered
                        ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                        : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={() => setConfirmOpen(true)}
              className="min-h-12 w-full rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {ru.buttons.submit}
            </button>
          </section>
        )}

        {confirmOpen && (
          <section className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
            <p className="font-semibold">{ru.exam.confirmSubmitTitle}</p>
            <p>{ru.exam.confirmSubmitText}</p>
            {unansweredCount > 0 && (
              <p className="font-medium">
                {ru.exam.unansweredWarning} {unansweredCount}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleSubmit()}
                className="min-h-11 rounded-lg bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {submitting ? ru.exam.submitting : ru.buttons.submit}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setConfirmOpen(false)}
                className="min-h-11 rounded-lg border border-slate-300 bg-white px-4 py-2 text-slate-800 hover:bg-slate-50"
              >
                {ru.buttons.cancel}
              </button>
            </div>
          </section>
        )}

        <QuestionCard
          index={currentQuestion.position}
          subject={currentQuestion.subject}
          topic={currentQuestion.topic}
          difficulty={currentQuestion.difficulty}
          prompt={currentQuestion.prompt_en}
          imageUrl={currentQuestion.image_url}
          options={{
            A: currentQuestion.option_a,
            B: currentQuestion.option_b,
            C: currentQuestion.option_c,
            D: currentQuestion.option_d,
          }}
          selectedOption={answers[currentQuestion.id] ?? null}
          onSelect={(option) => void handleSelectOption(currentQuestion.id, option)}
          disabled={submitting}
        />

        <nav className="flex items-center justify-between gap-3 pt-1">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            className="min-h-12 flex-1 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-40"
          >
            {ru.exam.prevButton}
          </button>

          {currentIndex < questions.length - 1 ? (
            <button
              type="button"
              onClick={() =>
                setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))
              }
              className="min-h-12 flex-1 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              {ru.exam.nextButton}
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={() => setConfirmOpen(true)}
              className="min-h-12 flex-1 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {ru.buttons.submit}
            </button>
          )}
        </nav>
      </main>
    </div>
  );
}
