/** Arrows, rings and badges drawn on the board. Each square is 100 x 100. */

const HALF_SQUARE = 50;
/** An arrow starts at the edge of its piece, not at the centre. */
const ARROW_START = 48;

/** The centre of a square such as "e4". White is always at the bottom. */
export function centreOf(square: string): { x: number; y: number } {
  return {
    x: "abcdefgh".indexOf(square[0]!) * 100 + HALF_SQUARE,
    y: (8 - Number(square[1])) * 100 + HALF_SQUARE,
  };
}

interface ArrowProps {
  move: string;
  colour: string;
  /** Moves the arrow to its own right, so that arrows between the same squares do not overlap. */
  sideShift?: number;
  /** Makes the arrow longer, or shorter if negative. */
  endShift?: number;
  number?: number;
  isDashed?: boolean;
}

export function Arrow({
  move,
  colour,
  sideShift = 0,
  endShift = 0,
  number,
  isDashed = false,
}: ArrowProps) {
  const from = centreOf(move.slice(0, 2));
  const to = centreOf(move.slice(2, 4));
  const length = Math.hypot(to.x - from.x, to.y - from.y);
  const direction = { x: (to.x - from.x) / length, y: (to.y - from.y) / length };
  const pointAt = (distance: number, side: number) => ({
    x: from.x + direction.x * distance - direction.y * side,
    y: from.y + direction.y * distance + direction.x * side,
  });

  const tipDistance = length + endShift;
  const start = pointAt(ARROW_START, sideShift);
  const neck = pointAt(tipDistance - 34, sideShift);
  const headCorners = [
    pointAt(tipDistance, sideShift),
    pointAt(tipDistance - 38, sideShift - 23),
    pointAt(tipDistance - 38, sideShift + 23),
  ];
  const line = { x1: start.x, y1: start.y, x2: neck.x, y2: neck.y };
  const head = headCorners.map(({ x, y }) => `${x},${y}`).join(" ");

  return (
    <g data-arrow={move}>
      {/* The white outline keeps the arrow clear on every square and piece. */}
      <g stroke="#fff" fill="#fff">
        <line {...line} strokeWidth="21" />
        <polygon points={head} strokeWidth="10" strokeLinejoin="round" />
      </g>
      <line
        {...line}
        stroke={colour}
        strokeWidth="12"
        strokeDasharray={isDashed ? "24 14" : undefined}
      />
      <polygon points={head} fill={colour} />
      {number !== undefined && <Badge {...start} text={String(number)} colour={colour} />}
    </g>
  );
}

export function Ring({ square, colour, fill }: { square: string; colour: string; fill: string }) {
  const { x, y } = centreOf(square);
  return (
    <rect
      data-ring={square}
      x={x - 45}
      y={y - 45}
      width="90"
      height="90"
      rx="10"
      fill={fill}
      stroke={colour}
      strokeWidth="6"
    />
  );
}

export function Badge({
  x,
  y,
  text,
  colour,
}: {
  x: number;
  y: number;
  text: string;
  colour: string;
}) {
  return (
    <>
      <circle cx={x} cy={y} r="21" fill={colour} stroke="#fff" strokeWidth="4" />
      <text x={x} y={y + 9} className="board-badge">
        {text}
      </text>
    </>
  );
}

export function CrossBadge({ square, colour }: { square: string; colour: string }) {
  const centre = centreOf(square);
  const { x, y } = { x: centre.x + 6, y: centre.y + 20 };
  return (
    <>
      <circle cx={x} cy={y} r="25" fill={colour} stroke="#fff" strokeWidth="4" />
      <path
        d={`M${x - 10} ${y - 10}l20 20m0-20l-20 20`}
        stroke="#fff"
        strokeWidth="6"
        strokeLinecap="round"
      />
    </>
  );
}
