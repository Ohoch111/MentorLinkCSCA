"use client";

import { useEffect, useRef, useState } from "react";

interface ExamTimerProps {
  expiresAt: string;
  serverNow: string;
  onExpire: () => void;
}

function formatRemaining(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return hours > 0
    ? `${hours}:${pad(minutes)}:${pad(seconds)}`
    : `${pad(minutes)}:${pad(seconds)}`;
}

export function ExamTimer({ expiresAt, serverNow, onExpire }: ExamTimerProps) {
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  const expiredFiredRef = useRef(false);
  const offsetRef = useRef<number>(Date.parse(serverNow) - Date.now());
  const [remainingMs, setRemainingMs] = useState<number>(() =>
    Math.max(0, Date.parse(expiresAt) - (Date.now() + offsetRef.current))
  );

  useEffect(() => {
    expiredFiredRef.current = false;
    offsetRef.current = Date.parse(serverNow) - Date.now();
    const targetMs = Date.parse(expiresAt);

    const tick = () => {
      const next = Math.max(0, targetMs - (Date.now() + offsetRef.current));
      setRemainingMs(next);
      if (next <= 0 && !expiredFiredRef.current) {
        expiredFiredRef.current = true;
        onExpireRef.current();
      }
    };

    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [expiresAt, serverNow]);

  const urgent = remainingMs <= 60_000;
  const warning = !urgent && remainingMs <= 5 * 60_000;

  return (
    <span
      aria-live="off"
      className={`inline-flex shrink-0 items-center rounded-lg border px-2.5 py-1 font-mono text-sm font-semibold tabular-nums ${
        urgent
          ? "border-rose-300 bg-rose-50 text-rose-700"
          : warning
          ? "border-amber-300 bg-amber-50 text-amber-800"
          : "border-slate-200 bg-slate-50 text-slate-900"
      }`}
    >
      {formatRemaining(remainingMs)}
    </span>
  );
}
