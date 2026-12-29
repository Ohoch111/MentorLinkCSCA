interface BrandLogoProps {
  compact?: boolean;
  subtitle?: string;
}

export function BrandLogo({ compact = false, subtitle }: BrandLogoProps) {
  if (compact) {
    return (
      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EEF2FA] text-[#1A3270]">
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
    <div className="inline-flex items-center gap-3">
      <svg
        className="h-9 w-9 shrink-0 text-[#1A3270]"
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
        <div className="text-xl font-bold tracking-tight text-[#1A3270]">
          MentorLink
        </div>
        {subtitle && (
          <div className="mt-0.5 text-xs font-medium text-[#71717A]">
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );
}
