"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { QuestionCard } from "@/components/QuestionCard";
import { ru } from "@/lib/i18n/ru";
import {
  MATH_TOPIC_GROUPS,
  MATH_TOPICS,
  OPTION_KEYS,
  type DifficultyType,
  type OptionKey,
  type SubjectType,
} from "@/lib/mentor-types";
import { saveQuestion } from "./actions";

const ALLOWED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];
const MAX_IMAGE_BYTES = 500 * 1024;

export interface QuestionFormInitial {
  id?: string;
  subject: SubjectType;
  topic: string;
  difficulty: DifficultyType;
  prompt_en: string;
  image_url: string | null;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_option: OptionKey;
  explanation_en: string;
}

interface QuestionFormProps {
  initial?: QuestionFormInitial;
  userId: string;
}

export function QuestionForm({ initial, userId }: QuestionFormProps) {
  const router = useRouter();

  const [subject, setSubject] = useState<SubjectType>(initial?.subject ?? "math");
  const [topic, setTopic] = useState(initial?.topic ?? "");
  const [difficulty, setDifficulty] = useState<DifficultyType>(
    initial?.difficulty ?? "medium"
  );
  const [prompt, setPrompt] = useState(initial?.prompt_en ?? "");
  const [imageUrl, setImageUrl] = useState<string | null>(initial?.image_url ?? null);
  const [optionA, setOptionA] = useState(initial?.option_a ?? "");
  const [optionB, setOptionB] = useState(initial?.option_b ?? "");
  const [optionC, setOptionC] = useState(initial?.option_c ?? "");
  const [optionD, setOptionD] = useState(initial?.option_d ?? "");
  const [correctOption, setCorrectOption] = useState<OptionKey>(
    initial?.correct_option ?? "A"
  );
  const [explanation, setExplanation] = useState(initial?.explanation_en ?? "");

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setError(ru.errors.imageInvalidType);
      e.target.value = "";
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError(ru.errors.imageTooLarge);
      e.target.value = "";
      return;
    }

    setUploading(true);
    try {
      const supabase = createClient();
      const extByMime: Record<string, string> = {
        "image/png": "png",
        "image/jpeg": "jpg",
        "image/webp": "webp",
      };
      const ext = extByMime[file.type] ?? "png";
      const filePath = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

      const { error: uploadErr } = await supabase.storage
        .from("question-images")
        .upload(filePath, file, {
          cacheControl: "31536000",
          contentType: file.type,
          upsert: false,
        });

      if (uploadErr) {
        setError(ru.errors.imageUploadFailed);
        return;
      }

      const { data } = supabase.storage
        .from("question-images")
        .getPublicUrl(filePath);
      setImageUrl(data.publicUrl);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const res = await saveQuestion({
        id: initial?.id,
        subject,
        topic,
        difficulty,
        prompt_en: prompt,
        image_url: imageUrl,
        option_a: optionA,
        option_b: optionB,
        option_c: optionC,
        option_d: optionD,
        correct_option: correctOption,
        explanation_en: explanation,
      });

      if (res.error) {
        setError(res.error);
        return;
      }

      router.push("/mentor/questions");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  const optionsMap: Record<OptionKey, string> = {
    A: optionA,
    B: optionB,
    C: optionC,
    D: optionD,
  };

  const optionSetters: Record<OptionKey, (v: string) => void> = {
    A: setOptionA,
    B: setOptionB,
    C: setOptionC,
    D: setOptionD,
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <form onSubmit={handleSubmit} className="min-w-0 space-y-4">
        {error && (
          <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {error}
          </p>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block space-y-1 text-sm">
            <span className="font-medium text-slate-700">{ru.questions.subjectLabel}</span>
            <select
              value={subject}
              onChange={(e) => {
                const next = e.target.value as SubjectType;
                setSubject(next);
                if (next === "math" && topic && !MATH_TOPICS.includes(topic)) {
                  setTopic("");
                }
              }}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
            >
              <option value="math">{ru.subjects.math}</option>
              <option value="physics">{ru.subjects.physics}</option>
            </select>
          </label>

          <label className="block space-y-1 text-sm">
            <span className="font-medium text-slate-700">{ru.questions.difficultyLabel}</span>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as DifficultyType)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
            >
              <option value="easy">{ru.difficulty.easy}</option>
              <option value="medium">{ru.difficulty.medium}</option>
              <option value="hard">{ru.difficulty.hard}</option>
            </select>
          </label>
        </div>

        <label className="block space-y-1 text-sm">
          <span className="font-medium text-slate-700">{ru.questions.topicLabel}</span>
          {subject === "math" ? (
            <select
              required
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
            >
              <option value="">{ru.questions.topicSelectPlaceholder}</option>
              {topic && !MATH_TOPICS.includes(topic) && (
                <option value={topic}>{topic}</option>
              )}
              {MATH_TOPIC_GROUPS.map((group) => (
                <optgroup key={group.label} label={group.label}>
                  {group.topics.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          ) : (
            <input
              type="text"
              required
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder={ru.questions.topicPlaceholder}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          )}
        </label>

        <label className="block space-y-1 text-sm">
          <span className="font-medium text-slate-700">{ru.questions.promptLabel}</span>
          <textarea
            required
            rows={4}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={ru.questions.promptPlaceholder}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
          />
        </label>

        <div className="space-y-1 text-sm">
          <span className="font-medium text-slate-700">{ru.questions.imageLabel}</span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            disabled={uploading}
            onChange={handleImageChange}
            className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border file:border-slate-300 file:bg-white file:px-3 file:py-1.5 file:text-sm file:font-medium hover:file:bg-slate-50"
          />
          <p className="text-xs text-slate-500">{ru.questions.imageHint}</p>
          {uploading && <p className="text-xs text-slate-600">{ru.questions.imageUploading}</p>}
          {imageUrl && (
            <button
              type="button"
              onClick={() => setImageUrl(null)}
              className="text-xs text-rose-600 underline hover:text-rose-800"
            >
              {ru.questions.imageRemove}
            </button>
          )}
        </div>

        <div className="space-y-2">
          {OPTION_KEYS.map((key) => (
            <label key={key} className="flex items-center gap-2 text-sm">
              <span className="w-6 shrink-0 font-semibold text-slate-700">{key}</span>
              <input
                type="text"
                required
                value={optionsMap[key]}
                onChange={(e) => optionSetters[key](e.target.value)}
                placeholder={`${ru.questions.optionLabel} ${key}`}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
              />
            </label>
          ))}
        </div>

        <label className="block space-y-1 text-sm">
          <span className="font-medium text-slate-700">{ru.questions.correctOptionLabel}</span>
          <select
            value={correctOption}
            onChange={(e) => setCorrectOption(e.target.value as OptionKey)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
          >
            {OPTION_KEYS.map((key) => (
              <option key={key} value={key}>
                {key}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1 text-sm">
          <span className="font-medium text-slate-700">{ru.questions.explanationLabel}</span>
          <textarea
            rows={3}
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
            placeholder={ru.questions.explanationPlaceholder}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
          />
        </label>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={saving || uploading}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {saving ? ru.questions.saving : ru.buttons.save}
          </button>
          <Link
            href="/mentor/questions"
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
          >
            {ru.buttons.cancel}
          </Link>
        </div>
      </form>

      <aside className="min-w-0 space-y-2 lg:sticky lg:top-6 lg:self-start">
        <h2 className="text-sm font-semibold text-slate-700">
          {ru.questions.previewTitle}
        </h2>
        <QuestionCard
          subject={subject}
          topic={topic}
          difficulty={difficulty}
          prompt={prompt || ru.questions.promptPlaceholder}
          imageUrl={imageUrl}
          options={optionsMap}
          correctOption={correctOption}
          explanation={explanation || null}
        />
      </aside>
    </div>
  );
}
