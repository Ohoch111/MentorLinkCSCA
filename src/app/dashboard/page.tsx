import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ru } from "@/lib/i18n/ru";
import type { MockRow } from "@/lib/mentor-types";

interface AttemptSummary {
  id: string;
  mock_id: string;
  status: "in_progress" | "submitted" | "expired";
  score: number | null;
  started_at: string;
  expires_at: string;
}

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: profile }, { data: mocksData }, { data: attemptsData }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("email, role")
        .eq("id", user.id)
        .single(),
      supabase
        .from("mocks")
        .select("id, title, subject, duration_minutes, question_count, is_published, author_id, created_at")
        .eq("is_published", true)
        .order("created_at", { ascending: false }),
      supabase
        .from("attempts")
        .select("id, mock_id, status, score, started_at, expires_at")
        .eq("user_id", user.id)
        .order("started_at", { ascending: false }),
    ]);

  const role = (profile?.role ?? "student") as keyof typeof ru.roles;

  const mocks = (mocksData ?? []) as MockRow[];
  const attempts = (attemptsData ?? []) as AttemptSummary[];

  const activeByMock = new Map<string, AttemptSummary>();
  const finishedByMock = new Map<string, AttemptSummary>();
  for (const a of attempts) {
    if (a.status === "in_progress" && !activeByMock.has(a.mock_id)) {
      activeByMock.set(a.mock_id, a);
    } else if (
      (a.status === "submitted" || a.status === "expired") &&
      !finishedByMock.has(a.mock_id)
    ) {
      finishedByMock.set(a.mock_id, a);
    }
  }

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight">{ru.dashboard.title}</h1>
          <p className="break-words text-sm text-slate-600">
            {ru.dashboard.signedInAs}: {profile?.email ?? user.email} ({ru.roles[role]})
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <Link href="/progress" className="text-slate-700 underline hover:text-slate-900">
            {ru.nav.progress}
          </Link>
          <Link href="/join" className="text-slate-700 underline hover:text-slate-900">
            {ru.nav.joinGroup}
          </Link>
          {role !== "student" && (
            <Link href="/mentor" className="text-slate-700 underline hover:text-slate-900">
              {ru.nav.mentorPanel}
            </Link>
          )}
          {role === "owner" && (
            <Link href="/admin" className="text-slate-700 underline hover:text-slate-900">
              {ru.nav.adminPanel}
            </Link>
          )}
          <form action="/auth/signout" method="post">
            <button
              type="submit"
              className="rounded-lg border border-slate-300 px-3 py-1.5 hover:bg-slate-50"
            >
              {ru.nav.logout}
            </button>
          </form>
        </div>
      </header>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">
          {ru.dashboard.mocksTitle}
        </h2>

        {mocks.length === 0 ? (
          <p className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-center text-sm text-slate-600">
            {ru.dashboard.noMocks}
          </p>
        ) : (
          <div className="space-y-3">
            {mocks.map((mock) => {
              const active = activeByMock.get(mock.id);
              const finished = finishedByMock.get(mock.id);

              return (
                <article
                  key={mock.id}
                  className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="break-words text-base font-semibold text-slate-900">
                        {mock.title}
                      </h3>
                      {active && (
                        <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                          {ru.dashboard.inProgressBadge}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-600">
                      {ru.subjects[mock.subject]} · {mock.question_count}{" "}
                      {ru.mocks.questionCountSuffix} · {mock.duration_minutes}{" "}
                      {ru.mocks.minutesSuffix}
                    </p>
                    {!active && finished && (
                      <p className="text-xs text-slate-500">
                        {ru.dashboard.lastAttemptLabel}:{" "}
                        {ru.attemptStatus[finished.status]} ·{" "}
                        <span className="font-semibold text-slate-800">
                          {finished.score ?? 0}%
                        </span>{" "}
                        ({ru.approxScoreLabel})
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2 text-sm">
                    {active ? (
                      <Link
                        href={`/mocks/${mock.id}`}
                        className="inline-flex min-h-11 items-center rounded-lg bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-800"
                      >
                        {ru.buttons.resume}
                      </Link>
                    ) : finished ? (
                      <>
                        <Link
                          href={`/attempts/${finished.id}`}
                          className="inline-flex min-h-11 items-center rounded-lg border border-slate-300 px-4 py-2 text-slate-800 hover:bg-slate-50"
                        >
                          {ru.buttons.review}
                        </Link>
                        <Link
                          href={`/mocks/${mock.id}`}
                          className="inline-flex min-h-11 items-center rounded-lg bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-800"
                        >
                          {ru.buttons.retry}
                        </Link>
                      </>
                    ) : (
                      <Link
                        href={`/mocks/${mock.id}`}
                        className="inline-flex min-h-11 items-center rounded-lg bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-800"
                      >
                        {ru.buttons.start}
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <p className="text-xs text-slate-500">
        {ru.dashboard.joinHint}{" "}
        <Link href="/join" className="text-slate-700 underline hover:text-slate-900">
          {ru.nav.joinGroup}
        </Link>
      </p>
    </main>
  );
}
