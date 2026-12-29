import Link from "next/link";
import { redirect } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";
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
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-6 sm:py-8">
      <header className="space-y-4 border-b border-[#E4E4E7] pb-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-2">
            <BrandLogo subtitle={ru.dashboard.title} />
            <p className="break-words text-sm text-[#52525B]">
              {ru.dashboard.signedInAs}: {profile?.email ?? user.email} ({ru.roles[role]})
            </p>
          </div>
          <form action="/auth/signout" method="post">
            <button
              type="submit"
              className="ml-btn-secondary min-h-10 rounded-lg px-3.5 py-1.5 text-sm font-medium"
            >
              {ru.nav.logout}
            </button>
          </form>
        </div>

        <nav className="flex flex-wrap items-center gap-2 text-sm">
          <Link
            href="/progress"
            className="ml-btn-secondary inline-flex min-h-9 items-center rounded-lg px-3 py-1.5 font-medium"
          >
            {ru.nav.progress}
          </Link>
          <Link
            href="/join"
            className="ml-btn-secondary inline-flex min-h-9 items-center rounded-lg px-3 py-1.5 font-medium"
          >
            {ru.nav.joinGroup}
          </Link>
          {role !== "student" && (
            <Link
              href="/mentor"
              className="ml-btn-secondary inline-flex min-h-9 items-center rounded-lg px-3 py-1.5 font-medium"
            >
              {ru.nav.mentorPanel}
            </Link>
          )}
          {role === "owner" && (
            <Link
              href="/admin"
              className="ml-btn-secondary inline-flex min-h-9 items-center rounded-lg px-3 py-1.5 font-medium"
            >
              {ru.nav.adminPanel}
            </Link>
          )}
        </nav>
      </header>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight text-[#111827]">
          {ru.dashboard.mocksTitle}
        </h2>

        {mocks.length === 0 ? (
          <p className="rounded-xl border border-[#E4E4E7] bg-white p-6 text-center text-sm text-[#52525B]">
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
                  className="ml-card flex flex-col gap-4 rounded-xl p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="break-words text-base font-semibold text-[#111827]">
                        {mock.title}
                      </h3>
                      {active && (
                        <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
                          {ru.dashboard.inProgressBadge}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-[#52525B]">
                      {ru.subjects[mock.subject]} · {mock.question_count}{" "}
                      {ru.mocks.questionCountSuffix} · {mock.duration_minutes}{" "}
                      {ru.mocks.minutesSuffix}
                    </p>
                    {!active && finished && (
                      <p className="text-xs text-[#71717A]">
                        {ru.dashboard.lastAttemptLabel}:{" "}
                        {ru.attemptStatus[finished.status]} ·{" "}
                        <span className="font-semibold text-[#1A3270]">
                          {finished.score ?? 0}%
                        </span>{" "}
                        ({ru.approxScoreLabel})
                      </p>
                    )}
                  </div>

                  <div className="flex w-full shrink-0 flex-col gap-2 text-sm sm:w-auto sm:flex-row sm:items-center">
                    {active ? (
                      <Link
                        href={`/mocks/${mock.id}`}
                        className="ml-btn-primary inline-flex min-h-11 items-center justify-center rounded-lg px-4 py-2 font-medium"
                      >
                        {ru.buttons.resume}
                      </Link>
                    ) : finished ? (
                      <>
                        <Link
                          href={`/attempts/${finished.id}`}
                          className="ml-btn-secondary inline-flex min-h-11 items-center justify-center rounded-lg px-4 py-2 font-medium"
                        >
                          {ru.buttons.review}
                        </Link>
                        <Link
                          href={`/mocks/${mock.id}`}
                          className="ml-btn-primary inline-flex min-h-11 items-center justify-center rounded-lg px-4 py-2 font-medium"
                        >
                          {ru.buttons.retry}
                        </Link>
                      </>
                    ) : (
                      <Link
                        href={`/mocks/${mock.id}`}
                        className="ml-btn-primary inline-flex min-h-11 items-center justify-center rounded-lg px-4 py-2 font-medium"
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

      <p className="text-xs text-[#71717A]">
        {ru.dashboard.joinHint}{" "}
        <Link href="/join" className="font-medium text-[#1A3270] hover:underline">
          {ru.nav.joinGroup}
        </Link>
      </p>
    </main>
  );
}
