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
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
            <Link href="/mentor" className="underline hover:text-slate-900">
              {ru.nav.mentorPanel}
            </Link>
            <span>/</span>
            <Link href="/mentor/questions" className="underline hover:text-slate-900">
              {ru.nav.questions}
            </Link>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">{ru.mocks.title}</h1>
        </div>
        <Link
          href="/mentor/mocks/new"
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          {ru.mocks.createButton}
        </Link>
      </header>

      {params.error && (
        <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {params.error}
        </p>
      )}

      {mocks.length === 0 ? (
        <p className="rounded-xl border border-slate-200 p-6 text-center text-sm text-slate-600">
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
                className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="break-words text-base font-semibold text-slate-900">
                      {mock.title}
                    </h2>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        mock.is_published
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {mock.is_published
                        ? ru.mocks.publishedBadge
                        : ru.mocks.draftBadge}
                    </span>
                    <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700">
                      {isMine ? ru.mocks.mineBadge : ru.mocks.otherAuthorBadge}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600">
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
                        className="rounded-lg border border-slate-300 px-3 py-1.5 hover:bg-slate-50"
                      >
                        {mock.is_published
                          ? ru.mocks.unpublishButton
                          : ru.mocks.publishButton}
                      </button>
                    </form>
                    <Link
                      href={`/mentor/mocks/${mock.id}`}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 hover:bg-slate-50"
                    >
                      {ru.buttons.edit}
                    </Link>
                    <form action={deleteMock}>
                      <input type="hidden" name="id" value={mock.id} />
                      <button
                        type="submit"
                        className="rounded-lg border border-rose-200 px-3 py-1.5 text-rose-700 hover:bg-rose-50"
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
