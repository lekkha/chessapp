# The 20 test questions: the app's answers

Asked on 27 December 2026, at the end of Sprint 4. The last answer used a web search, and its sources are not listed here. Someone who knows chess still needs to check these answers.

## 1. How does castling work?

> **Castling** moves the king and one rook in a single turn. The king moves two squares towards the rook, then the rook goes to the square the king crossed. This is written 0-0 for kingside or 0-0-0 for queenside.
>
> You cannot castle if your king or the rook has moved. You also cannot castle for now if your king is in check, if it would cross or land on an attacked square, or if any piece stands between the king and the rook.

- Article shown: 3.8.2
- Board: White castles on the king’s side: king to g1, rook to f1.
- Time: 3.0 s

## 2. Can I castle if I'm in check?

> You cannot castle for now if your king is in check. You also cannot castle if your king would cross or land on an attacked square, or if any piece stands between the king and the rook.

- Article shown: 3.8.2.2
- Board: White can’t castle here. The black rook attacks the king, so White is in check.
- Time: 1.8 s

## 3. What is en passant?

> **En passant** is a special pawn capture. If an opponent's pawn moves two squares and lands beside your pawn, you may capture it as if it had moved only one square. Your pawn moves diagonally to the square the other pawn passed over. You may capture this way only on your very next move.

- Article shown: 3.7.3.1
- Board: Black’s pawn has just moved from d7 to d5. White’s pawn captures it by moving to d6.
- Time: 1.7 s

## 4. How does the knight move?

> A **knight** moves in an L shape. This means it moves two squares in a straight line, then one square to the side. It is the only piece that can jump over other pieces during its move.

- Article shown: 3.6
- Board: The knight can jump to any of these squares.
- Time: 1.3 s

## 5. Can a pawn move two squares?

> On its first move, a `pawn` may move forward two squares instead, if both squares are empty.

- Article shown: 3.7.2
- Board: On its first move, the pawn can go to e3 or e4.
- Time: 3.9 s

## 6. How does a pawn capture?

> A pawn captures one square diagonally forward. It cannot capture straight ahead.

- Article shown: 3.7.3
- Board: White’s pawn can capture on d5 or f5, but not straight ahead on e5.
- Time: 2.7 s

## 7. Can I have two queens?

> Yes, you can have two or more queens. When a pawn reaches the far end of the board, it undergoes **promotion**. This is when a pawn is replaced by a queen, rook, bishop, or knight. You may choose a queen even if your original queen is still on the board.

- Article shown: 3.7.3.4
- Board: White’s pawn reaches the far end on e8 and becomes a queen, rook, bishop or knight.
- Time: 2.6 s

## 8. Can a white queen on e2 move to h5?

> Yes, a queen can move along a **diagonal**, which is a slanted line of squares of the same colour.
>
> The path must be empty because a queen cannot jump over other pieces. If the path from `e2` to `h5` is clear of other pieces, the move is legal.

- Article shown: 3.4
- Board: The queen can move any distance in a straight or slanted line.
- Time: 4.6 s

## 9. What is the difference between check and checkmate?

> A king is in **check** when an opponent's piece attacks it. You must get out of check by moving the king, blocking the attack or capturing the attacker.
>
> **Checkmate** is when the king is under attack and has no legal way to escape. This ends the game and wins for the player who gives it.

- Article shown: 1.4.1
- Board: White’s rook moves from e1 to e8. Checkmate.
- Time: 2.1 s

## 10. What can I do when I'm in check?

> When you are in **check**, your king is under attack. You must make a legal move to get out of it. You can move the king to a safe square, block the attack with another piece, or capture the piece that is attacking your king.

- Article shown: 3.9.2
- Board: Black’s rook attacks White’s king, so White is in check.
- Time: 2.9 s

## 11. What is stalemate, and who wins?

> Stalemate is a draw, meaning neither player wins. It happens when the player whose turn it is has no legal move available, but their king is not in check.

- Article shown: 5.2.1
- Board: It’s Black’s turn. The king isn’t in check, but White attacks every square it could move to. It’s a draw.
- Time: 2.0 s

## 12. When is a game a draw?

> A game ends in a draw in these cases:
>
> - Stalemate: The player to move has no legal move and is not in check.
> - Insufficient material: Neither side can ever give checkmate.
> - Agreement: Both players agree to a draw.
> - Repetition: You may claim a draw on your turn if the same position appears for the third time. The game is a draw without a claim if it appears five times.
> - 50-move rule: You may claim a draw on your turn if 50 moves have passed with no capture and no pawn move. It is a draw without a claim after 75 moves.

- Article shown: 5.2.1
- Board: It’s Black’s turn. The king isn’t in check, but White attacks every square it could move to. It’s a draw.
- Time: 2.1 s

## 13. What happens if the same position keeps repeating?

> On your turn, you may claim a draw if the same position has appeared, or is about to appear, for at least the third time. This requires it to be the same player's turn, with the same moves possible for both sides. The positions do not need to come one after another.
>
> The game is a draw without a claim when the same position has appeared at least five times.

- Article shown: 9.2
- Board: none
- Time: 3.0 s

## 14. What is the 50-move rule?

> On your turn, you may claim a draw if both players have made 50 moves in a row with no capture and no pawn move.

- Article shown: 9.3
- Board: none
- Time: 1.9 s

## 15. If I touch a piece, do I have to move it?

> If you touch your own piece meaning to move it, you must move it if it has a legal move. If you touch an opponent's piece meaning to capture it, you must capture it if you legally can. If no piece you touched can legally move, you may make any legal move.

- Article shown: 4.3.1
- Board: none
- Time: 3.8 s

## 16. Can the king capture a piece?

> Yes, the king can capture an opponent's piece. To capture, the king moves one square to the square occupied by that piece. You may not capture a piece if the move would place your own king under attack.

- Article shown: 3.1.1
- Board: The king can move one square in any direction.
- Time: 2.0 s

## 17. Can a pinned piece still give check?

> Yes. A piece can give check even if it is pinned and cannot legally move. Article 3.9.1 states that a king is in check when an opponent's piece attacks it, even if that piece cannot itself move.

- Article shown: 3.9.1
- Board: Black’s rook attacks White’s king, so White is in check.
- Time: 2.2 s

## 18. What happens if I run out of time?

> If you run out of time in a game with a clock, you lose. It is a draw instead if your opponent could never give checkmate, meaning they lack the pieces required to force a win.

- Article shown: 6.9
- Board: none
- Time: 2.4 s

## 19. What happens if I make an illegal move?

> If an illegal move is found, the position goes back to how it was before that move. You must then make a legal move, with the same piece if it has one. In a game with a clock, for your first completed illegal move, the opponent gets two extra minutes. A second one loses the game, or is a draw if the opponent could never give checkmate.

- Article shown: 7.5.1
- Board: none
- Time: 4.3 s

## 20. Why does White always go first?

> According to **Article 1.2**, White makes the first move. The official rules do not state why this is the case. Historically, it is not certain why White was chosen, but experts suggest it helped with uniformity, aesthetic preference, or visual clarity in older printed diagrams.

- Article shown: 1.2
- Board: none
- Time: 6.6 s
