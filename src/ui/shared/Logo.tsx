import { WORDING } from "@/shared/wording";

export function KnightMark() {
  return (
    <svg className="mark" viewBox="0 0 120 120" aria-hidden="true">
      <rect width="120" height="120" rx="28" fill="#5928ce" />
      <g transform="translate(10 8)" fill="#fff">
        <path d="M34 74c0-14 14-20 16-32-5 5-10 8-16 9l-6 5c-4 1-8-3-8-7 5-10 9-16 14-22l1-11 9 6c18-1 32 12 32 32 0 8-1 14-2 20z" />
        <rect x="29" y="79" width="50" height="9" rx="3" />
        <circle cx="41" cy="34" r="3.5" fill="#5928ce" />
      </g>
    </svg>
  );
}

export function Logo() {
  return (
    <div className="brand">
      <KnightMark />
      {WORDING.appName}
    </div>
  );
}

/** Shows that a message is from the coach. */
export function CoachLabel() {
  return (
    <div className="coach-label">
      <KnightMark />
      {WORDING.appName}
    </div>
  );
}
