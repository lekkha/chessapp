import { useMemo } from "react";
import { checkBoardData } from "@/chess/checkBoardData";
import type { BoardData, Piece } from "@/shared/boardData";
import { WORDING } from "@/shared/wording";
import { Icon } from "@/ui/shared/Icon";
import { Arrow, Badge, centreOf, CrossBadge, Ring } from "./boardMarks";
import { PIECE_SHAPES } from "./pieceShapes";

const VIOLET = "var(--royal-violet)";
const NIGHT = "var(--night-board)";
const LILAC = "var(--electric-lilac)";
const ROSE = "var(--signal-rose)";

const RANKS = [..."87654321"];
const FILES = [..."abcdefgh"];

/** B3: draws nothing if the data is wrong, so the text beside it still helps the user. */
export function Board({ data }: { data: unknown }) {
  const check = useMemo(() => checkBoardData(data), [data]);
  return check.isValid ? <CheckedBoard board={check.board} /> : null;
}

function CheckedBoard({ board }: { board: BoardData }) {
  return (
    <div className="board-example">
      {board.isNotAllowed && (
        <p className="not-allowed">
          <Icon name="cross" />
          {WORDING.notAllowed}
        </p>
      )}
      <figure className="board">
        <Coordinates className="board-ranks" labels={RANKS} />
        <svg viewBox="0 0 800 800" role="img" aria-label={board.description}>
          <Squares />
          <SquareMarks board={board} />
          {board.position.pieces.map((piece) => (
            <PieceDrawing key={piece.square} piece={piece} />
          ))}
          <Arrows board={board} />
        </svg>
        <Coordinates className="board-files" labels={FILES} />
        <figcaption>{board.caption}</figcaption>
      </figure>
    </div>
  );
}

function Coordinates({ className, labels }: { className: string; labels: string[] }) {
  return (
    <div className={className} aria-hidden="true">
      {labels.map((label) => (
        <span key={label}>{label}</span>
      ))}
    </div>
  );
}

function Squares() {
  return RANKS.flatMap((rank, row) =>
    FILES.map((file, column) => (
      <rect
        key={file + rank}
        x={column * 100}
        y={row * 100}
        width="100"
        height="100"
        fill={(row + column) % 2 ? "var(--board-dark)" : "var(--board-light)"}
      />
    )),
  );
}

/** Drawn under the pieces. */
function SquareMarks({ board }: { board: BoardData }) {
  const { highlightedSquares, checkmateSquare, attacks } = board;
  return (
    <>
      {highlightedSquares.map((square) => (
        <Ring key={square} square={square} colour={VIOLET} fill={LILAC} />
      ))}
      {attacks.map((attack) => (
        <Ring key={attack} square={attack.slice(2, 4)} colour={NIGHT} fill="none" />
      ))}
      {checkmateSquare && <Ring square={checkmateSquare} colour={NIGHT} fill="none" />}
    </>
  );
}

function PieceDrawing({ piece: { colour, type, square } }: { piece: Piece }) {
  const { shape, detail } = PIECE_SHAPES[type];
  const { x, y } = centreOf(square);
  const isWhite = colour === "white";
  return (
    <g
      data-piece={`${colour} ${type} ${square}`}
      transform={`translate(${x - 50} ${y - 50})`}
      fill={isWhite ? "#fff" : NIGHT}
      stroke={NIGHT}
      strokeWidth="4"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {shape}
      <path d={detail} fill="none" stroke={isWhite ? NIGHT : LILAC} strokeWidth="3" />
    </g>
  );
}

/** Drawn over the pieces. */
function Arrows({
  board: { moves, attacks, isNotAllowed, checkmateSquare },
}: {
  board: BoardData;
}) {
  const mateCentre = checkmateSquare && centreOf(checkmateSquare);
  const isNumbered = moves.length > 1;
  return (
    <>
      {mateCentre && <Badge x={mateCentre.x + 45} y={mateCentre.y - 22} text="#" colour={NIGHT} />}
      {!isNotAllowed &&
        moves.map((move, index) => (
          <Arrow
            key={index}
            move={move}
            colour={index === 0 ? VIOLET : NIGHT}
            sideShift={isNumbered ? -22 : 0}
            endShift={isNumbered ? 22 : 0}
            number={isNumbered ? index + 1 : undefined}
          />
        ))}
      {attacks.map((attack) => (
        <Arrow key={attack} move={attack} colour={NIGHT} endShift={-28} isDashed />
      ))}
      {isNotAllowed &&
        moves.map((move) => (
          <g key={move}>
            <Arrow move={move} colour={ROSE} sideShift={20} endShift={-32} />
            <CrossBadge square={move.slice(2, 4)} colour={ROSE} />
          </g>
        ))}
    </>
  );
}
