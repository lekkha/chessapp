# The 20 test questions: the app's answers

Asked on 27 December 2026, at the end of Sprint 6, in a live build of the app. The last answer used a web search, and its sources are not listed here. Claude found no wrong answers. The project owner approved the answers from Sprint 4, but has not read these yet.

## 1. How does castling work?

> **Castling** moves the king and one rook in a single turn. The king moves two squares towards the rook, then the rook goes to the square the king crossed. On the king's side this is written `0-0`, and on the queen's side `0-0-0`.
>
> - You cannot castle if your king or that rook has moved.
> - You cannot castle if your king is in check, if it would cross or land on an attacked square, or if any piece stands between the king and the rook.

- Article shown: 3.8.2
- Board: White castles on the king’s side: king to g1, rook to f1.
- Time: 5.8 s

## 2. Can I castle if I'm in check?

> No, you cannot castle for now if your king is in check. You also cannot castle if your king would cross or land on an attacked square, or if any piece stands between the king and the rook. You may castle later if this changes.

- Article shown: 3.8.2.2
- Board: White can’t castle here. The black rook attacks the king, so White is in check.
- Time: 4.6 s

## 3. What is en passant?

> En passant is a special pawn capture. If an opponent's pawn moves two squares and lands beside your pawn, you may capture it as if it had moved only one square. Your pawn moves diagonally to the square the other pawn passed over. You may only capture en passant on your very next move.

- Article shown: 3.7.3.1
- Board: Black’s pawn has just moved from d7 to d5. White’s pawn captures it by moving to d6.
- Time: 1.8 s

## 4. How does the knight move?

> A **knight** moves in an L shape. It moves two squares in a straight line, then one square to the side. It is the only piece that can jump over other pieces.

- Article shown: 3.6
- Board: The knight can jump to any of these squares.
- Time: 1.8 s

## 5. Can a pawn move two squares?

> Yes, on its first move, a pawn may move forward two squares instead of one. This is only allowed if both squares directly in front of the pawn are empty.

- Article shown: 3.7.2
- Board: On its first move, the pawn can go to e3 or e4.
- Time: 1.9 s

## 6. How does a pawn capture?

> A pawn captures one square diagonally forward. It cannot capture straight ahead.
>
> There is also a special capture called **en passant**. If an opponent's pawn moves two squares and lands beside your pawn, you may capture it as if it had moved only one square. Your pawn moves diagonally to the square the other pawn passed over.

- Article shown: 3.7.3
- Board: White’s pawn can capture on d5 or f5, but not straight ahead on e5.
- Time: 2.0 s

## 7. Can I have two queens?

> Yes. When a pawn reaches the far end of the board, it must be replaced by a queen, rook, bishop or knight of its own colour. This is **promotion**. You may choose any of these pieces, even if you still have yours. You can have two or more queens.

- Article shown: 3.7.3.4
- Board: White’s pawn reaches the far end on e8 and becomes a queen, rook, bishop or knight.
- Time: 3.0 s

## 8. Can a white queen on e2 move to h5?

> Yes, a queen can move any distance along a file, rank, or diagonal. A move from `e2` to `h5` is a diagonal move, so the queen may move there if the path is clear and the destination square is empty or holds an opponent's piece.

- Article shown: 3.4
- Board: The queen can move any distance in a straight or slanted line.
- Time: 2.4 s

## 9. What is the difference between check and checkmate?

> A king is in **check** when an opponent's piece attacks it. You must get out of check by moving the king, blocking the attack, or capturing the attacker. **Checkmate** is when the king is in check and has no legal way to escape. Checkmate wins and ends the game at once.

- Article shown: 1.4.1
- Board: White’s rook moves from e1 to e8. Checkmate.
- Time: 2.2 s

## 10. What can I do when I'm in check?

> If you are in check, you must make a legal move to get out of it. You have three choices:
>
> - Move your king to a square that is not under attack.
> - Block the attack by placing another piece between your king and the attacking piece.
> - Capture the piece that is attacking your king.

- Article shown: 3.9.2
- Board: Black’s rook attacks White’s king, so White is in check.
- Time: 2.0 s

## 11. What is stalemate, and who wins?

> Stalemate is a draw. It happens when the player to move has no legal move available, but their king is not currently in check. Because it is a draw, neither player wins the game.

- Article shown: 5.2.1
- Board: It’s Black’s turn. The king isn’t in check, but White attacks every square it could move to. It’s a draw.
- Time: 1.7 s

## 12. When is a game a draw?

> A game ends in a draw if the opponent could never give checkmate, or if both players agree to one. You may claim a draw if the same position appears for the third time or after 50 moves with no capture or pawn move. Other draws happen by stalemate, the 75-move rule, or the fifth time a position appears.

- Article shown: 5.2.1
- Board: It’s Black’s turn. The king isn’t in check, but White attacks every square it could move to. It’s a draw.
- Time: 2.3 s

## 13. What happens if the same position keeps repeating?

> On your turn, you may claim a draw if the same position has appeared for at least the third time. The same player must have the turn, and the same moves must be possible. The game is a draw without a claim when the same position has appeared at least five times.

- Article shown: 9.2
- Board: none
- Time: 1.8 s

## 14. What is the 50-move rule?

> On your turn, you may claim a draw if both players have made 50 moves in a row with no capture and no pawn move.

- Article shown: 9.3
- Board: none
- Time: 1.8 s

## 15. If I touch a piece, do I have to move it?

> If you touch your own piece meaning to move it, you must move it if it has a legal move. If you touch an opponent's piece meaning to capture it, you must capture it if you legally can. If no piece you touched can move or be captured, you may make any legal move.

- Article shown: 4.3.1
- Board: none
- Time: 2.0 s

## 16. Can the king capture a piece?

> Yes, the king can capture an opponent's piece. The king moves one square in any direction to do this. However, it cannot capture a piece if the square is under attack by an opponent's piece. A king cannot make a move that puts itself in check, which is an attack on the king.

- Article shown: 3.8.1
- Board: The king can move one square in any direction.
- Time: 3.0 s

## 17. Can a pinned piece still give check?

> Yes. A piece still attacks squares even when it cannot move because that would expose its own king. A king is in check when an opponent's piece attacks it, even if that piece cannot itself move.

- Article shown: 3.1.3
- Board: Black’s rook attacks White’s king, so White is in check.
- Time: 1.7 s

## 18. What happens if I run out of time?

> If you run out of time, you lose. It is a draw instead if your opponent could never give checkmate.

- Article shown: 6.9
- Board: none
- Time: 1.5 s

## 19. What happens if I make an illegal move?

> An illegal move, a move that breaks the rules of piece movement, forces the board back to the position before that move in a game with a clock. You must then make a legal move using the same piece if possible.
>
> Your first illegal move gives your opponent two extra minutes. A second illegal move causes you to lose, unless your opponent could never give checkmate, which makes it a draw.

- Article shown: 7.5.1
- Board: none
- Time: 4.1 s

## 20. Why does White always go first?

> White makes the first move because modern rules give the opening turn to the light-colored pieces. This custom became standard in the late 19th century to keep play consistent for books and tournaments. Earlier, players could choose their color or decide who moved first by drawing lots.

- Article shown: 1.2
- Board: none
- Time: 10.2 s
