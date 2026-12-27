import { useEffect, useMemo, useRef, useState } from "react";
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
import { ErrorAlert } from "./ErrorAlert";
import { SendingStatus } from "./SendingStatus";
import type { MessageError } from "./sendMessage";

export type ConfirmationState =
  { name: "waiting" } | { name: "confirming" } | { name: "failed"; error: MessageError };

/** What the user can do with the newest position. Older cards have no buttons. */
export interface PositionActions {
  state: ConfirmationState;
  /** True while a message is on its way. */
  isBusy: boolean;
  /** L6: a changed position cannot be sent during a pause. */
  isPaused: boolean;
  /** L2: false during a pause, except once for the message that reached the limit. */
  canConfirm: boolean;
  onConfirm: () => void;
  onChange: () => void;
}

interface PositionCheckProps {
  position: Position;
  isConfirmed: boolean;
  actions?: PositionActions;
}

/** P5: the user checks the position before the app looks for a move. */
export function PositionCheck({ position, isConfirmed, actions }: PositionCheckProps) {
  const [wasButtonUsed, setWasButtonUsed] = useState(false);
  const isConfirming = actions?.state.name === "confirming";
  // During a pause there is no message area to show the progress, so the card stays and shows it.
  if (isConfirmed || (isConfirming && !actions?.isPaused)) {
    return <ConfirmedRow position={position} takesFocus={isConfirming || wasButtonUsed} />;
  }
  const confirm = () => {
    setWasButtonUsed(true);
    actions?.onConfirm();
  };
  return (
    <PositionCard position={position} actions={actions && { ...actions, onConfirm: confirm }} />
  );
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
  isPaused,
  canConfirm,
  onConfirm,
  onChange,
}: PositionActions) {
  const confirmButtonRef = useRef<HTMLButtonElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);
  const isConfirming = state.name === "confirming";
  const hasFailed = state.name === "failed";
  const error = hasFailed && describeError(state.error, { type: "position", isPaused });

  useEffect(() => {
    // Each of these replaces the element that had focus.
    if (hasFailed) confirmButtonRef.current?.focus();
    if (isConfirming) statusRef.current?.focus();
  }, [hasFailed, isConfirming]);

  return (
    <div className="position-actions">
      {error && <ErrorAlert title={error.title} advice={error.advice} />}
      {/* Always present, because screen readers announce only changes inside it. */}
      <div ref={statusRef} role="status" tabIndex={-1}>
        {isConfirming && <SendingStatus text={WORDING.lookingForBestMove} />}
      </div>
      {!isConfirming && (
        <div className="actions">
          <Button
            ref={confirmButtonRef}
            variant="primary"
            disabled={isBusy || !canConfirm}
            onClick={onConfirm}
          >
            {error && error.canRetry ? WORDING.tryAgain : WORDING.findMyBestMove}
          </Button>
          <Button variant="secondary" disabled={isBusy || isPaused} onClick={onChange}>
            {WORDING.changePosition}
          </Button>
        </div>
      )}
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
