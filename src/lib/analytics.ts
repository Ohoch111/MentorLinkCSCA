import { ru } from "@/lib/i18n/ru";

export interface TopicStat {
  topic: string;
  correct: number;
  total: number;
  accuracy: number;
}

export interface TopicAnswerRow {
  topic_snapshot: string | null;
  is_correct: boolean | null;
}

export function formatDuration(sec: number | null): string {
  if (sec === null || sec < 0) return `0 ${ru.exam.secondsShort}`;
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${mins} ${ru.exam.minutesShort} ${rem} ${ru.exam.secondsShort}`;
}

export function formatDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function aggregateTopics(rows: TopicAnswerRow[]): TopicStat[] {
  const map = new Map<string, { correct: number; total: number }>();

  for (const row of rows) {
    const topic = (row.topic_snapshot ?? "").trim();
    if (!topic) continue;
    const entry = map.get(topic) ?? { correct: 0, total: 0 };
    entry.total += 1;
    if (row.is_correct === true) entry.correct += 1;
    map.set(topic, entry);
  }

  return Array.from(map.entries())
    .map(([topic, { correct, total }]) => ({
      topic,
      correct,
      total,
      accuracy: total > 0 ? Math.round((correct / total) * 100) : 0,
    }))
    .sort((a, b) => a.accuracy - b.accuracy || b.total - a.total);
}
