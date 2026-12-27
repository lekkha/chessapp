# The 20 test questions: the app's answers

Asked on 27 December 2026, with the instructions that keep answers short and close to `content/chess-rules.md`. Someone who knows chess still needs to check them.

## 1. How does castling work?

> **Castling** moves the king and one rook in a single turn. The king moves two squares towards the rook, and the rook hops to the square the king just crossed.
>
> You cannot castle if the king or that rook has already moved. You also cannot castle if the king is in check, or if the king would pass through an attacked square.

- Article shown: 3.8.2
- Board: White castles on the king’s side: king to g1, rook to f1.
- Time: 4.0 s

## 2. Can I castle if I'm in check?

> You cannot castle if your king is in check. You also cannot castle if your king would cross or land on an attacked square. If the situation changes, you may be able to castle later.

- Article shown: 3.8.2.2
- Board: White can’t castle here. The black rook attacks the king, so White is in check.
- Time: 4.3 s

## 3. What is en passant?

> **En passant** is a special pawn capture. If an opponent's pawn moves two squares and lands beside your pawn, you may capture it as if it had moved only one square. Your pawn moves diagonally to the square the other pawn passed over. You may only capture en passant on your very next move.

- Article shown: 3.7.3.1
- Board: Black’s pawn has just moved from d7 to d5. White’s pawn captures it by moving to d6.
- Time: 4.1 s

## 4. How does the knight move?

> A **knight** moves in an L shape. It goes two squares in a straight line, then one square to the side. It can jump over other pieces.

- Article shown: 3.6
- Board: The knight can jump to any of these squares.
- Time: 1.8 s

## 5. Can a pawn move two squares?

> On its first move, a **pawn** may move forward two squares if both squares are empty. It never moves backwards. A **pawn** moves forward one square if that square is empty.

- Article shown: 3.7.2
- Board: On its first move, the pawn can go to e3 or e4.
- Time: 5.2 s

## 6. How does a pawn capture?

> A pawn captures one square diagonally forward. It cannot capture straight ahead.
>
> There is also a special capture called **en passant**. If an opponent's pawn moves two squares and lands beside your pawn, you may capture it as if it moved only one square. You move diagonally to the square the other pawn passed over.

- Article shown: 3.7.3
- Board: White’s pawn can capture on d5 or f5, but not straight ahead on e5.
- Time: 1.5 s

## 7. Can I have two queens?

> Yes, you can have two or more queens. When a pawn reaches the far end of the board, it must be promoted. You may choose a queen, even if you still have your original queen on the board.

- Article shown: 3.7.3.4
- Board: White’s pawn reaches the far end on e8 and becomes a queen, rook, bishop or knight.
- Time: 2.4 s

## 8. Can a white queen on e2 move to h5?

> Yes, a queen can move any distance along a diagonal. If the path from `e2` to `h5` is clear, your queen can move there. The queen cannot jump over other pieces on its path.

- Article shown: 3.4
- Board: The queen can move any distance in a straight or slanted line.
- Time: 1.8 s

## 9. What is the difference between check and checkmate?

> A **check** means your king is under attack by an opponent's piece. You must move out of check. **Checkmate** happens when your king is under attack and has no legal move to escape. Checkmate ends the game and the player who delivers it wins.

- Article shown: 1.4.1
- Board: White’s rook moves from e1 to e8. Checkmate.
- Time: 1.4 s

## 10. What can I do when I'm in check?

> When you are in **check**, you must get out of it. You have three ways to do this: move your king to a safe square, block the attack with another piece, or capture the piece that is attacking your king.

- Article shown: 3.9.2
- Board: Black’s rook attacks White’s king, so White is in check.
- Time: 1.5 s

## 11. What is stalemate, and who wins?

> **Stalemate** is a draw. It happens when the player whose turn it is has no legal move but is not in check. Because it is a draw, neither player wins.

- Article shown: 5.2.1
- Board: It’s Black’s turn. The king isn’t in check, but White attacks every square it could move to. It’s a draw.
- Time: 1.4 s

## 12. When is a game a draw?

> A game is a draw in several ways. Stalemate is a draw. The game is a draw if neither side could ever give checkmate. Players may agree to a draw. A player may claim a draw if the same position appears for the third time, or after 50 moves with no capture and no pawn move. The game is a draw without a claim after the same position appears five times, or after 75 moves.

- Article shown: 5.2.2
- Board: It’s Black’s turn. The king isn’t in check, but White attacks every square it could move to. It’s a draw.
- Time: 8.0 s

## 13. What happens if the same position keeps repeating?

> On your turn, you may claim a draw if the same position has appeared, or is about to appear, for at least the third time. It must be the same player's turn, with the same moves possible.
>
> The game is a draw without a claim when the same position has appeared at least five times.

- Article shown: 9.2
- Board: none
- Time: 7.9 s

## 14. What is the 50-move rule?

> **The 50-move rule** lets you claim a draw on your turn. A draw is a game that ends without a winner.
>
> You may claim this if both players have made 50 moves in a row without a single capture and without a single pawn move.

- Article shown: 9.3
- Board: none
- Time: 2.4 s

## 15. If I touch a piece, do I have to move it?

> If you touch your own piece meaning to move it, you must move it if it has a legal move. If you touch an opponent's piece meaning to capture it, you must capture it if you legally can. If no piece you touched can legally move or be captured, you may make any legal move.

- Article shown: 4.3.1
- Board: none
- Time: 2.9 s

## 16. Can the king capture a piece?

> Yes, the king can capture an opponent's piece if it moves onto the square that the piece occupies. However, the king may never move to a square that is under attack by an opponent's piece.

- Article shown: 3.8.1
- Board: The king can move one square in any direction.
- Time: 3.1 s

## 17. Can a pinned piece still give check?

> Yes. A piece is **pinned** if it cannot move because that would expose its own king to attack. Even if a piece cannot move, it still attacks the squares it reaches. Article 3.9.1 states a king is in check when an opponent's piece attacks it, even if that piece cannot itself move.

- Article shown: 3.9.1
- Board: none
- Time: 4.4 s

## 18. What happens if I run out of time?

> If you run out of time, you lose the game. It is a draw instead if your opponent could never give checkmate.

- Article shown: 6.9
- Board: none
- Time: 1.8 s

## 19. What happens if I make an illegal move?

> If an illegal move is found, the position goes back to how it was before that move. You must then make a legal move, with the same piece if it has one.
>
> In a game with a clock, your opponent gets two extra minutes for your first completed illegal move. A second one loses the game, or is a draw if your opponent could never give checkmate.

- Article shown: 7.5.1
- Board: none
- Time: 4.3 s

## 20. Why does White always go first?

> The rules state that White makes the first move. They do not say why White starts. After the first move, players take turns.

- Article shown: none
- Board: none
- Time: 1.7 s
