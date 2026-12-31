"use client";

import { useState } from "react";
import Link from "next/link";
import { MathText } from "@/components/MathText";
import { ru } from "@/lib/i18n/ru";
import type { OptionKey, SubjectType } from "@/lib/mentor-types";

export interface ProgressTopicItem {
  topic: string;
  accuracy: number;
  correct: number;
  total: number;
}

export interface ProgressAttemptItem {
  id: string;
  title: string;
  subject: SubjectType | null;
  dateLabel: string;
  status: "submitted" | "expired";
  score: number;
  correctCount: number;
  totalQuestions: number;
  durationLabel: string;
  isNewest: boolean;
}

export interface ProgressMistakeItem {
  key: string;
  attemptId: string;
  subject: SubjectType | null;
  topic: string | null;
  mockTitle: string;
  dateLabel: string;
  prompt: string | null;
  selectedOption: OptionKey | null;
  correctOption: OptionKey | null;
}

interface ProgressViewProps {
  attempts: ProgressAttemptItem[];
  topics: ProgressTopicItem[];
  mistakes: ProgressMistakeItem[];
  totalMistakes: number;
}

export function ProgressView({
  attempts,
  topics,
  mistakes,
  totalMistakes,
}: ProgressViewProps) {
  const [tab, setTab] = useState<"active" | "checked">("checked");

  return (
    <div className="space-y-8">
      {/* Header matching image_3.png */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="mb-1">
            <Link
              href="/dashboard"
              className="ml-focus rounded text-xs font-semibold text-[#1B3573] hover:underline"
            >
              ← {ru.exam.backToDashboard}
            </Link>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-[28px]">
            Результаты и разбор ошибок
          </h1>
          <p className="text-sm text-[#64748B]">
            Светлый фон с деликатной новогодней анимацией — не мешает чтению формул.
          </p>
        </div>

        <div className="ml-segmented self-start sm:self-center" role="tablist" aria-label="Фильтр результатов">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "active"}
            onClick={() => setTab("active")}
            className={`ml-segmented-item ${
              tab === "active" ? "ml-segmented-item-active" : ""
            }`}
          >
            Ошибки {totalMistakes > 0 ? totalMistakes : ""}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "checked"}
            onClick={() => setTab("checked")}
            className={`ml-segmented-item ${
              tab === "checked" ? "ml-segmented-item-active" : ""
            }`}
          >
            Проверено {attempts.length}
          </button>
        </div>
      </header>

      {tab === "checked" ? (
        <section className="space-y-6">
          {/* Clean divided results card matching image_3.png */}
          {attempts.length === 0 ? (
            <div className="ml-card rounded-2xl p-8 text-center text-sm text-[#64748B]">
              {ru.progress.noAttempts}
            </div>
          ) : (
            <div className="ml-card overflow-hidden rounded-2xl">
              <div className="divide-y divide-[#EEF1F6]">
                {attempts.map((a) => {
                  const scoreColor =
                    a.score < 80 ? "text-[#D97706]" : "text-[#0F172A]";
                  return (
                    <Link
                      key={a.id}
                      href={`/attempts/${a.id}`}
                      className="flex items-center justify-between gap-4 px-5 py-4 transition hover:bg-[#FAFBFD] sm:px-6 sm:py-5"
                    >
                      <div className="min-w-0 space-y-1">
                        <h2 className="truncate text-[15px] font-semibold text-[#0F172A]">
                          {a.title}
                        </h2>
                        <p className="text-xs text-[#64748B] sm:text-[13px]">
                          {a.subject ? `${ru.subjects[a.subject]} · ` : ""}
                          завершено {a.dateLabel}
                          {a.durationLabel ? ` · ${a.durationLabel}` : ""}
                          {a.isNewest && (
                            <>
                              {" · "}
                              <span className="font-semibold text-[#1B3573]">
                                Новый балл
                              </span>
                            </>
                          )}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 text-xl font-bold tabular-nums sm:text-2xl ${scoreColor}`}
                      >
                        {a.score}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          {/* Topic Accuracy */}
          {topics.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-base font-bold tracking-tight text-[#0F172A]">
                {ru.progress.topicsTitle}
              </h2>
              <div className="ml-card divide-y divide-[#EEF1F6] overflow-hidden rounded-2xl">
                {topics.map((item) => (
                  <div key={item.topic} className="space-y-2 px-5 py-4 sm:px-6">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span className="font-medium text-[#0F172A]">{item.topic}</span>
                      <span className="text-xs text-[#64748B]">
                        <span
                          className={`font-semibold ${
                            item.accuracy < 80 ? "text-[#D97706]" : "text-[#1B3573]"
                          }`}
                        >
                          {item.accuracy}%
                        </span>{" "}
                        · {item.correct}/{item.total}
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-[#EDF1F7]">
                      <div
                        className={`h-full rounded-full ${
                          item.accuracy >= 80
                            ? "bg-[#1B3573]"
                            : item.accuracy >= 50
                            ? "bg-[#D97706]"
                            : "bg-red-500"
                        }`}
                        style={{ width: `${item.accuracy}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      ) : (
        <section className="space-y-3">
          {mistakes.length === 0 ? (
            <div className="ml-card rounded-2xl p-8 text-center text-sm text-[#64748B]">
              {ru.progress.noMistakes}
            </div>
          ) : (
            <div className="space-y-3">
              {mistakes.map((m) => (
                <article
                  key={m.key}
                  className="ml-card min-w-0 space-y-3 rounded-2xl p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      {m.subject && (
                        <span className="rounded-md border border-[#E5E9F2] bg-[#F8FAFC] px-2 py-0.5 font-medium text-[#0F172A]">
                          {ru.subjects[m.subject]}
                        </span>
                      )}
                      {m.topic && (
                        <span className="max-w-full break-words rounded-md border border-[#E5E9F2] px-2 py-0.5 text-[#64748B]">
                          {m.topic}
                        </span>
                      )}
                      <span className="text-[#94A3B8]">
                        {m.mockTitle} · {m.dateLabel}
                      </span>
                    </div>
                    <Link
                      href={`/attempts/${m.attemptId}?filter=wrong`}
                      className="ml-focus rounded font-semibold text-[#1B3573] hover:underline"
                    >
                      {ru.progress.openReview}
                    </Link>
                  </div>

                  <div className="text-[15px] leading-relaxed text-[#0F172A] sm:text-base">
                    {m.prompt ? (
                      <MathText text={m.prompt} />
                    ) : (
                      <span className="italic text-[#94A3B8]">
                        {ru.progress.deletedQuestionHint}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-red-800">
                      {ru.progress.yourAnswerLabel}:{" "}
                      <strong>{m.selectedOption ?? ru.progress.unansweredLabel}</strong>
                    </span>
                    <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-emerald-800">
                      {ru.progress.correctAnswerLabel}:{" "}
                      <strong>{m.correctOption ?? "—"}</strong>
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
