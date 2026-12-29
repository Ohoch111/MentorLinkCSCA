import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ru } from "@/lib/i18n/ru";
import { requireMentor, type MockRow } from "@/lib/mentor";
import { MockForm, type SelectableQuestion } from "../mock-form";

export default async function EditMockPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  let ctx;
  try {
    ctx = await requireMentor();
  } catch {
    redirect("/dashboard");
  }
  const { supabase, user, role } = ctx;
  const { id } = await params;

  const { data: mockData } = await supabase
    .from("mocks")
    .select("*")
    .eq("id", id)
    .single();

  if (!mockData) notFound();
  const mock = mockData as MockRow;

  if (role !== "owner" && mock.author_id !== user.id) {
    redirect("/mentor/mocks");
  }

  const [{ data: links }, { data: qData }] = await Promise.all([
    supabase
      .from("mock_questions")
      .select("question_id, position")
      .eq("mock_id", id)
      .order("position", { ascending: true }),
    supabase
      .from("questions")
      .select("id, subject, topic, difficulty, prompt_en")
      .eq("is_archived", false)
      .order("created_at", { ascending: false }),
  ]);

  const questionIds = (links ?? []).map((row) => row.question_id as string);
  const questions = (qData ?? []) as SelectableQuestion[];

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:py-8">
      <header className="space-y-1 border-b border-[#E4E4E7] pb-4">
        <Link
          href="/mentor/mocks"
          className="ml-focus rounded text-sm font-medium text-[#1A3270] hover:underline"
        >
          ← {ru.mocks.title}
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-[#111827]">{ru.mocks.editTitle}</h1>
      </header>

      <MockForm
        questions={questions}
        initial={{
          id: mock.id,
          title: mock.title,
          subject: mock.subject,
          duration_minutes: mock.duration_minutes,
          is_published: mock.is_published,
          questionIds,
        }}
      />
    </main>
  );
}
