interface BrandLogoProps {
  compact?: boolean;
  subtitle?: string;
  inverted?: boolean;
}

export function BrandLogo({
  compact = false,
  subtitle,
  inverted = false,
}: BrandLogoProps) {
  if (compact) {
    return (
      <span
        className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
          inverted ? "bg-white/15 text-white" : "bg-[#EEF2FA] text-[#1B3573]"
        }`}
      >
        <svg
          className="h-5 w-5"
          viewBox="0 0 48 48"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          aria-hidden="true"
        >
          <ellipse cx="24" cy="24" rx="19" ry="7.5" transform="rotate(0 24 24)" />
          <ellipse cx="24" cy="24" rx="19" ry="7.5" transform="rotate(60 24 24)" />
          <ellipse cx="24" cy="24" rx="19" ry="7.5" transform="rotate(120 24 24)" />
          <circle cx="24" cy="24" r="4.5" fill="currentColor" stroke="none" />
        </svg>
      </span>
    );
  }

  return (
    <div className="inline-flex items-center gap-2.5">
      <svg
        className={`h-8 w-8 shrink-0 ${inverted ? "text-white" : "text-[#1B3573]"}`}
        viewBox="0 0 48 48"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.9"
        aria-hidden="true"
      >
        <ellipse cx="24" cy="24" rx="19" ry="7.5" transform="rotate(0 24 24)" />
        <ellipse cx="24" cy="24" rx="19" ry="7.5" transform="rotate(60 24 24)" />
        <ellipse cx="24" cy="24" rx="19" ry="7.5" transform="rotate(120 24 24)" />
        <circle cx="24" cy="24" r="4.5" fill="currentColor" stroke="none" />
      </svg>
      <div className="leading-none">
        <div
          className={`text-lg font-bold tracking-tight ${
            inverted ? "text-white" : "text-[#0F172A]"
          }`}
        >
          MentorLink
        </div>
        {subtitle && (
          <div
            className={`mt-1 text-xs font-medium ${
              inverted ? "text-white/75" : "text-[#64748B]"
            }`}
          >
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );
}
