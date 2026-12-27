// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { Piece, Position } from "@/shared/boardData";
import type { ChatReply } from "@/shared/chatApi";
import { describePosition } from "./describePosition";
import { reviewReply } from "./reviewPosition";
import { toFen } from "./rulesLibrary";

type PositionReply = Extract<ChatReply, { type: "positionToConfirm" }>;

const PIECE_TYPES = { k: "king", q: "queen", r: "rook", b: "bishop", n: "knight", p: "pawn" };

/** Reads the pieces from the start of a FEN position. */
function readPieces(fen: string): Piece[] {
  return fen.split("/").flatMap((row, rowIndex) =>
    [...row.replace(/\d/g, (count) => " ".repeat(Number(count)))].flatMap((letter, column) =>
      letter === " "
        ? []
        : [
            {
              colour: letter === letter.toUpperCase() ? ("white" as const) : ("black" as const),
              type: PIECE_TYPES[letter.toLowerCase() as keyof typeof PIECE_TYPES] as Piece["type"],
              square: `${"abcdefgh"[column]}${8 - rowIndex}`,
            },
          ],
    ),
  );
}

function review(
  fen: string,
  sideToMove: Position["sideToMove"],
  changes: Partial<Position> = {},
  known: Partial<PositionReply> = {},
) {
  return reviewReply({
    type: "positionToConfirm",
    text: "Is this right?",
    position: {
      pieces: readPieces(fen),
      sideToMove,
      castlingRights: [],
      enPassantSquare: null,
      ...changes,
    },
    isCastlingKnown: false,
    isEnPassantKnown: false,
    ...known,
  });
}
const fenOf = (reply: ChatReply) =>
  reply.type === "positionToConfirm" ? toFen(reply.position) : reply;

const CASTLING = "k7/8/8/8/8/8/8/4K2R";
const EN_PASSANT = "6k1/8/8/3pP3/8/8/8/6K1";

describe("a position to confirm", () => {
  it("needs no more questions when nothing else affects the move", () => {
    const fen = "6k1/5ppp/8/8/8/8/1r3PPP/4R1K1";
    expect(fenOf(review(fen, "white"))).toBe(`${fen} w - - 0 1`);
  });

  it("asks about castling, then keeps the answer", () => {
    expect(review(CASTLING, "white")).toMatchObject({
      type: "missingDetails",
      text: expect.stringContaining("Is castling still allowed for White on the king’s side?"),
      positionSoFar: "White: king e1, rook h1. Black: king a8. It’s White’s turn.",
    });
    const yes = review(CASTLING, "white", { castlingRights: ["whiteKingside"] });
    expect(fenOf(yes)).toBe(`${CASTLING} w K - 0 1`);
    const no = review(CASTLING, "white", {}, { isCastlingKnown: true });
    expect(fenOf(no)).toBe(`${CASTLING} w - - 0 1`);
  });

  it("lists every castling move when there are several", () => {
    expect(review("r3k3/8/8/8/8/8/8/4K2R", "white")).toMatchObject({
      text: expect.stringMatching(/- White on the king’s side\n- Black on the queen’s side/),
    });
  });

  it("asks about en passant, then keeps the answer", () => {
    expect(review(EN_PASSANT, "white")).toMatchObject({
      type: "missingDetails",
      text: expect.stringContaining("Did Black’s pawn on d5 move two squares"),
    });
    const yes = review(EN_PASSANT, "white", { enPassantSquare: "d6" });
    expect(fenOf(yes)).toBe(`${EN_PASSANT} w - d6 0 1`);
    const no = review(EN_PASSANT, "white", {}, { isEnPassantKnown: true });
    expect(fenOf(no)).toBe(`${EN_PASSANT} w - - 0 1`);
  });

  it.each([
    ["the pawn could not have moved two squares", "6k1/3p4/8/3pP3/8/8/8/6K1"],
    ["the capture would expose the king", "6k1/8/8/K2pP2r/8/8/8/8"],
  ])("does not ask about en passant when %s", (_name, fen) => {
    expect(review(fen, "white").type).toBe("positionToConfirm");
  });

  it("drops rights that the pieces rule out", () => {
    const reply = review("6k1/8/8/8/8/8/8/R5K1", "white", {
      castlingRights: ["whiteKingside"],
      enPassantSquare: "d6",
    });
    expect(fenOf(reply)).toBe("6k1/8/8/8/8/8/8/R5K1 w - - 0 1");
  });
});

describe("missing details", () => {
  it.each([
    ["only a queen", "8/8/8/8/8/8/4Q3/8", null, /both kings and any other pieces\? Whose turn/],
    ["no black king", "8/8/8/8/8/8/4Q3/4K3", "white", /Which square is Black’s king on\?$/],
    ["no turn", "6k1/8/8/8/8/8/4Q3/4K3", null, /Whose turn is it\?$/],
  ] as const)("asks when there is %s", (_name, fen, side, text) => {
    expect(review(fen, side)).toMatchObject({
      type: "missingDetails",
      text: expect.stringMatching(text),
    });
  });
});

describe("a position that cannot happen", () => {
  it.each([
    ["two white kings", "4k3/8/8/8/8/8/8/4K1K1", "two white kings|2 white kings, on e1 and g1"],
    ["a pawn on the last row", "P3k3/8/8/8/8/8/8/4K3", "white pawn on a8"],
    ["nine pawns", "4k3/8/8/8/8/P7/PPPPPPPP/4K3", "9 white pawns"],
    [
      "the side that waits in check",
      "4k3/8/8/8/8/8/8/K3R3",
      "Black’s king is already under attack",
    ],
    ["kings side by side", "8/8/8/3kK3/8/8/8/8", "Both kings"],
  ])("explains %s", (_name, fen, text) => {
    expect(review(fen, "white")).toEqual({
      type: "impossiblePosition",
      text: expect.stringMatching(text),
      positionSoFar: expect.stringContaining("White: "),
    });
  });

  it("explains two pieces on one square", () => {
    const pieces = readPieces("4k3/8/8/8/8/8/8/4K3");
    const reply = review("", "white", { pieces: [...pieces, { ...pieces[0]!, type: "queen" }] });
    expect(reply).toMatchObject({
      type: "impossiblePosition",
      text: expect.stringContaining("e8"),
    });
  });
});

describe("a game that is over", () => {
  it.each([
    ["checkmate", "k7/1Q6/1K6/8/8/8/8/8", "black", /checkmate.*Black’s king.*White wins/],
    ["stalemate", "7k/5K2/6Q1/8/8/8/8/8", "black", /stalemate.*draw/],
    ["king against king", "7k/8/8/8/8/8/8/K7", "white", /neither side/],
  ] as const)("explains %s", (_name, fen, side, text) => {
    expect(review(fen, side)).toMatchObject({
      type: "gameOver",
      text: expect.stringMatching(text),
    });
  });
});

it("says who cannot castle when the user named only one side", () => {
  const reply = review("r3k2r/8/8/8/8/8/8/R3K2R", "white", { castlingRights: ["whiteKingside"] });
  expect(reply.type === "positionToConfirm" && describePosition(reply.position)).toContain(
    "White can still castle on the king’s side, but not on the queen’s side. Black can’t castle.",
  );
});

it("describes the rights that the user confirmed, and leaves out what is not known", () => {
  const position: Position = {
    pieces: readPieces(CASTLING),
    sideToMove: "white",
    castlingRights: [],
    enPassantSquare: null,
  };
  const start = "White: king e1, rook h1. Black: king a8. It’s White’s turn.";
  expect(describePosition(position)).toBe(`${start} White can’t castle.`);
  expect(describePosition({ ...position, castlingRights: ["whiteKingside"] })).toBe(
    `${start} White can still castle on the king’s side.`,
  );
  expect(describePosition(position, { isCastlingKnown: false, isEnPassantKnown: true })).toBe(
    start,
  );
});
