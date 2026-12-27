import { useEffect, useMemo, useRef } from "react";
import {
  COLOUR_NAMES,
  describeCastling,
  describeEnPassant,
  listPieces,
} from "@/chess/describePosition";
import type { BoardData, Position } from "@/shared/boardData";
import { describePieces } from "@/shared/describePieces";
import { WORDING } from "@/shared/wording";
import { Board } from "@/ui/board/Board";
import { Button } from "@/ui/shared/Button";
import { Icon } from "@/ui/shared/Icon";
import { describeError } from "./describeError";
import type { MessageError } from "./sendMessage";

export type ConfirmationState =
  { name: "waiting" } | { name: "confirming" } | { name: "failed"; error: MessageError };

/** What the user can do with the newest position. Older cards have no buttons. */
export interface PositionActions {
  state: ConfirmationState;
  /** True while a message is on its way. */
  isBusy: boolean;
  onConfirm: () => void;
  onChange: () => void;
  /** SCRUM-17 uses this during a pause, when a changed position cannot be sent. */
  isChangeDisabled?: boolean;
}

interface PositionCheckProps {
  position: Position;
  isConfirmed: boolean;
  actions?: PositionActions;
}

/** P5: the user checks the position before the app looks for a move. */
export function PositionCheck({ position, isConfirmed, actions }: PositionCheckProps) {
  const isConfirming = actions?.state.name === "confirming";
  if (isConfirmed || isConfirming) {
    return <ConfirmedRow position={position} takesFocus={isConfirming} />;
  }
  return <PositionCard position={position} actions={actions} />;
}

function PositionCard({ position, actions }: Pick<PositionCheckProps, "position" | "actions">) {
  const board = useMemo(() => createPositionBoard(position), [position]);
  const castling = describeCastling(position);
  const enPassant = describeEnPassant(position);
  return (
    <div className="card position-check">
      <div className="answer-text">
        <div>
          <h2 className="heading">{WORDING.isThisYourPosition}</h2>
          <p>{WORDING.checkPosition}</p>
        </div>
        <p>
          <strong>White:</strong> {listPieces(position.pieces, "white")}
        </p>
        <p>
          <strong>Black:</strong> {listPieces(position.pieces, "black")}
        </p>
        <p>
          <strong>Next to move:</strong> {position.sideToMove && COLOUR_NAMES[position.sideToMove]}
        </p>
        {castling && (
          <p>
            <strong>Castling:</strong> {castling}
          </p>
        )}
        {enPassant && (
          <p>
            <strong>En passant:</strong> {enPassant}
          </p>
        )}
      </div>
      <Board data={board} />
      {actions && <PositionButtons {...actions} />}
    </div>
  );
}

function PositionButtons({
  state,
  isBusy,
  onConfirm,
  onChange,
  isChangeDisabled = false,
}: PositionActions) {
  const confirmButtonRef = useRef<HTMLButtonElement>(null);
  const error = state.name === "failed" ? describeError(state.error, "") : undefined;
  const hasFailed = error !== undefined;

  useEffect(() => {
    // The "Position confirmed" row had focus, and the card has just replaced it.
    if (hasFailed) confirmButtonRef.current?.focus();
  }, [hasFailed]);

  return (
    <div className="position-actions">
      {error && (
        <div className="alert" role="alert">
          <Icon name="alert" />
          <div>
            <strong>{error.title}</strong>
            {error.advice}
          </div>
        </div>
      )}
      <div className="actions">
        <Button ref={confirmButtonRef} variant="primary" disabled={isBusy} onClick={onConfirm}>
          {WORDING.findMyBestMove}
        </Button>
        <Button variant="secondary" disabled={isBusy || isChangeDisabled} onClick={onChange}>
          {WORDING.changePosition}
        </Button>
      </div>
    </div>
  );
}

function ConfirmedRow({ position, takesFocus }: { position: Position; takesFocus: boolean }) {
  const rowRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (takesFocus) rowRef.current?.focus(); // The button that had focus is gone.
  }, [takesFocus]);
  return (
    <div ref={rowRef} className="position-confirmed" tabIndex={-1}>
      <Icon name="check" />
      <strong>{WORDING.positionConfirmed}</strong>
      <span className="muted">{describeTurn(position)}</span>
    </div>
  );
}

function describeTurn({ sideToMove }: Position): string {
  return sideToMove ? `${COLOUR_NAMES[sideToMove]} to move` : "";
}

function createPositionBoard(position: Position): BoardData {
  const turn = describeTurn(position);
  return {
    position,
    moves: [],
    isNotAllowed: false,
    attacks: [],
    highlightedSquares: [],
    checkmateSquare: null,
    caption: `Your position. ${turn}.`,
    description: `${describePieces(position.pieces)} ${turn}.`,
  };
}
