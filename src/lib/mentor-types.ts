export type SubjectType = "math" | "physics";
export type DifficultyType = "easy" | "medium" | "hard";
export type OptionKey = "A" | "B" | "C" | "D";

export const OPTION_KEYS: OptionKey[] = ["A", "B", "C", "D"];

export interface TopicGroup {
  label: string;
  topics: readonly string[];
}

export const MATH_TOPIC_GROUPS: readonly TopicGroup[] = [
  {
    label: "Functions",
    topics: ["Elementary Functions", "Sequences", "Functions", "Calculus"],
  },
  {
    label: "Geometry & Algebra",
    topics: [
      "Analytic Geometry",
      "Vectors",
      "Complex Numbers",
      "Solid Geometry",
      "Space Coordinate System",
    ],
  },
  {
    label: "Sets & Inequalities",
    topics: ["Inequalities", "Sets"],
  },
  {
    label: "Probability & Statistics",
    topics: ["Probability & Statistics"],
  },
];

export const MATH_TOPICS: readonly string[] = MATH_TOPIC_GROUPS.flatMap(
  (group) => group.topics
);

export interface QuestionRow {
  id: string;
  subject: SubjectType;
  topic: string;
  difficulty: DifficultyType;
  prompt_en: string;
  image_url: string | null;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  author_id: string;
  source_question_id: string | null;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface QuestionAnswerRow {
  question_id: string;
  correct_option: OptionKey;
  explanation_en: string;
  explanation_image_url: string | null;
}

export interface MockRow {
  id: string;
  title: string;
  subject: SubjectType;
  duration_minutes: number;
  question_count: number;
  is_published: boolean;
  author_id: string;
  created_at: string;
}
