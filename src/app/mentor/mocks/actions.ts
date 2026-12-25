"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ru } from "@/lib/i18n/ru";
import { requireMentor, type SubjectType } from "@/lib/mentor";

export interface MockPayload {
  id?: string;
  title: string;
  subject: SubjectType;
  duration_minutes: number;
  is_published: boolean;
  questionIds: string[];
}

export async function saveMock(
  payload: MockPayload
): Promise<{ error?: string; id?: string }> {
  const { supabase, user, role } = await requireMentor();

  const title = payload.title.trim();
  const duration = Math.floor(Number(payload.duration_minutes));
  const uniqueIds = Array.from(new Set(payload.questionIds.filter(Boolean)));

  if (!title || !Number.isFinite(duration) || duration <= 0 || uniqueIds.length === 0) {
    return { error: ru.errors.mockRequiredFields };
  }

  if (payload.subject !== "math" && payload.subject !== "physics") {
    return { error: ru.errors.generic };
  }

  let mockId = payload.id;

  if (mockId) {
    const { data: existing } = await supabase
      .from("mocks")
      .select("author_id")
      .eq("id", mockId)
      .single();

    if (!existing) return { error: ru.errors.notFound };
    if (role !== "owner" && existing.author_id !== user.id) {
      return { error: ru.errors.forbidden };
    }

    const { error: updateErr } = await supabase
      .from("mocks")
      .update({
        title,
        subject: payload.subject,
        duration_minutes: duration,
        question_count: uniqueIds.length,
        is_published: payload.is_published,
      })
      .eq("id", mockId);

    if (updateErr) return { error: updateErr.message };

    const { error: delErr } = await supabase
      .from("mock_questions")
      .delete()
      .eq("mock_id", mockId);

    if (delErr) return { error: delErr.message };
  } else {
    const { data: inserted, error: insertErr } = await supabase
      .from("mocks")
      .insert({
        title,
        subject: payload.subject,
        duration_minutes: duration,
        question_count: uniqueIds.length,
        is_published: payload.is_published,
        author_id: user.id,
      })
      .select("id")
      .single();

    if (insertErr || !inserted) {
      return { error: insertErr?.message ?? ru.errors.generic };
    }
    mockId = inserted.id;
  }

  const rows = uniqueIds.map((question_id, idx) => ({
    mock_id: mockId!,
    question_id,
    position: idx + 1,
  }));

  const { error: linksErr } = await supabase.from("mock_questions").insert(rows);
  if (linksErr) return { error: linksErr.message };

  revalidatePath("/mentor/mocks");
  revalidatePath(`/mentor/mocks/${mockId}`);
  return { id: mockId };
}

export async function toggleMockPublished(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  const nextPublished = formData.get("nextPublished") === "true";
  if (!id) return;

  const { supabase, user, role } = await requireMentor();
  const { data: existing } = await supabase
    .from("mocks")
    .select("author_id")
    .eq("id", id)
    .single();

  if (!existing) return;
  if (role !== "owner" && existing.author_id !== user.id) return;

  await supabase
    .from("mocks")
    .update({ is_published: nextPublished })
    .eq("id", id);

  revalidatePath("/mentor/mocks");
}

export async function deleteMock(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const { supabase, user, role } = await requireMentor();
  const { data: existing } = await supabase
    .from("mocks")
    .select("author_id")
    .eq("id", id)
    .single();

  if (!existing) return;
  if (role !== "owner" && existing.author_id !== user.id) return;

  const { error } = await supabase.from("mocks").delete().eq("id", id);
  if (error) {
    redirect(`/mentor/mocks?error=${encodeURIComponent(ru.errors.mockInUse)}`);
  }

  revalidatePath("/mentor/mocks");
}
