import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireMentor } from "@/lib/mentor";
import { ru } from "@/lib/i18n/ru";
import { aggregateTopics, formatDate, formatDuration } from "@/lib/analytics";
import type { SubjectType } from "@/lib/mentor-types";

interface StudentAttemptRow {
  id: string;
  mock_id: string;
  status: "in_progress" | "submitted" | "expired";
  started_at: string;
  submitted_at: string | null;
  time_spent_sec: number | null;
  total_questions: number;
  correct_count: number | null;
  score: number | null;
  mocks: { title: string; subject: SubjectType } | null;
}

interface GroupLinkRow {
  groups: { id: string; name: string } | null;
}

const CHART_W = 560;
const CHART_H = 180;
const PAD_LEFT = 40;
const PAD_RIGHT = 20;
const PAD_TOP = 20;
const PAD_BOTTOM = 28;
const PLOT_W = CHART_W - PAD_LEFT - PAD_RIGHT;
const PLOT_H = CHART_H - PAD_TOP - PAD_BOTTOM;

export default async function MentorStudentDetailPage({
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
  const { supabase } = ctx;
  const { id } = await params;

  const { data: student, error: studentError } = await supabase
    .from("profiles")
    .select("id, email, full_name, role")
    .eq("id", id)
    .maybeSingle();

  if (studentError || !student) {
    notFound();
  }

  const [{ data: groupLinksRaw }, { data: attemptsRaw }] = await Promise.all([
    supabase
      .from("group_members")
      .select("groups(id, name)")
      .eq("user_id", id),
    supabase
      .from("attempts")
      .select(
        "id, mock_id, status, started_at, submitted_at, time_spent_sec, total_questions, correct_count, score, mocks(title, subject)"
      )
      .eq("user_id", id)
      .order("started_at", { ascending: false }),
  ]);

  const groupNames = ((groupLinksRaw ?? []) as unknown as GroupLinkRow[])
    .map((row) => row.groups?.name)
    .filter((name): name is string => Boolean(name));

  const attempts = (attemptsRaw ?? []) as unknown as StudentAttemptRow[];
  const finished = attempts.filter(
    (a) => a.status === "submitted" || a.status === "expired"
  );
  const finishedIds = finished.map((a) => a.id);

  let topicStats = aggregateTopics([]);
  if (finishedIds.length > 0) {
    const { data: answersRaw } = await supabase
      .from("attempt_answers")
      .select("topic_snapshot, is_correct")
      .in("attempt_id", finishedIds);
    topicStats = aggregateTopics(
      (answersRaw ?? []) as { topic_snapshot: string | null; is_correct: boolean | null }[]
    );
  }

  const scores = finished.map((a) => a.score ?? 0);
  const lastScore = scores.length > 0 ? scores[0] : null;
  const bestScore = scores.length > 0 ? Math.max(...scores) : null;
  const avgScore =
    scores.length > 0
      ? Math.round(scores.reduce((sum, s) => sum + s, 0) / scores.length)
      : null;

  const chartPoints = [...finished].reverse().map((a, idx, arr) => {
    const score = a.score ?? 0;
    const x =
      arr.length === 1
        ? PAD_LEFT + PLOT_W / 2
        : PAD_LEFT + (idx / (arr.length - 1)) * PLOT_W;
    const y = PAD_TOP + (1 - Math.max(0, Math.min(100, score)) / 100) * PLOT_H;
    return {
      id: a.id,
      x,
      y,
      score,
      label: a.mocks?.title ?? "—",
      date: formatDate(a.submitted_at ?? a.started_at),
    };
  });

  const displayName = student.full_name?.trim() || student.email;

  return (
    <main className="mx-auto max-w-4xl space-y-8 px-4 py-6 sm:py-8">
      <header className="space-y-2 border-b border-[#E5E9F2] pb-4">
        <div className="text-sm text-[#64748B]">
          <Link href="/mentor" className="ml-focus rounded font-medium text-[#1B3573] hover:underline">
            {ru.studentDetail.backToMentor}
          </Link>
        </div>
        <h1 className="break-words text-2xl font-bold tracking-tight text-[#0F172A]">{displayName}</h1>
        {student.full_name?.trim() && (
          <p className="break-words text-sm text-[#64748B]">{student.email}</p>
        )}
        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
          <span className="text-[#64748B]">{ru.studentDetail.groupsLabel}:</span>
          {groupNames.length === 0 ? (
            <span className="text-[#94A3B8]">{ru.studentDetail.noGroups}</span>
          ) : (
            groupNames.map((name) => (
              <span
                key={name}
                className="max-w-full break-words rounded-md border border-[#CBD6EC] bg-[#EEF2FA] px-2.5 py-0.5 font-medium text-[#1B3573]"
              >
                {name}
              </span>
            ))
          )}
        </div>
      </header>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="ml-card rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-[#1B3573]">
            {lastScore !== null ? `${lastScore}%` : "—"}
          </p>
          <p className="text-xs text-[#64748B]">
            {ru.studentDetail.lastScoreLabel}
          </p>
          <p className="text-[11px] text-[#64748B]">{ru.approxScoreLabel}</p>
        </div>
        <div className="ml-card rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-[#0F172A]">
            {bestScore !== null ? `${bestScore}%` : "—"}
          </p>
          <p className="text-xs text-[#64748B]">
            {ru.studentDetail.bestScoreLabel}
          </p>
          <p className="text-[11px] text-[#64748B]">{ru.approxScoreLabel}</p>
        </div>
        <div className="ml-card rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-[#0F172A]">
            {avgScore !== null ? `${avgScore}%` : "—"}
          </p>
          <p className="text-xs text-[#64748B]">
            {ru.studentDetail.avgScoreLabel}
          </p>
          <p className="text-[11px] text-[#64748B]">{ru.approxScoreLabel}</p>
        </div>
        <div className="ml-card rounded-xl p-4 text-center">
          <p className="text-2xl font-bold text-[#0F172A]">{finished.length}</p>
          <p className="text-xs text-[#64748B]">
            {ru.studentDetail.attemptsCountLabel}
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold tracking-tight text-[#0F172A]">
            {ru.studentDetail.scoreHistoryTitle}
          </h2>
          <span className="text-xs text-[#64748B]">
            {ru.studentDetail.chartAxisHint} · {ru.approxScoreLabel}
          </span>
        </div>

        {chartPoints.length === 0 ? (
          <p className="rounded-xl border border-[#E5E9F2] bg-white p-5 text-center text-sm text-[#64748B]">
            {ru.studentDetail.noHistory}
          </p>
        ) : (
          <div className="ml-card rounded-xl p-4">
            <svg
              viewBox={`0 0 ${CHART_W} ${CHART_H}`}
              className="h-auto w-full"
              role="img"
              aria-label={ru.studentDetail.scoreHistoryTitle}
            >
              {[0, 50, 100].map((tick) => {
                const y = PAD_TOP + (1 - tick / 100) * PLOT_H;
                return (
                  <g key={tick}>
                    <line
                      x1={PAD_LEFT}
                      y1={y}
                      x2={CHART_W - PAD_RIGHT}
                      y2={y}
                      stroke="#E5E9F2"
                      strokeDasharray={tick === 0 ? undefined : "4 4"}
                    />
                    <text
                      x={PAD_LEFT - 8}
                      y={y + 4}
                      textAnchor="end"
                      fontSize="11"
                      fill="#64748B"
                    >
                      {tick}%
                    </text>
                  </g>
                );
              })}

              {chartPoints.length >= 2 && (
                <polyline
                  fill="none"
                  stroke="#1B3573"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  points={chartPoints.map((p) => `${p.x},${p.y}`).join(" ")}
                />
              )}

              {chartPoints.map((p, idx) => (
                <g key={p.id}>
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r="4.5"
                    fill="#1B3573"
                    stroke="#ffffff"
                    strokeWidth="1.5"
                  >
                    <title>
                      {p.label} · {p.date} · {p.score}% ({ru.approxScoreLabel})
                    </title>
                  </circle>
                  {chartPoints.length <= 12 && (
                    <text
                      x={p.x}
                      y={Math.max(12, p.y - 9)}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="600"
                      fill="#1B3573"
                    >
                      {p.score}%
                    </text>
                  )}
                  <text
                    x={p.x}
                    y={CHART_H - 8}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#64748B"
                  >
                    #{idx + 1}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight text-[#0F172A]">
          {ru.studentDetail.topicsTitle}
        </h2>
        {topicStats.length === 0 ? (
          <p className="rounded-xl border border-[#E5E9F2] bg-white p-5 text-center text-sm text-[#64748B]">
            {ru.studentDetail.noHistory}
          </p>
        ) : (
          <div className="space-y-2">
            {topicStats.map((item) => (
              <div
                key={item.topic}
                className="ml-card space-y-2 rounded-xl p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="min-w-0 break-words font-medium text-[#0F172A]">
                    {item.topic}
                  </span>
                  <span className="text-[#64748B]">
                    <span className="font-semibold text-[#1B3573]">
                      {item.accuracy}%
                    </span>{" "}
                    · {item.correct}/{item.total}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#F1F5F9]">
                  <div
                    className={`h-full rounded-full ${
                      item.accuracy >= 80
                        ? "bg-emerald-600"
                        : item.accuracy >= 50
                        ? "bg-amber-500"
                        : "bg-red-600"
                    }`}
                    style={{ width: `${item.accuracy}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold tracking-tight text-[#0F172A]">
          {ru.studentDetail.attemptsTitle}
        </h2>
        {attempts.length === 0 ? (
          <p className="rounded-xl border border-[#E5E9F2] bg-white p-5 text-center text-sm text-[#64748B]">
            {ru.studentDetail.noAttempts}
          </p>
        ) : (
          <div className="ml-card overflow-x-auto rounded-2xl">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="border-b border-[#E5E9F2] bg-[#F8FAFC] text-xs text-[#64748B]">
                <tr>
                  <th className="px-4 py-3 font-medium">{ru.progress.mockCol}</th>
                  <th className="px-4 py-3 font-medium">{ru.progress.dateCol}</th>
                  <th className="px-4 py-3 font-medium">{ru.progress.statusCol}</th>
                  <th className="px-4 py-3 font-medium">
                    {ru.progress.scoreCol}{" "}
                    <span className="font-normal text-[#64748B]">
                      ({ru.approxScoreLabel})
                    </span>
                  </th>
                  <th className="px-4 py-3 font-medium">{ru.progress.timeCol}</th>
                  <th className="px-4 py-3 font-medium" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {attempts.map((a) => {
                  const isFinished =
                    a.status === "submitted" || a.status === "expired";
                  return (
                    <tr key={a.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-4 py-3 font-medium text-[#0F172A]">
                        {a.mocks?.title ?? "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-[#64748B]">
                        {formatDate(a.submitted_at ?? a.started_at)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium ${
                            a.status === "expired"
                              ? "border-amber-200 bg-amber-50 text-amber-800"
                              : a.status === "submitted"
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-[#E5E9F2] bg-[#F1F5F9] text-[#64748B]"
                          }`}
                        >
                          {ru.attemptStatus[a.status]}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-[#0F172A]">
                        {isFinished ? (
                          <>
                            <span className="font-semibold text-[#1B3573]">{a.score ?? 0}%</span>{" "}
                            <span className="text-xs text-[#64748B]">
                              ({a.correct_count ?? 0}/{a.total_questions})
                            </span>
                          </>
                        ) : (
                          <span className="text-[#94A3B8]">—</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-[#64748B]">
                        {isFinished ? formatDuration(a.time_spent_sec) : "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        {isFinished ? (
                          <Link
                            href={`/attempts/${a.id}`}
                            className="ml-focus rounded font-medium text-[#1B3573] hover:underline"
                          >
                            {ru.progress.openReview}
                          </Link>
                        ) : (
                          <span className="text-xs text-[#94A3B8]">—</span>
                        )}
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
