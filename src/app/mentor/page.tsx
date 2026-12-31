import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHero } from "@/components/PageHero";
import { requireMentor } from "@/lib/mentor";
import { ru } from "@/lib/i18n/ru";

interface MentorPageProps {
  searchParams: Promise<{ group?: string; mock?: string }>;
}

interface GroupRow {
  id: string;
  name: string;
}

interface MockOption {
  id: string;
  title: string;
}

interface StudentProfile {
  id: string;
  email: string;
  full_name: string;
}

interface AttemptScoreRow {
  user_id: string;
  score: number | null;
  submitted_at: string | null;
  started_at: string;
}

export default async function MentorPage({ searchParams }: MentorPageProps) {
  let ctx;
  try {
    ctx = await requireMentor();
  } catch {
    redirect("/dashboard");
  }
  const { supabase, role, email } = ctx;
  const params = await searchParams;

  const selectedGroupId = (params.group ?? "").trim();
  const selectedMockId = (params.mock ?? "").trim();

  const [{ data: groupsRaw }, { data: mocksRaw }, { data: studentsRaw }, { data: myMembershipsRaw }] =
    await Promise.all([
      supabase.from("groups").select("id, name").order("name", { ascending: true }),
      supabase
        .from("mocks")
        .select("id, title")
        .order("created_at", { ascending: false }),
      supabase
        .from("profiles")
        .select("id, email, full_name")
        .eq("role", "student")
        .order("full_name", { ascending: true }),
      supabase
        .from("group_members")
        .select("groups(name)")
        .eq("user_id", ctx.user.id),
    ]);

  const myGroupNames = ((myMembershipsRaw ?? []) as unknown as { groups: { name: string } | null }[])
    .map((m) => m.groups?.name?.trim())
    .filter((name): name is string => Boolean(name));

  const groups = (groupsRaw ?? []) as GroupRow[];
  const mocks = (mocksRaw ?? []) as MockOption[];
  let students = (studentsRaw ?? []) as StudentProfile[];

  if (selectedGroupId) {
    const { data: membersRaw } = await supabase
      .from("group_members")
      .select("user_id")
      .eq("group_id", selectedGroupId)
      .eq("member_role", "student");

    const allowedIds = new Set(
      (membersRaw ?? []).map((m) => m.user_id as string)
    );
    students = students.filter((s) => allowedIds.has(s.id));
  }

  const studentIds = students.map((s) => s.id);
  const statsByStudent = new Map<
    string,
    { lastScore: number | null; bestScore: number | null; count: number }
  >();

  if (studentIds.length > 0) {
    let attemptsQuery = supabase
      .from("attempts")
      .select("user_id, score, submitted_at, started_at")
      .in("user_id", studentIds)
      .in("status", ["submitted", "expired"])
      .order("submitted_at", { ascending: false });

    if (selectedMockId) {
      attemptsQuery = attemptsQuery.eq("mock_id", selectedMockId);
    }

    const { data: attemptsRaw } = await attemptsQuery;
    const attempts = (attemptsRaw ?? []) as AttemptScoreRow[];

    for (const a of attempts) {
      const score = a.score ?? 0;
      const current = statsByStudent.get(a.user_id);
      if (!current) {
        statsByStudent.set(a.user_id, {
          lastScore: score,
          bestScore: score,
          count: 1,
        });
      } else {
        current.count += 1;
        if (current.bestScore === null || score > current.bestScore) {
          current.bestScore = score;
        }
      }
    }
  }

  const activeStudentsCount = statsByStudent.size;

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <PageHero
        eyebrow={myGroupNames.length > 0 ? myGroupNames.join(", ") : "MentorLink"}
        title={ru.mentor.title}
        subtitle={`${ru.mentor.signedInAs}: ${email}`}
        badges={
          <>
            <span className="inline-flex items-center rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-medium text-white/95 backdrop-blur-sm">
              Учеников: {students.length}
            </span>
            {role === "owner" && (
              <Link
                href="/admin"
                className="inline-flex min-h-8 items-center rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-medium text-white/95 transition hover:bg-white/20"
              >
                {ru.nav.adminPanel}
              </Link>
            )}
            <form action="/auth/signout" method="post">
              <button
                type="submit"
                className="inline-flex min-h-8 items-center rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-white/90 transition hover:bg-white/20"
              >
                {ru.nav.logout}
              </button>
            </form>
          </>
        }
        action={
          <>
            <Link
              href="/mentor/mocks/new"
              className="inline-flex min-h-10 items-center justify-center rounded-xl bg-white px-4 py-2 text-sm font-semibold text-[#1B3573] shadow-sm transition hover:bg-[#EEF2FA]"
            >
              + Новый пробник
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex min-h-10 items-center justify-center rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/20"
            >
              {ru.nav.dashboard}
            </Link>
          </>
        }
      />

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-7 sm:px-6 sm:py-9">
        {/* Quick Access Cards */}
        <div className="grid gap-4 sm:grid-cols-3">
          <Link
            href="/mentor/questions"
            className="ml-card ml-focus group rounded-2xl p-5 transition hover:border-[#CBD6EC] hover:bg-[#F4F7FC]/60"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex h-2 w-2 rounded-full bg-[#1B3573]" />
              <span className="text-xs font-medium text-[#64748B] group-hover:text-[#1B3573]">
                Открыть →
              </span>
            </div>
            <h2 className="mt-3 text-base font-bold text-[#0F172A]">
              {ru.mentor.questionsCardTitle}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
              {ru.mentor.questionsCardDesc}
            </p>
          </Link>

          <Link
            href="/mentor/mocks"
            className="ml-card ml-focus group rounded-2xl p-5 transition hover:border-[#CBD6EC] hover:bg-[#F4F7FC]/60"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex h-2 w-2 rounded-full bg-[#D97706]" />
              <span className="text-xs font-medium text-[#64748B] group-hover:text-[#1B3573]">
                Открыть →
              </span>
            </div>
            <h2 className="mt-3 text-base font-bold text-[#0F172A]">
              {ru.mentor.mocksCardTitle}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
              {ru.mentor.mocksCardDesc}
            </p>
          </Link>

          <div className="ml-card flex flex-col justify-between rounded-2xl p-5">
            <div className="flex items-center justify-between text-xs text-[#64748B]">
              <span>Активность групп</span>
              <span className="font-semibold text-[#1B3573] tabular-nums">
                {activeStudentsCount} / {students.length}
              </span>
            </div>
            <div className="my-3 h-2 overflow-hidden rounded-full bg-[#EDF1F7]">
              <div
                className="h-full rounded-full bg-[#1B3573]"
                style={{
                  width: `${
                    students.length > 0
                      ? Math.round((activeStudentsCount / students.length) * 100)
                      : 0
                  }%`,
                }}
              />
            </div>
            <p className="text-xs text-[#64748B]">
              Сдали хотя бы один пробный вариант
            </p>
          </div>
        </div>

        {/* Results Section */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold tracking-tight text-[#0F172A]">
              {ru.mentor.resultsTitle}
            </h2>
            <span className="text-xs font-medium text-[#64748B]">
              Групп: {groups.length} · Пробников: {mocks.length}
            </span>
          </div>

          <form
            method="get"
            className="ml-card grid gap-3 rounded-2xl p-4 sm:grid-cols-3"
          >
            <select
              name="group"
              defaultValue={selectedGroupId}
              aria-label={ru.mentor.filterGroup}
              className="ml-input w-full min-w-0 rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F172A]"
            >
              <option value="">{ru.mentor.allGroups}</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>

            <select
              name="mock"
              defaultValue={selectedMockId}
              aria-label={ru.mentor.filterMock}
              className="ml-input w-full min-w-0 rounded-xl border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F172A]"
            >
              <option value="">{ru.mentor.allMocks}</option>
              {mocks.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </select>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="submit"
                className="ml-btn-primary min-h-10 flex-1 rounded-xl px-4 py-2 text-sm font-semibold"
              >
                {ru.questions.applyFilters}
              </button>
              <Link
                href="/mentor"
                className="ml-btn-secondary inline-flex min-h-10 items-center rounded-xl px-3.5 py-2 text-sm font-medium"
              >
                {ru.questions.resetFilters}
              </Link>
            </div>
          </form>

          {students.length === 0 ? (
            <p className="ml-card rounded-2xl p-8 text-center text-sm text-[#64748B]">
              {ru.mentor.noStudents}
            </p>
          ) : (
            <div className="ml-card overflow-x-auto rounded-2xl">
              <table className="w-full min-w-[580px] text-left text-sm">
                <thead className="border-b border-[#EEF1F6] bg-[#F8FAFC] text-xs text-[#64748B]">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">{ru.mentor.studentCol}</th>
                    <th className="px-5 py-3.5 font-semibold">
                      {ru.mentor.lastScoreCol}{" "}
                      <span className="font-normal text-[#94A3B8]">
                        ({ru.approxScoreLabel})
                      </span>
                    </th>
                    <th className="px-5 py-3.5 font-semibold">
                      {ru.mentor.bestScoreCol}
                    </th>
                    <th className="px-5 py-3.5 font-semibold">{ru.mentor.attemptsCountCol}</th>
                    <th className="px-5 py-3.5 text-right font-semibold">
                      {ru.mentor.actionCol}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF1F6]">
                  {students.map((student) => {
                    const stat = statsByStudent.get(student.id);
                    const displayName = student.full_name.trim() || student.email;
                    const lastScore = stat?.lastScore ?? null;
                    return (
                      <tr key={student.id} className="transition hover:bg-[#FAFBFD]">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EEF2FA] text-xs font-bold text-[#1B3573]">
                              {displayName.charAt(0).toUpperCase()}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-[#0F172A]">
                                {displayName}
                              </p>
                              {student.full_name.trim() && (
                                <p className="truncate text-xs text-[#64748B]">
                                  {student.email}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap px-5 py-4">
                          {lastScore !== null ? (
                            <span
                              className={`text-base font-bold tabular-nums ${
                                lastScore < 80 ? "text-[#D97706]" : "text-[#1B3573]"
                              }`}
                            >
                              {lastScore}%
                            </span>
                          ) : (
                            <span className="text-[#94A3B8]">—</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-5 py-4">
                          {stat ? (
                            <span className="font-bold text-[#0F172A] tabular-nums">
                              {stat.bestScore}%
                            </span>
                          ) : (
                            <span className="text-[#94A3B8]">—</span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-xs text-[#64748B]">
                          {stat ? stat.count : ru.mentor.noAttemptsYet}
                        </td>
                        <td className="whitespace-nowrap px-5 py-4 text-right">
                          <Link
                            href={`/mentor/students/${student.id}`}
                            className="ml-btn-secondary inline-flex min-h-8 items-center rounded-lg px-3 py-1 text-xs font-semibold text-[#1B3573]"
                          >
                            {ru.mentor.openStudent}
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
