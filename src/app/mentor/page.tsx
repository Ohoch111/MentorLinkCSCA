import Link from "next/link";
import { redirect } from "next/navigation";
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

  const [{ data: groupsRaw }, { data: mocksRaw }, { data: studentsRaw }] =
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
    ]);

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

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight">{ru.mentor.title}</h1>
          <p className="break-words text-sm text-slate-600">
            {ru.mentor.signedInAs}: {email} ({ru.roles[role]})
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm">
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

      <div className="grid gap-4 sm:grid-cols-2">
        <Link
          href="/mentor/questions"
          className="rounded-xl border border-slate-200 bg-white p-5 transition hover:border-slate-400 hover:bg-slate-50"
        >
          <h2 className="text-base font-semibold text-slate-900">
            {ru.mentor.questionsCardTitle}
          </h2>
          <p className="mt-1 text-sm text-slate-600">{ru.mentor.questionsCardDesc}</p>
        </Link>
        <Link
          href="/mentor/mocks"
          className="rounded-xl border border-slate-200 bg-white p-5 transition hover:border-slate-400 hover:bg-slate-50"
        >
          <h2 className="text-base font-semibold text-slate-900">
            {ru.mentor.mocksCardTitle}
          </h2>
          <p className="mt-1 text-sm text-slate-600">{ru.mentor.mocksCardDesc}</p>
        </Link>
      </div>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">
          {ru.mentor.resultsTitle}
        </h2>

        <form
          method="get"
          className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3"
        >
          <select
            name="group"
            defaultValue={selectedGroupId}
            aria-label={ru.mentor.filterGroup}
            className="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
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
            className="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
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
              className="flex-1 rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              {ru.questions.applyFilters}
            </button>
            <Link
              href="/mentor"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
            >
              {ru.questions.resetFilters}
            </Link>
          </div>
        </form>

        {students.length === 0 ? (
          <p className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-600">
            {ru.mentor.noStudents}
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-medium">{ru.mentor.studentCol}</th>
                  <th className="px-4 py-3 font-medium">
                    {ru.mentor.lastScoreCol}{" "}
                    <span className="font-normal text-slate-400">
                      ({ru.approxScoreLabel})
                    </span>
                  </th>
                  <th className="px-4 py-3 font-medium">
                    {ru.mentor.bestScoreCol}{" "}
                    <span className="font-normal text-slate-400">
                      ({ru.approxScoreLabel})
                    </span>
                  </th>
                  <th className="px-4 py-3 font-medium">{ru.mentor.attemptsCountCol}</th>
                  <th className="px-4 py-3 text-right font-medium">
                    {ru.mentor.actionCol}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((student) => {
                  const stat = statsByStudent.get(student.id);
                  const displayName = student.full_name.trim() || student.email;
                  return (
                    <tr key={student.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{displayName}</p>
                        {student.full_name.trim() && (
                          <p className="text-xs text-slate-500">{student.email}</p>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-900">
                        {stat ? (
                          <span className="font-semibold">{stat.lastScore}%</span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-900">
                        {stat ? (
                          <span className="font-semibold">{stat.bestScore}%</span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-700">
                        {stat ? stat.count : ru.mentor.noAttemptsYet}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <Link
                          href={`/mentor/students/${student.id}`}
                          className="font-medium text-slate-900 underline hover:text-slate-700"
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
  );
}
