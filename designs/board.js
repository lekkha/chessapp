// Draws a board from structured data (B1, B2). Usage:
// <figure class="board" data-fen="..." data-arrows="e1g1 h1f1" data-rings="g1 f1"
//         data-mate="g8" data-description="..."><figcaption>...</figcaption></figure>
// Optional: data-attack="f8f1" and data-illegal="e1g1" for an example that is not allowed.
// Pieces are original vectors in a 100 x 100 square.
(() => {
  const NIGHT = "#211533", LILAC = "#dbc3ff", VIOLET = "#5928ce", ROSE = "#ad2850";
  const LIGHT = "#f3edfc", DARK = "#b9a2e0";

  const PIECES = {
    p: {
      shape: '<path d="M38 48h24v6h-5c1 12 5 17 11 22v8H32v-8c6-5 10-10 11-22h-5z"/><circle cx="50" cy="35" r="13"/>',
      detail: "M36 76h28",
    },
    r: {
      shape: '<path d="M30 22h9v7h7v-7h8v7h7v-7h9v19l-8 6c0 11 2 20 6 27h4v10H28V74h4c4-7 6-16 6-27l-8-6z"/>',
      detail: "M39 47h22M34 74h32",
    },
    k: {
      shape: '<path d="M50 9v16M43 16h14" stroke-width="6"/><path d="M50 26c8 0 10 6 8 11 6-5 18-3 16 8-1 7-6 12-9 17l4 12h3v10H28V74h3l4-12c-3-5-8-10-9-17-2-11 10-13 16-8-2-5 0-11 8-11z"/>',
      detail: "M37 62h26M33 74h34",
    },
    q: {
      shape: '<path d="M26 34l11 14 13-24 13 24 11-14-6 28 4 12h3v10H25V74h3l4-12z"/><circle cx="26" cy="31" r="5"/><circle cx="50" cy="20" r="5"/><circle cx="74" cy="31" r="5"/>',
      detail: "M35 62h30M31 74h38",
    },
    b: {
      shape: '<path d="M50 23c9 7 15 14 15 23 0 7-4 12-9 14 1 6 4 10 8 14h6v10H30V74h6c4-4 7-8 8-14-5-2-9-7-9-14 0-9 6-16 15-23z"/><circle cx="50" cy="18" r="5"/>',
      detail: "M50 35v13M44 41h12M45 60h10M36 74h28",
    },
    n: {
      shape: '<path d="M34 74c0-14 14-20 16-32-5 5-10 8-16 9l-6 5c-4 1-8-3-8-7 5-10 9-16 14-22l1-11 9 6c18-1 32 12 32 32 0 8-1 14-2 20h2v10H28V74z"/>',
      detail: "M40 34h.1M36 74h34",
    },
  };

  const centre = (square) => [
    "abcdefgh".indexOf(square[0]) * 100 + 50,
    (8 - Number(square[1])) * 100 + 50,
  ];

  function piecesFromFen(fen) {
    const found = [];
    fen.split(" ")[0].split("/").forEach((row, y) => {
      let x = 0;
      for (const char of row) {
        if (/\d/.test(char)) x += Number(char);
        else found.push({ char, x: x++, y });
      }
      if (x !== 8) throw new Error(`Invalid board row: ${row}`);
    });
    return found;
  }

  function drawPiece({ char, x, y }) {
    const piece = PIECES[char.toLowerCase()];
    if (!piece) throw new Error(`No drawing for piece: ${char}`);
    const isWhite = char === char.toUpperCase();
    return `<g transform="translate(${x * 100} ${y * 100})" fill="${isWhite ? "#fff" : NIGHT}" stroke="${NIGHT}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">${piece.shape}<path d="${piece.detail}" fill="none" stroke="${isWhite ? NIGHT : LILAC}" stroke-width="3"/></g>`;
  }

  const badge = (x, y, text, fill) =>
    `<circle cx="${x}" cy="${y}" r="21" fill="${fill}" stroke="#fff" stroke-width="4"/><text x="${x}" y="${y + 9}" fill="#fff" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-weight="600" font-size="26">${text}</text>`;

  function drawArrow(move, { colour, shift = 0, endShift = 0, number, dashed }) {
    const [x1, y1] = centre(move.slice(0, 2));
    const [x2, y2] = centre(move.slice(2, 4));
    const length = Math.hypot(x2 - x1, y2 - y1);
    const [ux, uy] = [(x2 - x1) / length, (y2 - y1) / length];
    const at = (distance, side = 0) => [x1 + ux * distance - uy * side, y1 + uy * distance + ux * side];
    const tip = length + endShift;
    const start = at(48, shift), neck = at(tip - 34, shift), point = at(tip, shift);
    const left = at(tip - 38, shift - 23), right = at(tip - 38, shift + 23);
    const line = `x1="${start[0]}" y1="${start[1]}" x2="${neck[0]}" y2="${neck[1]}"`;
    const head = `points="${point} ${left} ${right}"`;
    return (
      `<line ${line} stroke="#fff" stroke-width="21"/><polygon ${head} fill="#fff" stroke="#fff" stroke-width="10" stroke-linejoin="round"/>` +
      `<line ${line} stroke="${colour}" stroke-width="12"${dashed ? ' stroke-dasharray="24 14"' : ""}/><polygon ${head} fill="${colour}"/>` +
      (number ? badge(start[0], start[1], number, colour) : "")
    );
  }

  const ring = (square, colour, fill) => {
    const [x, y] = centre(square);
    return `<rect x="${x - 45}" y="${y - 45}" width="90" height="90" rx="10" fill="${fill}" stroke="${colour}" stroke-width="6"/>`;
  };

  function render(figure) {
    const { fen, arrows = "", rings = "", mate, attack, illegal, description } = figure.dataset;
    let under = "", over = "";
    for (let i = 0; i < 64; i++) {
      const x = i % 8, y = Math.floor(i / 8);
      under += `<rect x="${x * 100}" y="${y * 100}" width="100" height="100" fill="${(x + y) % 2 ? DARK : LIGHT}"/>`;
    }
    rings.split(" ").filter(Boolean).forEach((square) => (under += ring(square, VIOLET, LILAC)));
    if (mate) {
      under += ring(mate, NIGHT, "none");
      const [x, y] = centre(mate);
      over += badge(x + 45, y - 22, "#", NIGHT);
    }
    const moves = arrows.split(" ").filter(Boolean);
    moves.forEach((move, i) => {
      over += drawArrow(move, {
        colour: i ? NIGHT : VIOLET,
        shift: moves.length > 1 ? -22 : 0, // each keeps to its own side, so opposite arrows never overlap
        endShift: moves.length > 1 ? 22 : 0,
        number: moves.length > 1 ? i + 1 : null,
      });
    });
    if (attack) {
      under += ring(attack.slice(2, 4), NIGHT, "none");
      over += drawArrow(attack, { colour: NIGHT, endShift: -28, dashed: true });
    }
    if (illegal) {
      over += drawArrow(illegal, { colour: ROSE, shift: 20, endShift: -32 });
      const [x, y] = centre(illegal.slice(2, 4));
      over += `<circle cx="${x + 6}" cy="${y + 20}" r="25" fill="${ROSE}" stroke="#fff" stroke-width="4"/><path d="M${x - 4} ${y + 10}l20 20m0-20l-20 20" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`;
    }
    const svg = `<svg viewBox="0 0 800 800" role="img" aria-label="${description}">${under}${piecesFromFen(fen).map(drawPiece).join("")}${over}</svg>`;
    const labels = (list) => [...list].map((label) => `<span>${label}</span>`).join("");
    figure.insertAdjacentHTML(
      "afterbegin",
      `<div class="ranks" aria-hidden="true">${labels("87654321")}</div>${svg}<div class="files" aria-hidden="true">${labels("abcdefgh")}</div>`
    );
  }

  document.querySelectorAll(".board").forEach((figure) => {
    try {
      render(figure);
    } catch (error) {
      console.error(error);
      figure.remove(); // B3: invalid data leaves the text answer without a board
    }
  });
})();
