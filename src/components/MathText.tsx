"use client";

import katex from "katex";

interface MathTextProps {
  text: string;
  className?: string;
}

type Segment = { type: "text" | "inline" | "block"; value: string };

const MATH_TOKEN_RE = /(\$\$[\s\S]+?\$\$|\$(?!\s)(?:\\.|[^$\\])+?(?<!\s)\$)/g;

function tokenize(input: string): Segment[] {
  const segments: Segment[] = [];
  let lastIndex = 0;

  for (const match of input.matchAll(MATH_TOKEN_RE)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      segments.push({ type: "text", value: input.slice(lastIndex, start) });
    }
    const raw = match[0];
    if (raw.startsWith("$$")) {
      segments.push({ type: "block", value: raw.slice(2, -2).trim() });
    } else {
      segments.push({ type: "inline", value: raw.slice(1, -1).trim() });
    }
    lastIndex = start + raw.length;
  }

  if (lastIndex < input.length) {
    segments.push({ type: "text", value: input.slice(lastIndex) });
  }

  return segments;
}

function renderLatex(latex: string, displayMode: boolean): string {
  return katex.renderToString(latex, {
    displayMode,
    throwOnError: false,
    strict: false,
    trust: false,
  });
}

export function MathText({ text, className = "" }: MathTextProps) {
  if (!text) return null;

  const segments = tokenize(text);

  return (
    <span className={`whitespace-pre-wrap break-words ${className}`}>
      {segments.map((seg, i) => {
        if (seg.type === "text") {
          return <span key={i}>{seg.value}</span>;
        }
        if (seg.type === "block") {
          return (
            <span
              key={i}
              className="my-2 block max-w-full overflow-x-auto overflow-y-hidden py-1"
              dangerouslySetInnerHTML={{ __html: renderLatex(seg.value, true) }}
            />
          );
        }
        return (
          <span
            key={i}
            className="inline-block max-w-full overflow-x-auto overflow-y-hidden align-middle"
            dangerouslySetInnerHTML={{ __html: renderLatex(seg.value, false) }}
          />
        );
      })}
    </span>
  );
}
