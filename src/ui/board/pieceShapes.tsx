import type { ReactNode } from "react";
import type { Piece } from "@/shared/boardData";

/** Original drawings, each in a 100 x 100 square. The detail lines are drawn on top. */
export const PIECE_SHAPES: Record<Piece["type"], { shape: ReactNode; detail: string }> = {
  pawn: {
    shape: (
      <>
        <path d="M38 48h24v6h-5c1 12 5 17 11 22v8H32v-8c6-5 10-10 11-22h-5z" />
        <circle cx="50" cy="35" r="13" />
      </>
    ),
    detail: "M36 76h28",
  },
  rook: {
    shape: (
      <path d="M30 22h9v7h7v-7h8v7h7v-7h9v19l-8 6c0 11 2 20 6 27h4v10H28V74h4c4-7 6-16 6-27l-8-6z" />
    ),
    detail: "M39 47h22M34 74h32",
  },
  king: {
    shape: (
      <>
        <path d="M50 9v16M43 16h14" strokeWidth="6" />
        <path d="M50 26c8 0 10 6 8 11 6-5 18-3 16 8-1 7-6 12-9 17l4 12h3v10H28V74h3l4-12c-3-5-8-10-9-17-2-11 10-13 16-8-2-5 0-11 8-11z" />
      </>
    ),
    detail: "M37 62h26M33 74h34",
  },
  queen: {
    shape: (
      <>
        <path d="M26 34l11 14 13-24 13 24 11-14-6 28 4 12h3v10H25V74h3l4-12z" />
        <circle cx="26" cy="31" r="5" />
        <circle cx="50" cy="20" r="5" />
        <circle cx="74" cy="31" r="5" />
      </>
    ),
    detail: "M35 62h30M31 74h38",
  },
  bishop: {
    shape: (
      <>
        <path d="M50 23c9 7 15 14 15 23 0 7-4 12-9 14 1 6 4 10 8 14h6v10H30V74h6c4-4 7-8 8-14-5-2-9-7-9-14 0-9 6-16 15-23z" />
        <circle cx="50" cy="18" r="5" />
      </>
    ),
    detail: "M50 35v13M44 41h12M45 60h10M36 74h28",
  },
  knight: {
    shape: (
      <path d="M34 74c0-14 14-20 16-32-5 5-10 8-16 9l-6 5c-4 1-8-3-8-7 5-10 9-16 14-22l1-11 9 6c18-1 32 12 32 32 0 8-1 14-2 20h2v10H28V74z" />
    ),
    detail: "M40 34h.1M36 74h34",
  },
};
