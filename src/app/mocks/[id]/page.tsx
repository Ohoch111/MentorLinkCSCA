import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { MockRow } from "@/lib/mentor-types";
import {
  ExamRunner,
  type ExamQuestion,
  type ReviewPayload,
} from "./exam-runner";

export default async function MockExamPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ review?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { id } = await params;
  const { review: reviewAttemptId } = await searchParams;

  // Strictly select public question fields only (never question_answers)
  const [{ data: profile }, { data: mockData }, { data: linksData }, reviewRes] =
    await Promise.all([
      supabase.from("profiles").select("role").eq("id", user.id).single(),
      supabase
        .from("mocks")
        .select("id, title, subject, duration_minutes, question_count, is_published, author_id, created_at")
        .eq("id", id)
        .single(),
      supabase
        .from("mock_questions")
        .select(
          "position, questions(id, subject, topic, difficulty, prompt_en, image_url, option_a, option_b, option_c, option_d)"
        )
        .eq("mock_id", id)
        .order("position", { ascending: true }),
      reviewAttemptId
        ? supabase.rpc("get_attempt_review", { p_attempt_id: reviewAttemptId })
        : Promise.resolve({ data: null }),
    ]);

  const role = profile?.role ?? "student";

  if (!mockData) notFound();
  const mock = mockData as MockRow;

  if (!mock.is_published && role === "student") {
    redirect("/dashboard");
  }

  let initialReview: ReviewPayload | null = null;
  if (
    reviewRes.data &&
    (reviewRes.data as ReviewPayload).attempt?.mock_id === id
  ) {
    initialReview = reviewRes.data as ReviewPayload;
  }

  const questions: ExamQuestion[] = (linksData ?? [])
    .map((row) => {
      const q = row.questions as unknown as Omit<ExamQuestion, "position"> | null;
      if (!q) return null;
      return { position: row.position as number, ...q };
    })
    .filter((q): q is ExamQuestion => q !== null);

  return (
    <ExamRunner
      mockId={mock.id}
      mockTitle={mock.title}
      questions={questions}
      initialReview={initialReview}
    />
  );
}
