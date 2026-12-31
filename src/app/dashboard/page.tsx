import Link from "next/link";
import { redirect } from "next/navigation";
import { Snowfall } from "@/components/Snowfall";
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

function formatRussianToday(): string {
  const raw = new Intl.DateTimeFormat("ru-RU", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

function getFirstName(fullName: string | null | undefined, email: string | null | undefined): string {
  const trimmed = (fullName ?? "").trim();
  if (trimmed) return trimmed.split(/\s+/)[0];
  if (email) return email.split("@")[0];
  return "ученик";
}

function getMockMeta(mock: MockRow, active: AttemptSummary | undefined, finished: AttemptSummary | undefined): string {
  if (active) {
    const remainingMs = Math.max(0, Date.parse(active.expires_at) - Date.now());
    const minsLeft = Math.ceil(remainingMs / 60_000);
    return `${ru.subjects[mock.subject]} · осталось ${minsLeft} мин · ${ru.dashboard.inProgressBadge.toLowerCase()}`;
  }
  if (finished) {
    return `${ru.subjects[mock.subject]} · ${ru.dashboard.lastAttemptLabel.toLowerCase()}: ${finished.score ?? 0}% (${ru.approxScoreLabel})`;
  }
  return `${ru.subjects[mock.subject]} · ${mock.duration_minutes} ${ru.mocks.minutesSuffix} · ${mock.question_count} ${ru.mocks.questionCountSuffix}`;
}

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [{ data: profile }, { data: mocksData }, { data: attemptsData }, { data: membershipsData }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("email, full_name, role")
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
      supabase
        .from("group_members")
        .select("groups(name)")
        .eq("user_id", user.id),
    ]);

  const role = (profile?.role ?? "student") as keyof typeof ru.roles;
  const firstName = getFirstName(profile?.full_name, profile?.email ?? user.email);
  const avatarLetter = firstName.charAt(0).toUpperCase();
  const groupNames = ((membershipsData ?? []) as unknown as { groups: { name: string } | null }[])
    .map((m) => m.groups?.name?.trim())
    .filter((name): name is string => Boolean(name));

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

  const finishedAttempts = attempts.filter(
    (a) => a.status === "submitted" || a.status === "expired"
  );
  const completedMocksCount = finishedByMock.size;
  const totalMocksCount = Math.max(mocks.length, completedMocksCount);
  const progressPct =
    totalMocksCount > 0 ? Math.min(100, Math.round((completedMocksCount / totalMocksCount) * 100)) : 0;

  const avgScore =
    finishedAttempts.length > 0
      ? Math.round(
          finishedAttempts.reduce((sum, a) => sum + (a.score ?? 0), 0) /
            finishedAttempts.length
        )
      : null;

  const activeMock = mocks.find((m) => activeByMock.has(m.id)) ?? mocks[0] ?? null;

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      {/* Astana Night Hero Banner */}
      <header className="ml-hero">
        <img
          src="/images/astana-skyline.jpg"
          alt=""
          aria-hidden="true"
          className="ml-hero-img"
        />
        <div className="ml-hero-overlay" />
        <Snowfall variant="light" contained density={45} />

        <div className="relative z-20 mx-auto max-w-5xl px-4 pb-10 pt-6 sm:px-6 sm:pb-12 sm:pt-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-medium text-white/80 sm:text-sm">
              {formatRussianToday()}
            </span>

            <div className="flex flex-wrap items-center gap-2">
              {groupNames.length > 0 && (
                <span className="inline-flex items-center rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-medium text-white/95 backdrop-blur-sm">
                  {groupNames.join(", ")}
                </span>
              )}
              <span
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/30 bg-white/15 text-xs font-bold text-white backdrop-blur-sm"
                aria-hidden="true"
              >
                {avatarLetter}
              </span>
              <form action="/auth/signout" method="post">
                <button
                  type="submit"
                  className="inline-flex min-h-8 items-center rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-white/90 transition hover:bg-white/20"
                >
                  {ru.nav.logout}
                </button>
              </form>
            </div>
          </div>

          <div className="mt-7 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1.5">
              <h1 className="text-2xl font-bold tracking-tight text-white sm:text-[34px] sm:leading-tight">
                Добро пожаловать, {firstName}.
              </h1>
              <p className="text-sm text-white/80 sm:text-[15px]">
                {mocks.length === 0
                  ? ru.dashboard.noMocks
                  : `На сегодня доступно ${mocks.length} пробн${
                      mocks.length === 1 ? "ый вариант" : "ых варианта"
                    } по математике и физике.`}
              </p>
            </div>

            {activeMock && (
              <Link
                href={`/mocks/${activeMock.id}`}
                className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-[#1B3573] shadow-sm transition hover:bg-[#EEF2FA]"
              >
                {activeByMock.has(activeMock.id)
                  ? "Продолжить пробник →"
                  : "Начать пробник →"}
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-5xl space-y-6 px-4 py-7 sm:px-6 sm:py-9">
        <div className="grid gap-5 lg:grid-cols-[1fr_300px]">
          {/* Assigned Mocks Card */}
          <section className="ml-card rounded-2xl">
            <div className="flex items-center justify-between gap-2 px-5 pb-3 pt-5 sm:px-6">
              <h2 className="text-base font-bold tracking-tight text-[#0F172A]">
                Назначенные пробники
              </h2>
              <span className="text-xs font-medium text-[#64748B]">
                {mocks.length} {mocks.length === 1 ? "активный" : "активных"}
              </span>
            </div>

            {mocks.length === 0 ? (
              <div className="border-t border-[#EEF1F6] px-6 py-10 text-center text-sm text-[#64748B]">
                {ru.dashboard.noMocks}
              </div>
            ) : (
              <div className="divide-y divide-[#EEF1F6]">
                {mocks.map((mock) => {
                  const active = activeByMock.get(mock.id);
                  const finished = finishedByMock.get(mock.id);
                  const dotClass = active
                    ? "bg-[#D97706]"
                    : "bg-[#1B3573]";

                  return (
                    <article
                      key={mock.id}
                      className="flex flex-col gap-3 px-5 py-4 transition hover:bg-[#FAFBFD] sm:flex-row sm:items-center sm:justify-between sm:px-6"
                    >
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`h-2 w-2 shrink-0 rounded-full ${dotClass}`}
                            aria-hidden="true"
                          />
                          <h3 className="truncate text-[15px] font-semibold text-[#0F172A]">
                            {mock.title}
                          </h3>
                        </div>
                        <p className="pl-[18px] text-xs text-[#64748B] sm:text-[13px]">
                          {getMockMeta(mock, active, finished)}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2 pl-[18px] sm:pl-0">
                        {active ? (
                          <Link
                            href={`/mocks/${mock.id}`}
                            className="ml-btn-secondary inline-flex min-h-9 items-center justify-center rounded-lg px-4 py-1.5 text-xs font-semibold sm:text-sm"
                          >
                            {ru.buttons.resume}
                          </Link>
                        ) : finished ? (
                          <>
                            <Link
                              href={`/attempts/${finished.id}`}
                              className="ml-btn-secondary inline-flex min-h-9 items-center justify-center rounded-lg px-3.5 py-1.5 text-xs font-semibold sm:text-sm"
                            >
                              {ru.buttons.review}
                            </Link>
                            <Link
                              href={`/mocks/${mock.id}`}
                              className="ml-btn-primary inline-flex min-h-9 items-center justify-center rounded-lg px-3.5 py-1.5 text-xs font-semibold sm:text-sm"
                            >
                              {ru.buttons.retry}
                            </Link>
                          </>
                        ) : (
                          <Link
                            href={`/mocks/${mock.id}`}
                            className="ml-btn-primary inline-flex min-h-9 items-center justify-center rounded-lg px-4 py-1.5 text-xs font-semibold sm:text-sm"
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

          {/* Progress Summary Card */}
          <aside className="ml-card flex flex-col justify-between rounded-2xl p-5 sm:p-6">
            <div>
              <h2 className="text-base font-bold tracking-tight text-[#0F172A]">
                Прогресс
              </h2>

              <div className="mt-5 space-y-2">
                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <span className="text-[#64748B]">Пройдено вариантов</span>
                  <span className="font-semibold text-[#0F172A] tabular-nums">
                    {completedMocksCount} / {totalMocksCount}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#EDF1F7]">
                  <div
                    className="h-full rounded-full bg-[#1B3573] transition-all duration-500"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              <div className="mt-5 flex items-baseline justify-between border-t border-[#EEF1F6] pt-4">
                <span className="text-xs text-[#64748B] sm:text-sm">Средний балл</span>
                <span className="text-2xl font-bold text-[#1B3573] tabular-nums">
                  {avgScore !== null ? `${avgScore}%` : "—"}
                </span>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-2 border-t border-[#EEF1F6] pt-4 text-xs">
              <Link
                href="/progress"
                className="ml-btn-secondary inline-flex min-h-9 flex-1 items-center justify-center rounded-lg px-3 py-1.5 font-semibold"
              >
                {ru.nav.progress}
              </Link>
              <Link
                href="/join"
                className="ml-btn-secondary inline-flex min-h-9 items-center justify-center rounded-lg px-3 py-1.5 font-medium"
              >
                {ru.nav.joinGroup}
              </Link>
            </div>
          </aside>
        </div>

        {role !== "student" && (
          <nav className="flex flex-wrap items-center gap-2 text-sm">
            <Link
              href="/mentor"
              className="ml-btn-secondary inline-flex min-h-9 items-center rounded-lg px-3.5 py-1.5 font-medium"
            >
              {ru.nav.mentorPanel}
            </Link>
            {role === "owner" && (
              <Link
                href="/admin"
                className="ml-btn-secondary inline-flex min-h-9 items-center rounded-lg px-3.5 py-1.5 font-medium"
              >
                {ru.nav.adminPanel}
              </Link>
            )}
          </nav>
        )}
      </main>
    </div>
  );
}
