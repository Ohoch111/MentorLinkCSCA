import Link from "next/link";
import { redirect } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";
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
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:py-8">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E4E4E7] pb-5">
        <div className="min-w-0 space-y-2">
          <BrandLogo subtitle={ru.mentor.title} />
          <p className="break-words text-sm text-[#52525B]">
            {ru.mentor.signedInAs}: {email} ({ru.roles[role]})
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {role === "owner" && (
            <Link href="/admin" className="ml-btn-secondary inline-flex min-h-9 items-center rounded-lg px-3 py-1.5 font-medium">
              {ru.nav.adminPanel}
            </Link>
          )}
          <form action="/auth/signout" method="post">
            <button
              type="submit"
              className="ml-btn-secondary min-h-9 rounded-lg px-3 py-1.5 font-medium"
            >
              {ru.nav.logout}
            </button>
          </form>
        </div>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        <Link
          href="/mentor/questions"
          className="ml-card ml-focus rounded-xl p-5 transition hover:border-[#CBD6EC] hover:bg-[#F4F7FC]"
        >
          <h2 className="text-base font-semibold text-[#1A3270]">
            {ru.mentor.questionsCardTitle}
          </h2>
          <p className="mt-1 text-sm text-[#52525B]">{ru.mentor.questionsCardDesc}</p>
        </Link>
        <Link
          href="/mentor/mocks"
          className="ml-card ml-focus rounded-xl p-5 transition hover:border-[#CBD6EC] hover:bg-[#F4F7FC]"
        >
          <h2 className="text-base font-semibold text-[#1A3270]">
            {ru.mentor.mocksCardTitle}
          </h2>
          <p className="mt-1 text-sm text-[#52525B]">{ru.mentor.mocksCardDesc}</p>
        </Link>
      </div>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold tracking-tight text-[#111827]">
          {ru.mentor.resultsTitle}
        </h2>

        <form
          method="get"
          className="ml-card grid gap-3 rounded-xl bg-[#FAFAFA] p-4 sm:grid-cols-3"
        >
          <select
            name="group"
            defaultValue={selectedGroupId}
            aria-label={ru.mentor.filterGroup}
            className="ml-input w-full min-w-0 rounded-lg border border-[#D4D4D8] bg-white px-3 py-2 text-sm text-[#111827]"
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
            className="ml-input w-full min-w-0 rounded-lg border border-[#D4D4D8] bg-white px-3 py-2 text-sm text-[#111827]"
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
              className="ml-btn-primary min-h-10 flex-1 rounded-lg px-3 py-2 text-sm font-medium"
            >
              {ru.questions.applyFilters}
            </button>
            <Link
              href="/mentor"
              className="ml-btn-secondary inline-flex min-h-10 items-center rounded-lg px-3 py-2 text-sm font-medium"
            >
              {ru.questions.resetFilters}
            </Link>
          </div>
        </form>

        {students.length === 0 ? (
          <p className="rounded-xl border border-[#E4E4E7] bg-white p-6 text-center text-sm text-[#52525B]">
            {ru.mentor.noStudents}
          </p>
        ) : (
          <div className="ml-card overflow-x-auto rounded-xl">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="border-b border-[#E4E4E7] bg-[#FAFAFA] text-xs text-[#52525B]">
                <tr>
                  <th className="px-4 py-3 font-medium">{ru.mentor.studentCol}</th>
                  <th className="px-4 py-3 font-medium">
                    {ru.mentor.lastScoreCol}{" "}
                    <span className="font-normal text-[#71717A]">
                      ({ru.approxScoreLabel})
                    </span>
                  </th>
                  <th className="px-4 py-3 font-medium">
                    {ru.mentor.bestScoreCol}{" "}
                    <span className="font-normal text-[#71717A]">
                      ({ru.approxScoreLabel})
                    </span>
                  </th>
                  <th className="px-4 py-3 font-medium">{ru.mentor.attemptsCountCol}</th>
                  <th className="px-4 py-3 text-right font-medium">
                    {ru.mentor.actionCol}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4F4F5]">
                {students.map((student) => {
                  const stat = statsByStudent.get(student.id);
                  const displayName = student.full_name.trim() || student.email;
                  return (
                    <tr key={student.id} className="hover:bg-[#FAFAFA]">
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#111827]">{displayName}</p>
                        {student.full_name.trim() && (
                          <p className="text-xs text-[#71717A]">{student.email}</p>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-[#111827]">
                        {stat ? (
                          <span className="font-semibold text-[#1A3270]">{stat.lastScore}%</span>
                        ) : (
                          <span className="text-[#A1A1AA]">—</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-[#111827]">
                        {stat ? (
                          <span className="font-semibold text-[#111827]">{stat.bestScore}%</span>
                        ) : (
                          <span className="text-[#A1A1AA]">—</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-[#52525B]">
                        {stat ? stat.count : ru.mentor.noAttemptsYet}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        <Link
                          href={`/mentor/students/${student.id}`}
                          className="ml-focus rounded font-medium text-[#1A3270] hover:underline"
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
