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
  medium: "bg-amber-50 text-amber-700 border-amber-200",
  hard: "bg-rose-50 text-rose-700 border-rose-200",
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
    <article className="min-w-0 space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {index !== undefined && (
          <span className="font-semibold text-slate-900">#{index}</span>
        )}
        <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-medium text-slate-700">
          {ru.subjects[subject]}
        </span>
        {topic && (
          <span className="max-w-full break-words rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-slate-600">
            {topic}
          </span>
        )}
        <span
          className={`rounded-full border px-2.5 py-0.5 font-medium ${DIFFICULTY_STYLES[difficulty]}`}
        >
          {ru.difficulty[difficulty]}
        </span>
      </div>

      <div className="text-sm leading-relaxed text-slate-900 sm:text-base">
        <MathText text={prompt} />
      </div>

      {imageUrl && (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50 p-2">
          <img
            src={imageUrl}
            alt={ru.questions.imageAlt}
            className="mx-auto max-h-80 w-full max-w-full object-contain"
          />
        </div>
      )}

      <div className="space-y-2">
        {OPTION_KEYS.map((key) => {
          const isSelected = selectedOption === key;
          const isCorrect = correctOption === key;
          const isWrongSelected =
            correctOption != null && isSelected && selectedOption !== correctOption;

          let classes = "border-slate-200 bg-white text-slate-800";
          if (isCorrect) {
            classes = "border-emerald-400 bg-emerald-50 text-emerald-950";
          } else if (isWrongSelected) {
            classes = "border-rose-400 bg-rose-50 text-rose-950";
          } else if (isSelected) {
            classes = "border-slate-900 bg-slate-100 text-slate-950";
          } else if (onSelect && !disabled) {
            classes += " hover:border-slate-400 hover:bg-slate-50";
          }

          const content = (
            <>
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ${
                  isCorrect
                    ? "border-emerald-500 bg-emerald-600 text-white"
                    : isWrongSelected
                    ? "border-rose-500 bg-rose-600 text-white"
                    : isSelected
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-300 text-slate-600"
                }`}
              >
                {key}
              </span>
              <span className="min-w-0 flex-1 text-left text-sm">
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
                className={`flex min-h-12 w-full items-center gap-3 rounded-lg border px-3 py-2.5 transition disabled:opacity-60 ${classes}`}
              >
                {content}
              </button>
            );
          }

          return (
            <div
              key={key}
              className={`flex min-h-12 items-center gap-3 rounded-lg border px-3 py-2.5 ${classes}`}
            >
              {content}
            </div>
          );
        })}
      </div>

      {explanation && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
            {ru.questions.explanationTitle}
          </p>
          <div className="text-slate-800">
            <MathText text={explanation} />
          </div>
        </div>
      )}
    </article>
  );
}
