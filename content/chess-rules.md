# Chessmate's chess rules

These rules are in our own words. They follow the FIDE Laws of Chess. The edition date and the link are in `src/shared/rulesEdition.ts`. Each rule starts with its Article number, and the server reads these numbers. If the Laws and this file ever differ, the Laws are right.

## The game

- Article 1.2: White makes the first move. After that, the players take turns. The Laws do not say why White starts.
- Article 1.4: The aim is to attack the other king so that it has no legal way to escape.
- Article 1.4.1: This is checkmate, and it wins the game. You may never leave or put your own king under attack, and a king is never captured.
- Article 2.1: The board has 64 squares, 8 by 8, light and dark in turn. Each player has a light square in the corner nearest their right hand.
- Article 2.2: Each side starts with 16 pieces: a king, a queen, two rooks, two bishops, two knights and eight pawns.
- Article 2.3: From White's left, the back row is rook, knight, bishop, queen, king, bishop, knight, rook. The pawns stand in front. Black mirrors this, so the queens face each other on the d-file. The white queen starts on a light square and the black queen on a dark square.
- Article 2.4: A column of squares is a file. A row is a rank. A slanted line of squares of one colour is a diagonal.

## How the pieces move

- Article 3.1: You cannot move to a square that holds one of your own pieces.
- Article 3.1.1: If you move to a square that holds an opponent's piece, you capture it and take it off the board.
- Article 3.1.3: A piece still attacks squares even when it cannot move because that would expose its own king.
- Article 3.2: A bishop moves any distance along a diagonal.
- Article 3.3: A rook moves any distance along a file or rank.
- Article 3.4: A queen moves any distance along a file, rank or diagonal.
- Article 3.5: Bishops, rooks and queens cannot jump over other pieces.
- Article 3.6: A knight moves in an L shape: two squares in a straight line, then one square to the side. It can jump over other pieces.
- Article 3.8.1: A king moves one square in any direction, to a square that is not under attack.

## Pawns

- Article 3.7.1: A pawn moves forward one square, if that square is empty. It never moves backwards.
- Article 3.7.2: On its first move, a pawn may move forward two squares instead, if both squares are empty.
- Article 3.7.3: A pawn captures one square diagonally forward. It cannot capture straight ahead.
- Article 3.7.3.1: En passant is a special pawn capture. If an opponent's pawn moves two squares and lands beside your pawn, you may capture it as if it had moved only one square. Your pawn moves diagonally to the square the other pawn passed over.
- Article 3.7.3.2: You may capture en passant only on your very next move. After that, the chance is gone.
- Article 3.7.3.3: When a pawn reaches the far end of the board, it must be replaced at once, in the same move, by a queen, rook, bishop or knight of its own colour. This is promotion.
- Article 3.7.3.4: You may choose any of these pieces, even if you still have yours. You can have two or more queens.
- Article 3.7.3.5: The new piece works at once, so it can give check straight away.

## Castling

- Article 3.8.2: Castling moves the king and one rook in a single turn. The king moves two squares towards the rook, then the rook goes to the square the king crossed. On the king's side this is written 0-0, and on the queen's side 0-0-0.
- Article 3.8.2.1: You lose the right to castle for the rest of the game if your king has moved. You cannot castle with a rook that has moved.
- Article 3.8.2.2: You cannot castle for now if your king is in check, if it would cross or land on an attacked square, or if any piece stands between the king and the rook. You may castle later if this changes. The rook may be under attack or cross an attacked square.

## Check and legal moves

- Article 3.9.1: A king is in check when an opponent's piece attacks it, even if that piece cannot itself move. The Laws do not require you to say "check".
- Article 3.9.2: You may not make a move that leaves or puts your own king in check. So if you are in check, you must get out of it: move the king, block the attack or capture the attacker.
- Article 3.10.1: A move is legal when it follows all the rules for how pieces move.
- Article 3.10.2: A move that breaks any of those rules is illegal.
- Article 3.10.3: A position is illegal if no series of legal moves could lead to it.

## Touching pieces

These rules matter most in over-the-board games with formal rules. Friends often play without them.

- Article 4.1: Use one hand for each move.
- Article 4.2.1: On your own turn, you may straighten a piece on its square if you first say "I adjust".
- Article 4.3.1: If you touch your own piece meaning to move it, you must move it if it has a legal move.
- Article 4.3.2: If you touch an opponent's piece meaning to capture it, you must capture it if you legally can.
- Article 4.4.1: If you touch your king and then a rook to castle, you must castle on that side if it is legal.
- Article 4.4.2: If you touch the rook first and then the king, you may not castle on that side on that move. Touch the king first.
- Article 4.5: If no piece you touched can legally move or be captured, you may make any legal move.
- Article 4.7: Once you let go of a piece after a legal move, you cannot change that move.

## How a game ends

- Article 5.1.1: Checkmate wins and ends the game at once.
- Article 5.1.2: A player who resigns loses. It is a draw instead if the opponent could never give checkmate.
- Article 5.2.1: Stalemate is a draw. It happens when the player to move has no legal move but is not in check.
- Article 5.2.2: The game is a draw if neither side could ever give checkmate, for example king against king.
- Article 5.2.3: The players may agree to a draw once both have made at least one move.
- Article 9.1: Offer a draw after you make your move and before you press the clock. You cannot take the offer back. Some events do not allow players to agree draws.
- Article 9.2: On your turn, you may claim a draw if the same position has appeared, or is about to appear, for at least the third time. It must be the same player's turn, with the same moves possible. The positions do not need to come one after another.
- Article 9.3: On your turn, you may claim a draw if both players have made 50 moves in a row with no capture and no pawn move.
- Article 9.6.1: The game is a draw without a claim when the same position has appeared at least five times.
- Article 9.6.2: The game is a draw without a claim after 75 moves by each player with no capture and no pawn move. If the last move gives checkmate, checkmate counts.

## Clocks

- Article 6.2.1: In a game with a clock, make your move and then press your clock. This stops your time and starts your opponent's.
- Article 6.2.3: Press the clock with the same hand that made the move.
- Article 6.9: If you run out of time, you lose. It is a draw instead if your opponent could never give checkmate.

## Illegal moves in games with a clock

- Article 7.5.1: If an illegal move is found, the position goes back to how it was before that move. The player must then make a legal move, with the same piece if it has one.
- Article 7.5.3: Pressing the clock without making a move counts as an illegal move.
- Article 7.5.4: Using two hands for one move and then pressing the clock counts as an illegal move.
- Article 7.5.5: For a player's first completed illegal move, the opponent gets two extra minutes. A second one loses the game. It is a draw instead if the opponent could never give checkmate. Fast games can have different rules.
