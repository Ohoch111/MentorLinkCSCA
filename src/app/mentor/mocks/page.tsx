import Link from "next/link";
import { redirect } from "next/navigation";
import { ru } from "@/lib/i18n/ru";
import { requireMentor, type MockRow } from "@/lib/mentor";
import { deleteMock, toggleMockPublished } from "./actions";

export default async function MentorMocksPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  let ctx;
  try {
    ctx = await requireMentor();
  } catch {
    redirect("/dashboard");
  }
  const { supabase, user, role } = ctx;
  const params = await searchParams;

  const { data } = await supabase
    .from("mocks")
    .select("*")
    .order("created_at", { ascending: false });

  const mocks = (data ?? []) as MockRow[];

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:py-8">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E4E4E7] pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-sm text-[#71717A]">
            <Link href="/mentor" className="ml-focus rounded font-medium text-[#1A3270] hover:underline">
              {ru.nav.mentorPanel}
            </Link>
            <span>/</span>
            <Link href="/mentor/questions" className="ml-focus rounded font-medium text-[#1A3270] hover:underline">
              {ru.nav.questions}
            </Link>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111827]">{ru.mocks.title}</h1>
        </div>
        <Link
          href="/mentor/mocks/new"
          className="ml-btn-primary inline-flex min-h-10 items-center rounded-lg px-4 py-2 text-sm font-medium"
        >
          {ru.mocks.createButton}
        </Link>
      </header>

      {params.error && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {params.error}
        </p>
      )}

      {mocks.length === 0 ? (
        <p className="rounded-xl border border-[#E4E4E7] bg-white p-6 text-center text-sm text-[#52525B]">
          {ru.mocks.empty}
        </p>
      ) : (
        <div className="space-y-3">
          {mocks.map((mock) => {
            const canEdit = role === "owner" || mock.author_id === user.id;
            const isMine = mock.author_id === user.id;

            return (
              <article
                key={mock.id}
                className="ml-card flex flex-col gap-3 rounded-xl p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="break-words text-base font-semibold text-[#111827]">
                      {mock.title}
                    </h2>
                    <span
                      className={`rounded-md border px-2 py-0.5 text-xs font-medium ${
                        mock.is_published
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-[#E4E4E7] bg-[#F4F4F5] text-[#52525B]"
                      }`}
                    >
                      {mock.is_published
                        ? ru.mocks.publishedBadge
                        : ru.mocks.draftBadge}
                    </span>
                    <span className="rounded-md border border-[#CBD6EC] bg-[#EEF2FA] px-2 py-0.5 text-xs font-medium text-[#1A3270]">
                      {isMine ? ru.mocks.mineBadge : ru.mocks.otherAuthorBadge}
                    </span>
                  </div>
                  <p className="text-sm text-[#52525B]">
                    {ru.subjects[mock.subject]} · {mock.question_count}{" "}
                    {ru.mocks.questionCountSuffix} · {mock.duration_minutes}{" "}
                    {ru.mocks.minutesSuffix}
                  </p>
                </div>

                {canEdit && (
                  <div className="flex shrink-0 flex-wrap items-center gap-2 text-sm">
                    <form action={toggleMockPublished}>
                      <input type="hidden" name="id" value={mock.id} />
                      <input
                        type="hidden"
                        name="nextPublished"
                        value={String(!mock.is_published)}
                      />
                      <button
                        type="submit"
                        className="ml-btn-secondary min-h-9 rounded-lg px-3 py-1.5 font-medium"
                      >
                        {mock.is_published
                          ? ru.mocks.unpublishButton
                          : ru.mocks.publishButton}
                      </button>
                    </form>
                    <Link
                      href={`/mentor/mocks/${mock.id}`}
                      className="ml-btn-secondary inline-flex min-h-9 items-center rounded-lg px-3 py-1.5 font-medium"
                    >
                      {ru.buttons.edit}
                    </Link>
                    <form action={deleteMock}>
                      <input type="hidden" name="id" value={mock.id} />
                      <button
                        type="submit"
                        className="ml-focus min-h-9 rounded-lg border border-red-200 bg-white px-3 py-1.5 font-medium text-red-700 hover:bg-red-50"
                      >
                        {ru.buttons.delete}
                      </button>
                    </form>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </main>
  );
}
