import { MathText } from "@/components/MathText";
import { ru } from "@/lib/i18n/ru";
import {
  OPTION_KEYS,
  type DifficultyType,
  type OptionKey,
  type SubjectType,
} from "@/lib/mentor-types";

export interface QuestionCardProps {
  subject: SubjectType;
  topic: string;
  difficulty: DifficultyType;
  prompt: string;
  imageUrl?: string | null;
  options: Record<OptionKey, string>;
  index?: number;
  selectedOption?: OptionKey | null;
  correctOption?: OptionKey | null;
  explanation?: string | null;
  onSelect?: (option: OptionKey) => void;
  disabled?: boolean;
}

const DIFFICULTY_STYLES: Record<DifficultyType, string> = {
  easy: "bg-emerald-50 text-emerald-700 border-emerald-200",
  medium: "bg-amber-50 text-amber-800 border-amber-200",
  hard: "bg-red-50 text-red-700 border-red-200",
};

export function QuestionCard({
  subject,
  topic,
  difficulty,
  prompt,
  imageUrl,
  options,
  index,
  selectedOption,
  correctOption,
  explanation,
  onSelect,
  disabled = false,
}: QuestionCardProps) {
  return (
    <article className="ml-card min-w-0 space-y-5 rounded-2xl p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {index !== undefined && (
          <span className="inline-flex items-center rounded-md bg-[#EEF2FA] px-2 py-0.5 font-mono font-semibold text-[#1B3573]">
            #{index}
          </span>
        )}
        <span className="rounded-md border border-[#E5E9F2] bg-[#F8FAFC] px-2.5 py-0.5 font-medium text-[#0F172A]">
          {ru.subjects[subject]}
        </span>
        {topic && (
          <span className="max-w-full break-words rounded-md border border-[#E5E9F2] bg-white px-2.5 py-0.5 text-[#64748B]">
            {topic}
          </span>
        )}
        <span
          className={`rounded-md border px-2.5 py-0.5 font-medium ${DIFFICULTY_STYLES[difficulty]}`}
        >
          {ru.difficulty[difficulty]}
        </span>
      </div>

      <div className="ml-problem-text font-normal tracking-[-0.005em]">
        <MathText text={prompt} />
      </div>

      {imageUrl && (
        <div className="overflow-hidden rounded-xl border border-[#E5E9F2] bg-[#F8FAFC] p-2 sm:p-3">
          <img
            src={imageUrl}
            alt={ru.questions.imageAlt}
            className="mx-auto max-h-80 w-full max-w-full object-contain"
          />
        </div>
      )}

      <div className="space-y-2.5">
        {OPTION_KEYS.map((key) => {
          const isSelected = selectedOption === key;
          const isCorrect = correctOption === key;
          const isWrongSelected =
            correctOption != null && isSelected && selectedOption !== correctOption;

          let classes = "border-[#E5E9F2] bg-white text-[#0F172A]";
          if (isCorrect) {
            classes = "border-emerald-500 bg-emerald-50 text-emerald-950";
          } else if (isWrongSelected) {
            classes = "border-red-500 bg-red-50 text-red-950";
          } else if (isSelected) {
            classes = "border-[#1B3573] bg-[#EEF2FA] text-[#0F172A]";
          } else if (onSelect && !disabled) {
            classes += " hover:border-[#CBD6EC] hover:bg-[#F4F7FC]";
          }

          const content = (
            <>
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-xs font-semibold ${
                  isCorrect
                    ? "border-emerald-600 bg-emerald-600 text-white"
                    : isWrongSelected
                    ? "border-red-600 bg-red-600 text-white"
                    : isSelected
                    ? "border-[#1B3573] bg-[#1B3573] text-white"
                    : "border-[#CBD5E1] bg-[#F8FAFC] text-[#475569]"
                }`}
              >
                {key}
              </span>
              <span className="min-w-0 flex-1 text-left text-[15px] leading-relaxed sm:text-base">
                <MathText text={options[key]} />
              </span>
            </>
          );

          if (onSelect) {
            return (
              <button
                key={key}
                type="button"
                disabled={disabled}
                onClick={() => onSelect(key)}
                className={`ml-focus flex min-h-12 w-full items-center gap-3 rounded-xl border px-3.5 py-3 transition disabled:opacity-60 ${classes}`}
              >
                {content}
              </button>
            );
          }

          return (
            <div
              key={key}
              className={`flex min-h-12 items-center gap-3 rounded-xl border px-3.5 py-3 ${classes}`}
            >
              {content}
            </div>
          );
        })}
      </div>

      {explanation && (
        <div className="rounded-xl border border-[#CBD6EC] bg-[#F4F7FC] p-4 text-[15px] leading-relaxed">
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-[#1B3573]">
            {ru.questions.explanationTitle}
          </p>
          <div className="text-[#0F172A]">
            <MathText text={explanation} />
          </div>
        </div>
      )}
    </article>
  );
}
