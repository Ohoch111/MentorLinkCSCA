"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { MathText } from "@/components/MathText";
import { ru } from "@/lib/i18n/ru";
import type { DifficultyType, SubjectType } from "@/lib/mentor";
import { getTopicGroupsForSubject, getTopicsForSubject } from "@/lib/mentor-types";
import { saveMock } from "./actions";

export interface SelectableQuestion {
  id: string;
  subject: SubjectType;
  topic: string;
  difficulty: DifficultyType;
  prompt_en: string;
}

export interface MockFormInitial {
  id?: string;
  title: string;
  subject: SubjectType;
  duration_minutes: number;
  is_published: boolean;
  questionIds: string[];
}

interface MockFormProps {
  questions: SelectableQuestion[];
  initial?: MockFormInitial;
}

export function MockForm({ questions, initial }: MockFormProps) {
  const router = useRouter();

  const [title, setTitle] = useState(initial?.title ?? "");
  const [subject, setSubject] = useState<SubjectType>(initial?.subject ?? "math");
  const [duration, setDuration] = useState(initial?.duration_minutes ?? 60);
  const [isPublished, setIsPublished] = useState(initial?.is_published ?? false);
  const [selectedIds, setSelectedIds] = useState<string[]>(initial?.questionIds ?? []);

  const [search, setSearch] = useState("");
  const [filterSubject, setFilterSubject] = useState<"" | SubjectType>("");
  const [filterTopic, setFilterTopic] = useState("");
  const [filterDifficulty, setFilterDifficulty] = useState<"" | DifficultyType>("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const topicGroups = useMemo(
    () => getTopicGroupsForSubject(filterSubject),
    [filterSubject]
  );
  const questionById = useMemo(
    () => new Map(questions.map((q) => [q.id, q])),
    [questions]
  );

  const filteredQuestions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return questions.filter((item) => {
      if (filterSubject && item.subject !== filterSubject) return false;
      if (filterTopic && item.topic !== filterTopic) return false;
      if (filterDifficulty && item.difficulty !== filterDifficulty) return false;
      if (
        q &&
        !item.topic.toLowerCase().includes(q) &&
        !item.prompt_en.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [questions, search, filterSubject, filterTopic, filterDifficulty]);

  function toggleQuestion(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function moveQuestion(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= selectedIds.length) return;
    setSelectedIds((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const res = await saveMock({
        id: initial?.id,
        title,
        subject,
        duration_minutes: duration,
        is_published: isPublished,
        questionIds: selectedIds,
      });

      if (res.error) {
        setError(res.error);
        return;
      }

      router.push("/mentor/mocks");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </p>
      )}

      <div className="grid gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-3">
        <label className="block space-y-1 text-sm sm:col-span-3">
          <span className="font-medium text-slate-700">{ru.mocks.titleLabel}</span>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={ru.mocks.titlePlaceholder}
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          />
        </label>

        <label className="block space-y-1 text-sm">
          <span className="font-medium text-slate-700">{ru.mocks.subjectLabel}</span>
          <select
            value={subject}
            onChange={(e) => setSubject(e.target.value as SubjectType)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
          >
            <option value="math">{ru.subjects.math}</option>
            <option value="physics">{ru.subjects.physics}</option>
          </select>
        </label>

        <label className="block space-y-1 text-sm">
          <span className="font-medium text-slate-700">{ru.mocks.durationLabel}</span>
          <input
            type="number"
            min={1}
            required
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          />
        </label>

        <label className="flex items-center gap-2 self-end pb-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={isPublished}
            onChange={(e) => setIsPublished(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300"
          />
          <span>{ru.mocks.publishedLabel}</span>
        </label>
      </div>

      {selectedIds.length > 0 && (
        <section className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <h2 className="text-sm font-semibold text-slate-800">
            {ru.mocks.selectedCount}: {selectedIds.length}
          </h2>
          <ol className="space-y-2">
            {selectedIds.map((id, idx) => {
              const q = questionById.get(id);
              if (!q) return null;
              return (
                <li
                  key={id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  <div className="min-w-0 flex-1 truncate">
                    <span className="mr-2 font-semibold text-slate-500">
                      {idx + 1}.
                    </span>
                    <span className="mr-2 text-xs text-slate-500">[{q.topic}]</span>
                    <span className="text-slate-900">
                      <MathText text={q.prompt_en} />
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1 text-xs">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveQuestion(idx, -1)}
                      className="rounded border border-slate-300 px-2 py-1 hover:bg-slate-50 disabled:opacity-40"
                    >
                      {ru.mocks.moveUp}
                    </button>
                    <button
                      type="button"
                      disabled={idx === selectedIds.length - 1}
                      onClick={() => moveQuestion(idx, 1)}
                      className="rounded border border-slate-300 px-2 py-1 hover:bg-slate-50 disabled:opacity-40"
                    >
                      {ru.mocks.moveDown}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleQuestion(id)}
                      className="rounded border border-rose-200 px-2 py-1 text-rose-700 hover:bg-rose-50"
                    >
                      ×
                    </button>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-800">
            {ru.mocks.selectQuestionsTitle}
          </h2>
          <span className="text-xs text-slate-500">
            {ru.mocks.selectedCount}: {selectedIds.length}
          </span>
        </div>

        <div className="grid gap-2 sm:grid-cols-4">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={ru.mocks.searchPlaceholder}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <select
            value={filterSubject}
            onChange={(e) => {
              const next = e.target.value as "" | SubjectType;
              setFilterSubject(next);
              if (filterTopic && !getTopicsForSubject(next).includes(filterTopic)) {
                setFilterTopic("");
              }
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">{ru.questions.filterAllSubjects}</option>
            <option value="math">{ru.subjects.math}</option>
            <option value="physics">{ru.subjects.physics}</option>
          </select>
          <select
            value={filterTopic}
            onChange={(e) => setFilterTopic(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">{ru.questions.filterAllTopics}</option>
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
            value={filterDifficulty}
            onChange={(e) => setFilterDifficulty(e.target.value as "" | DifficultyType)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">{ru.questions.filterAllDifficulties}</option>
            <option value="easy">{ru.difficulty.easy}</option>
            <option value="medium">{ru.difficulty.medium}</option>
            <option value="hard">{ru.difficulty.hard}</option>
          </select>
        </div>

        {filteredQuestions.length === 0 ? (
          <p className="py-4 text-center text-sm text-slate-500">
            {ru.mocks.noQuestionsAvailable}
          </p>
        ) : (
          <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
            {filteredQuestions.map((q) => {
              const checked = selectedSet.has(q.id);
              return (
                <label
                  key={q.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm transition ${
                    checked
                      ? "border-slate-900 bg-slate-50"
                      : "border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleQuestion(q.id)}
                    className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-slate-700">
                        {ru.subjects[q.subject]}
                      </span>
                      <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-slate-600">
                        {q.topic}
                      </span>
                      <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-slate-600">
                        {ru.difficulty[q.difficulty]}
                      </span>
                    </div>
                    <div className="line-clamp-2 text-slate-900">
                      <MathText text={q.prompt_en} />
                    </div>
                  </div>
                </label>
              );
            })}
          </div>
        )}
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
        >
          {saving ? ru.mocks.saving : ru.buttons.save}
        </button>
        <Link
          href="/mentor/mocks"
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
        >
          {ru.buttons.cancel}
        </Link>
      </div>
    </form>
  );
}
