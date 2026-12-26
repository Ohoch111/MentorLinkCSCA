"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ru } from "@/lib/i18n/ru";
import {
  requireMentor,
  type DifficultyType,
  type OptionKey,
  type SubjectType,
} from "@/lib/mentor";

export interface QuestionPayload {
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

export async function saveQuestion(
  payload: QuestionPayload
): Promise<{ error?: string; id?: string }> {
  const { supabase, user, role } = await requireMentor();

  const topic = payload.topic.trim();
  const prompt_en = payload.prompt_en.trim();
  const option_a = payload.option_a.trim();
  const option_b = payload.option_b.trim();
  const option_c = payload.option_c.trim();
  const option_d = payload.option_d.trim();

  if (!topic || !prompt_en || !option_a || !option_b || !option_c || !option_d) {
    return { error: ru.errors.questionRequiredFields };
  }

  if (payload.subject !== "math" && payload.subject !== "physics") {
    return { error: ru.errors.generic };
  }
  if (!["easy", "medium", "hard"].includes(payload.difficulty)) {
    return { error: ru.errors.generic };
  }
  if (!["A", "B", "C", "D"].includes(payload.correct_option)) {
    return { error: ru.errors.generic };
  }

  const rawImageUrl = payload.image_url?.trim() || null;
  const bucketPrefix = process.env.NEXT_PUBLIC_SUPABASE_URL
    ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/question-images/`
    : "";
  if (rawImageUrl && (!bucketPrefix || !rawImageUrl.startsWith(bucketPrefix))) {
    return { error: ru.errors.imageInvalidType };
  }

  const questionData = {
    subject: payload.subject,
    topic,
    difficulty: payload.difficulty,
    prompt_en,
    image_url: rawImageUrl,
    option_a,
    option_b,
    option_c,
    option_d,
    updated_at: new Date().toISOString(),
  };

  let questionId = payload.id;

  if (questionId) {
    const { data: existing } = await supabase
      .from("questions")
      .select("author_id")
      .eq("id", questionId)
      .single();

    if (!existing) return { error: ru.errors.notFound };
    if (role !== "owner" && existing.author_id !== user.id) {
      return { error: ru.errors.forbidden };
    }

    const { error: updateErr } = await supabase
      .from("questions")
      .update(questionData)
      .eq("id", questionId);

    if (updateErr) return { error: updateErr.message };
  } else {
    const { data: inserted, error: insertErr } = await supabase
      .from("questions")
      .insert({ ...questionData, author_id: user.id })
      .select("id")
      .single();

    if (insertErr || !inserted) {
      return { error: insertErr?.message ?? ru.errors.generic };
    }
    questionId = inserted.id;
  }

  const { error: answerErr } = await supabase.from("question_answers").upsert(
    {
      question_id: questionId,
      correct_option: payload.correct_option,
      explanation_en: payload.explanation_en.trim(),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "question_id" }
  );

  if (answerErr) return { error: answerErr.message };

  revalidatePath("/mentor/questions");
  revalidatePath(`/mentor/questions/${questionId}`);
  return { id: questionId };
}

export async function deleteQuestion(
  formData: FormData
): Promise<void> {
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const { supabase, user, role } = await requireMentor();
  const { data: existing } = await supabase
    .from("questions")
    .select("author_id")
    .eq("id", id)
    .single();

  if (!existing) return;
  if (role !== "owner" && existing.author_id !== user.id) return;

  const { error } = await supabase.from("questions").delete().eq("id", id);
  if (error) {
    redirect(`/mentor/questions?error=${encodeURIComponent(ru.errors.questionInUse)}`);
  }

  revalidatePath("/mentor/questions");
  revalidatePath("/mentor/mocks");
}

export async function duplicateQuestion(formData: FormData): Promise<void> {
  const sourceId = String(formData.get("id") ?? "");
  if (!sourceId) return;

  const { supabase, user } = await requireMentor();

  const { data: source } = await supabase
    .from("questions")
    .select(
      "subject, topic, difficulty, prompt_en, image_url, option_a, option_b, option_c, option_d"
    )
    .eq("id", sourceId)
    .single();

  if (!source) return;

  const { data: answer } = await supabase
    .from("question_answers")
    .select("correct_option, explanation_en, explanation_image_url")
    .eq("question_id", sourceId)
    .single();

  const { data: copied, error: insertErr } = await supabase
    .from("questions")
    .insert({
      ...source,
      author_id: user.id,
      source_question_id: sourceId,
    })
    .select("id")
    .single();

  if (insertErr || !copied) return;

  if (answer) {
    const { error: copyAnswerErr } = await supabase.from("question_answers").insert({
      question_id: copied.id,
      correct_option: answer.correct_option,
      explanation_en: answer.explanation_en ?? "",
      explanation_image_url: answer.explanation_image_url ?? null,
    });
    if (copyAnswerErr) {
      await supabase.from("questions").delete().eq("id", copied.id);
      return;
    }
  }

  revalidatePath("/mentor/questions");
  redirect(`/mentor/questions/${copied.id}`);
}
