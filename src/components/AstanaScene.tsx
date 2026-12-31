"use client";

const SNOW_FLAKES: Array<[number, number, number, number]> = [
  [48, 2.2, 11, -1],
  [118, 1.5, 15, -7],
  [186, 2.6, 10, -3],
  [244, 1.4, 16, -11],
  [312, 2.0, 12, -5],
  [378, 1.6, 14, -9],
  [446, 2.5, 10.5, -2],
  [518, 1.4, 17, -13],
  [584, 2.1, 12.5, -6],
  [648, 1.7, 14.5, -4],
  [716, 2.6, 9.8, -8],
  [784, 1.5, 15.5, -12],
  [852, 2.2, 11.5, -2.5],
  [924, 1.6, 13.5, -10],
  [992, 2.4, 10.8, -5.5],
  [1064, 1.5, 16.2, -14],
  [1118, 2.0, 12.2, -1.8],
  [88, 1.3, 18, -6.2],
  [412, 1.8, 13.2, -0.6],
  [682, 1.3, 17.5, -9.4],
  [954, 1.9, 12.8, -3.7],
  [276, 1.6, 14.8, -12.6],
];

export function AstanaScene() {
  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#0B193E]">
      <div className="relative h-full w-full aspect-[4/3]">
        <img
          src="/images/astana-skyline.jpg"
          alt="Ночная Астана — Байтерек, Акорда, Пирамида, Хан Шатыр"
          className="block h-full w-full select-none object-cover object-center"
          draggable={false}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#08122C]/35 via-transparent to-[#071029]/25" />

        {/* Baiterek halo */}
        <div
          className="ml-anim-ring pointer-events-none absolute rounded-full border border-[#FDE68A]/45"
          style={{ left: "37.1%", top: "46.5%", width: 76, height: 76 }}
        />
        <div
          className="ml-anim-pulse pointer-events-none absolute rounded-full"
          style={{
            left: "37.1%",
            top: "46.5%",
            width: 128,
            height: 128,
            background:
              "radial-gradient(circle, rgba(254,240,138,0.52) 0%, rgba(245,196,105,0.2) 45%, transparent 72%)",
          }}
        />

        {/* Ak Orda beacon */}
        <div
          className="ml-anim-pulse pointer-events-none absolute rounded-full"
          style={{
            left: "67.3%",
            top: "57.2%",
            width: 22,
            height: 22,
            animationDelay: "-1.4s",
            background:
              "radial-gradient(circle, rgba(254,240,138,0.75) 0%, rgba(254,240,138,0.18) 55%, transparent 75%)",
          }}
        />

        {/* MentorLink atom logo */}
        <div
          className="ml-anim-float pointer-events-none absolute"
          style={{ left: "50%", top: "27%", width: 176, height: 176 }}
        >
          <svg
            viewBox="0 0 180 180"
            className="h-full w-full overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <radialGradient id="mlAtomHalo" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#DBEAFE" stopOpacity="0.42" />
                <stop offset="44%" stopColor="#60A5FA" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#60A5FA" stopOpacity="0" />
              </radialGradient>
              <filter id="mlAtomGlow" x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="2.6" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <path id="mlOrb1" d="M 32,90 A 58,22 0 1,1 148,90 A 58,22 0 1,1 32,90" />
              <path
                id="mlOrb2"
                d="M 61,39.8 A 58,22 60 1,1 119,140.2 A 58,22 60 1,1 61,39.8"
              />
              <path
                id="mlOrb3"
                d="M 119,39.8 A 58,22 -60 1,1 61,140.2 A 58,22 -60 1,1 119,39.8"
              />
            </defs>
            <circle cx="90" cy="90" r="88" fill="url(#mlAtomHalo)" />
            <circle
              cx="90"
              cy="90"
              r="72"
              fill="none"
              stroke="#BFDBFE"
              strokeOpacity="0.22"
              strokeWidth="0.9"
              className="ml-anim-dash"
            />
            <circle
              cx="90"
              cy="90"
              r="86"
              fill="none"
              stroke="#93C5FD"
              strokeOpacity="0.15"
              strokeWidth="0.7"
              strokeDasharray="2 10"
              className="ml-anim-rot-rev"
            />
            <g
              filter="url(#mlAtomGlow)"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="3.4"
              strokeOpacity="0.95"
            >
              <ellipse cx="90" cy="90" rx="58" ry="22" transform="rotate(0 90 90)" />
              <ellipse cx="90" cy="90" rx="58" ry="22" transform="rotate(60 90 90)" />
              <ellipse cx="90" cy="90" rx="58" ry="22" transform="rotate(120 90 90)" />
            </g>
            <circle cx="90" cy="90" r="10.5" fill="#FFFFFF" filter="url(#mlAtomGlow)" />
            <circle r="4.2" fill="#FEF08A">
              <animateMotion dur="5.6s" repeatCount="indefinite" rotate="auto">
                <mpath href="#mlOrb1" />
              </animateMotion>
            </circle>
            <circle r="3.6" fill="#93C5FD">
              <animateMotion dur="7.0s" begin="-2.2s" repeatCount="indefinite" rotate="auto">
                <mpath href="#mlOrb2" />
              </animateMotion>
            </circle>
            <circle r="3.4" fill="#FFFFFF">
              <animateMotion dur="6.2s" begin="-4.1s" repeatCount="indefinite" rotate="auto">
                <mpath href="#mlOrb3" />
              </animateMotion>
            </circle>
          </svg>
        </div>

        {/* Stars, shooting star, driving cars, river shimmer, snow */}
        <svg
          viewBox="0 0 1152 864"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="mlShootGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
              <stop offset="100%" stopColor="#E0F2FE" stopOpacity="0.95" />
            </linearGradient>
            <linearGradient id="mlCarWarm" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#FDE68A" stopOpacity="0" />
              <stop offset="100%" stopColor="#FEF9C3" stopOpacity="0.95" />
            </linearGradient>
            <linearGradient id="mlCarCool" x1="1" y1="0" x2="0" y2="0">
              <stop offset="0%" stopColor="#93C5FD" stopOpacity="0" />
              <stop offset="100%" stopColor="#E0F2FE" stopOpacity="0.95" />
            </linearGradient>
          </defs>

          <g fill="#FFFFFF">
            <path
              className="ml-anim-twinkle"
              style={{ animationDelay: "0.2s" }}
              d="M126,56 L128,63 L135,65 L128,67 L126,74 L124,67 L117,65 L124,63 Z"
            />
            <path
              className="ml-anim-twinkle"
              style={{ animationDelay: "1.5s" }}
              d="M236,194 L238,200 L244,202 L238,204 L236,210 L234,204 L228,202 L234,200 Z"
              fill="#DBEAFE"
            />
            <path
              className="ml-anim-twinkle"
              style={{ animationDelay: "0.9s" }}
              d="M1032,84 L1034,90 L1040,92 L1034,94 L1032,100 L1030,94 L1024,92 L1030,90 Z"
              fill="#FDE68A"
            />
            <circle
              className="ml-anim-twinkle"
              style={{ animationDelay: "2.1s" }}
              cx="390"
              cy="112"
              r="2.2"
            />
            <circle
              className="ml-anim-twinkle"
              style={{ animationDelay: "0.6s" }}
              cx="764"
              cy="138"
              r="2"
            />
            <circle
              className="ml-anim-twinkle"
              style={{ animationDelay: "2.8s" }}
              cx="892"
              cy="184"
              r="1.8"
              fill="#BFDBFE"
            />
          </g>

          <g className="ml-anim-shoot">
            <line
              x1="90"
              y1="92"
              x2="210"
              y2="92"
              stroke="url(#mlShootGrad)"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <circle cx="210" cy="92" r="2.4" fill="#FFFFFF" />
          </g>

          {/* Driving cars along embankment */}
          <g>
            <g className="ml-anim-car-r" style={{ animationDuration: "8.5s", animationDelay: "-1s" }}>
              <rect x="0" y="751" width="54" height="3" rx="1.5" fill="url(#mlCarWarm)" />
              <circle cx="54" cy="752.5" r="2" fill="#FEF9C3" />
            </g>
            <g className="ml-anim-car-r" style={{ animationDuration: "11s", animationDelay: "-5.2s" }}>
              <rect x="0" y="751" width="40" height="2.6" rx="1.3" fill="url(#mlCarWarm)" />
              <circle cx="40" cy="752.3" r="1.8" fill="#FEF9C3" />
            </g>
            <g className="ml-anim-car-r" style={{ animationDuration: "9.8s", animationDelay: "-8.1s" }}>
              <rect x="0" y="751" width="46" height="2.6" rx="1.3" fill="#FCA5A5" fillOpacity="0.45" />
              <circle cx="46" cy="752.3" r="1.6" fill="#FDE68A" />
            </g>
            <g className="ml-anim-car-l" style={{ animationDuration: "9.2s", animationDelay: "-2.4s" }}>
              <rect x="0" y="746" width="52" height="2.8" rx="1.4" fill="url(#mlCarCool)" />
              <circle cx="0" cy="747.4" r="1.9" fill="#E0F2FE" />
            </g>
            <g className="ml-anim-car-l" style={{ animationDuration: "12.5s", animationDelay: "-7.6s" }}>
              <rect x="0" y="746" width="42" height="2.5" rx="1.25" fill="url(#mlCarCool)" />
              <circle cx="0" cy="747.25" r="1.7" fill="#E0F2FE" />
            </g>
          </g>

          {/* River shimmer */}
          <g>
            <rect className="ml-anim-shimmer" style={{ animationDelay: "0.3s" }} x="392" y="776" width="76" height="3" rx="1.5" fill="#FDE68A" />
            <rect className="ml-anim-shimmer" style={{ animationDelay: "1.6s" }} x="404" y="798" width="54" height="2.4" rx="1.2" fill="#FDE68A" />
            <rect className="ml-anim-shimmer" style={{ animationDelay: "2.5s" }} x="398" y="822" width="64" height="2.2" rx="1.1" fill="#FEF08A" />
            <rect className="ml-anim-shimmer" style={{ animationDelay: "0.9s" }} x="720" y="786" width="96" height="2.5" rx="1.25" fill="#93C5FD" />
            <rect className="ml-anim-shimmer" style={{ animationDelay: "2.1s" }} x="148" y="794" width="84" height="2.4" rx="1.2" fill="#93C5FD" />
            <rect className="ml-anim-shimmer" style={{ animationDelay: "1.2s" }} x="556" y="812" width="92" height="2.2" rx="1.1" fill="#BFDBFE" />
            <rect className="ml-anim-shimmer" style={{ animationDelay: "3.1s" }} x="920" y="800" width="88" height="2.2" rx="1.1" fill="#93C5FD" />
          </g>

          {/* Falling snow */}
          <g fill="#FFFFFF">
            {SNOW_FLAKES.map(([x, r, dur, delay], idx) => (
              <circle
                key={idx}
                cx={x}
                cy={-8}
                r={r}
                className="ml-anim-snow"
                style={{
                  animationDuration: `${dur}s`,
                  animationDelay: `${delay}s`,
                }}
              />
            ))}
          </g>
        </svg>

        <div className="pointer-events-none absolute bottom-4 right-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#08122C]/70 px-3 py-1.5 text-[11px] font-medium text-white/90 backdrop-blur-md">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#FDE68A]" />
          <span>Астана · MentorLink CSCA</span>
        </div>
      </div>
    </div>
  );
}
