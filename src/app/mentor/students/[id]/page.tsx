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
      <header className="space-y-2 border-b border-slate-200 pb-4">
        <div className="text-sm text-slate-600">
          <Link href="/mentor" className="underline hover:text-slate-900">
            {ru.studentDetail.backToMentor}
          </Link>
        </div>
        <h1 className="break-words text-2xl font-bold tracking-tight">{displayName}</h1>
        {student.full_name?.trim() && (
          <p className="break-words text-sm text-slate-600">{student.email}</p>
        )}
        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
          <span className="text-slate-500">{ru.studentDetail.groupsLabel}:</span>
          {groupNames.length === 0 ? (
            <span className="text-slate-400">{ru.studentDetail.noGroups}</span>
          ) : (
            groupNames.map((name) => (
              <span
                key={name}
                className="max-w-full break-words rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-medium text-slate-700"
              >
                {name}
              </span>
            ))
          )}
        </div>
      </header>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 text-center">
          <p className="text-2xl font-bold text-slate-900">
            {lastScore !== null ? `${lastScore}%` : "—"}
          </p>
          <p className="text-xs text-slate-500">
            {ru.studentDetail.lastScoreLabel}
          </p>
          <p className="text-[11px] text-slate-400">{ru.approxScoreLabel}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 text-center">
          <p className="text-2xl font-bold text-slate-900">
            {bestScore !== null ? `${bestScore}%` : "—"}
          </p>
          <p className="text-xs text-slate-500">
            {ru.studentDetail.bestScoreLabel}
          </p>
          <p className="text-[11px] text-slate-400">{ru.approxScoreLabel}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 text-center">
          <p className="text-2xl font-bold text-slate-900">
            {avgScore !== null ? `${avgScore}%` : "—"}
          </p>
          <p className="text-xs text-slate-500">
            {ru.studentDetail.avgScoreLabel}
          </p>
          <p className="text-[11px] text-slate-400">{ru.approxScoreLabel}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 text-center">
          <p className="text-2xl font-bold text-slate-900">{finished.length}</p>
          <p className="text-xs text-slate-500">
            {ru.studentDetail.attemptsCountLabel}
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold text-slate-900">
            {ru.studentDetail.scoreHistoryTitle}
          </h2>
          <span className="text-xs text-slate-500">
            {ru.studentDetail.chartAxisHint} · {ru.approxScoreLabel}
          </span>
        </div>

        {chartPoints.length === 0 ? (
          <p className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-center text-sm text-slate-600">
            {ru.studentDetail.noHistory}
          </p>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-white p-4">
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
                      stroke="#e2e8f0"
                      strokeDasharray={tick === 0 ? undefined : "4 4"}
                    />
                    <text
                      x={PAD_LEFT - 8}
                      y={y + 4}
                      textAnchor="end"
                      fontSize="11"
                      fill="#64748b"
                    >
                      {tick}%
                    </text>
                  </g>
                );
              })}

              {chartPoints.length >= 2 && (
                <polyline
                  fill="none"
                  stroke="#0f172a"
                  strokeWidth="2"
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
                    fill="#0f172a"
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
                      fill="#0f172a"
                    >
                      {p.score}%
                    </text>
                  )}
                  <text
                    x={p.x}
                    y={CHART_H - 8}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#64748b"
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
        <h2 className="text-lg font-semibold text-slate-900">
          {ru.studentDetail.topicsTitle}
        </h2>
        {topicStats.length === 0 ? (
          <p className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-center text-sm text-slate-600">
            {ru.studentDetail.noHistory}
          </p>
        ) : (
          <div className="space-y-2">
            {topicStats.map((item) => (
              <div
                key={item.topic}
                className="space-y-1.5 rounded-xl border border-slate-200 bg-white p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="min-w-0 break-words font-medium text-slate-900">
                    {item.topic}
                  </span>
                  <span className="text-slate-600">
                    <span className="font-semibold text-slate-900">
                      {item.accuracy}%
                    </span>{" "}
                    · {item.correct}/{item.total}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${
                      item.accuracy >= 80
                        ? "bg-emerald-500"
                        : item.accuracy >= 50
                        ? "bg-amber-500"
                        : "bg-rose-500"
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
        <h2 className="text-lg font-semibold text-slate-900">
          {ru.studentDetail.attemptsTitle}
        </h2>
        {attempts.length === 0 ? (
          <p className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-center text-sm text-slate-600">
            {ru.studentDetail.noAttempts}
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-medium">{ru.progress.mockCol}</th>
                  <th className="px-4 py-3 font-medium">{ru.progress.dateCol}</th>
                  <th className="px-4 py-3 font-medium">{ru.progress.statusCol}</th>
                  <th className="px-4 py-3 font-medium">
                    {ru.progress.scoreCol}{" "}
                    <span className="font-normal text-slate-400">
                      ({ru.approxScoreLabel})
                    </span>
                  </th>
                  <th className="px-4 py-3 font-medium">{ru.progress.timeCol}</th>
                  <th className="px-4 py-3 font-medium" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {attempts.map((a) => {
                  const isFinished =
                    a.status === "submitted" || a.status === "expired";
                  return (
                    <tr key={a.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {a.mocks?.title ?? "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                        {formatDate(a.submitted_at ?? a.started_at)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            a.status === "expired"
                              ? "bg-amber-50 text-amber-800"
                              : a.status === "submitted"
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {ru.attemptStatus[a.status]}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-900">
                        {isFinished ? (
                          <>
                            <span className="font-semibold">{a.score ?? 0}%</span>{" "}
                            <span className="text-xs text-slate-500">
                              ({a.correct_count ?? 0}/{a.total_questions})
                            </span>
                          </>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                        {isFinished ? formatDuration(a.time_spent_sec) : "—"}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right">
                        {isFinished ? (
                          <Link
                            href={`/attempts/${a.id}`}
                            className="font-medium text-slate-900 underline hover:text-slate-700"
                          >
                            {ru.progress.openReview}
                          </Link>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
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
