import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { BoardData } from "@/shared/boardData";
import {
  BEST_MOVE_BOARD,
  CASTLING_BOARD,
  NOT_ALLOWED_BOARD,
  STARTING_POSITION_BOARD,
} from "@/shared/exampleBoards";
import { Board } from "./Board";
import { centreOf } from "./boardMarks";

afterEach(cleanup);

const marks = (container: HTMLElement, name: "arrow" | "ring" | "piece") =>
  [...container.querySelectorAll(`[data-${name}]`)].map((mark) =>
    mark.getAttribute(`data-${name}`),
  );

describe("Board", () => {
  it.each<[string, BoardData, string[], string[]]>([
    ["starting position", STARTING_POSITION_BOARD, [], []],
    ["castling", CASTLING_BOARD, ["e1g1", "h1f1"], ["g1", "f1"]],
    ["best move", BEST_MOVE_BOARD, ["e1e8"], ["e8", "g8"]],
    ["not allowed", NOT_ALLOWED_BOARD, ["f8f1", "e1g1"], ["f1"]],
  ])("draws the %s example", (_name, board, arrows, rings) => {
    const { container } = render(<Board data={board} />);
    expect(marks(container, "arrow")).toEqual(arrows);
    expect(marks(container, "ring")).toEqual(rings);
    expect(marks(container, "piece")).toEqual(
      board.position.pieces.map(({ colour, type, square }) => `${colour} ${type} ${square}`),
    );
    expect(screen.getByRole("img", { name: board.description })).toBeTruthy();
    expect(screen.getByText(board.caption)).toBeTruthy();
  });

  it("puts each square in the right place, with White at the bottom", () => {
    expect(["a8", "h1", "e4"].map(centreOf)).toEqual([
      { x: 50, y: 50 },
      { x: 750, y: 750 },
      { x: 450, y: 450 },
    ]);
  });

  it("labels only a move that is not allowed", () => {
    render(<Board data={BEST_MOVE_BOARD} />);
    expect(screen.queryByText("Not allowed")).toBeNull();
    render(<Board data={NOT_ALLOWED_BOARD} />);
    expect(screen.getByText("Not allowed")).toBeTruthy();
  });

  it.each([
    ["no data", undefined],
    ["a missing description", { ...BEST_MOVE_BOARD, description: undefined }],
    ["an arrow off the board", { ...BEST_MOVE_BOARD, moves: ["e1e9"] }],
    ["an illegal move", { ...BEST_MOVE_BOARD, moves: ["e1d8"] }],
  ])("draws nothing for %s", (_name, data) => {
    expect(render(<Board data={data} />).container.innerHTML).toBe("");
  });
});
