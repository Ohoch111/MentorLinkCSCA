import { Snowfall } from "@/components/Snowfall";

interface PageHeroProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  badges?: React.ReactNode;
  action?: React.ReactNode;
}

export function PageHero({
  eyebrow,
  title,
  subtitle,
  badges,
  action,
}: PageHeroProps) {
  return (
    <header className="ml-hero">
      <img
        src="/images/astana-skyline.jpg"
        alt=""
        aria-hidden="true"
        className="ml-hero-img"
      />
      <div className="ml-hero-overlay" />
      <Snowfall variant="light" contained density={42} />

      <div className="relative z-20 mx-auto max-w-5xl px-4 pb-9 pt-6 sm:px-6 sm:pb-11 sm:pt-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-medium text-white/80 sm:text-sm">
            {eyebrow}
          </span>
          {badges && <div className="flex flex-wrap items-center gap-2">{badges}</div>}
        </div>

        <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0 space-y-1.5">
            <h1 className="break-words text-2xl font-bold tracking-tight text-white sm:text-[32px] sm:leading-tight">
              {title}
            </h1>
            <p className="text-sm text-white/80 sm:text-[15px]">{subtitle}</p>
          </div>
          {action && <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>}
        </div>
      </div>
    </header>
  );
}
