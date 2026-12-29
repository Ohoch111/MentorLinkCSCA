"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ru } from "@/lib/i18n/ru";
import {
  getTopicGroupsForSubject,
  getTopicsForSubject,
  type DifficultyType,
  type SubjectType,
} from "@/lib/mentor-types";

interface QuestionFiltersProps {
  subject: "" | SubjectType;
  topic: string;
  difficulty: "" | DifficultyType;
  mineOnly: boolean;
}

export function QuestionFilters({
  subject,
  topic,
  difficulty,
  mineOnly,
}: QuestionFiltersProps) {
  const router = useRouter();
  const topicGroups = getTopicGroupsForSubject(subject);
  const knownTopics = getTopicsForSubject(subject);

  function updateFilters(next: Partial<QuestionFiltersProps>) {
    const merged: QuestionFiltersProps = {
      subject,
      topic,
      difficulty,
      mineOnly,
      ...next,
    };

    if (next.subject !== undefined && merged.topic && !getTopicsForSubject(merged.subject).includes(merged.topic)) {
      merged.topic = "";
    }

    const params = new URLSearchParams();
    if (merged.subject) params.set("subject", merged.subject);
    if (merged.topic) params.set("topic", merged.topic);
    if (merged.difficulty) params.set("difficulty", merged.difficulty);
    if (merged.mineOnly) params.set("mine", "1");

    const qs = params.toString();
    router.replace(qs ? `/mentor/questions?${qs}` : "/mentor/questions");
  }

  return (
    <div className="ml-card grid gap-3 rounded-xl bg-[#FAFAFA] p-4 sm:grid-cols-2 lg:grid-cols-5">
      <select
        name="subject"
        aria-label={ru.questions.filterSubject}
        value={subject}
        onChange={(e) => updateFilters({ subject: e.target.value as "" | SubjectType })}
        className="ml-input w-full min-w-0 rounded-lg border border-[#D4D4D8] bg-white px-3 py-2 text-sm text-[#111827]"
      >
        <option value="">{ru.questions.filterAllSubjects}</option>
        <option value="math">{ru.subjects.math}</option>
        <option value="physics">{ru.subjects.physics}</option>
      </select>

      <select
        name="topic"
        aria-label={ru.questions.filterTopic}
        value={topic}
        onChange={(e) => updateFilters({ topic: e.target.value })}
        className="ml-input w-full min-w-0 rounded-lg border border-[#D4D4D8] bg-white px-3 py-2 text-sm text-[#111827]"
      >
        <option value="">{ru.questions.filterAllTopics}</option>
        {topic && !knownTopics.includes(topic) && (
          <option value={topic}>{topic}</option>
        )}
        {topicGroups.map((group) => (
          <optgroup key={group.label} label={group.label}>
            {group.topics.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </optgroup>
        ))}
      </select>

      <select
        name="difficulty"
        aria-label={ru.questions.filterDifficulty}
        value={difficulty}
        onChange={(e) => updateFilters({ difficulty: e.target.value as "" | DifficultyType })}
        className="ml-input w-full min-w-0 rounded-lg border border-[#D4D4D8] bg-white px-3 py-2 text-sm text-[#111827]"
      >
        <option value="">{ru.questions.filterAllDifficulties}</option>
        <option value="easy">{ru.difficulty.easy}</option>
        <option value="medium">{ru.difficulty.medium}</option>
        <option value="hard">{ru.difficulty.hard}</option>
      </select>

      <select
        name="mine"
        aria-label={ru.questions.filterScopeAll}
        value={mineOnly ? "1" : ""}
        onChange={(e) => updateFilters({ mineOnly: e.target.value === "1" })}
        className="ml-input w-full min-w-0 rounded-lg border border-[#D4D4D8] bg-white px-3 py-2 text-sm text-[#111827]"
      >
        <option value="">{ru.questions.filterScopeAll}</option>
        <option value="1">{ru.questions.filterScopeMine}</option>
      </select>

      <Link
        href="/mentor/questions"
        className="ml-btn-secondary flex min-h-10 items-center justify-center rounded-lg px-3 py-2 text-sm font-medium"
      >
        {ru.questions.resetFilters}
      </Link>
    </div>
  );
}
