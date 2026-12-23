# Cờ vua Đông Hồ: a playable 3D chess set (three.js)

A chess game in the style of Đông Hồ woodblock prints. Phe Son (red) plays Phe Chàm (indigo), against
the computer or with two people on one screen. All pieces and textures are built in code, so there are
no model files. The page is in Vietnamese.

It implements the "Chơi cờ Đông Hồ" screen of the "Cờ vua Đông Hồ" design.

## Run it

The page uses ES modules, so open it through a web server rather than as a `file://` path:

```bash
npx http-server -p 8080
```

Then open <http://localhost:8080>. Libraries and fonts are in `vendor/`, so the page works offline.

## Playing

- Click a piece, then a marked square. Drag to turn the board.
- Keyboard: focus the board, move the cursor with the arrow keys, press Enter to select or play, Escape to cancel.
- **Lùi nước** takes back a move (against the computer, back to your own turn).
- Moves are listed with Vietnamese piece letters: V Vua, H Hậu, X Xe, T Tượng, M Mã.

## Files

| File | What it is |
|---|---|
| `index.html` | The page: layout, side panel and its buttons |
| `game.js` | `ChessGame`: scene, camera, input, animation, rules and status text |
| `engine.js` | `findBestMove`: the computer opponent (alpha-beta search, 0.9 s per move) |
| `board.js` | The board |
| `pieces.js` | The six pieces |
| `sculpt.js` | Palettes, brush strokes, print shader, ink outlines and the `Sculptor` the pieces are built with |
| `ban-co.webp` | Still picture shown while the pieces load, or when WebGL is not available |
| `vendor/` | three.js r188 (bundled into one file), chess.js 1.4.0, Lalezar and Be Vietnam Pro, with their licences |

`pieces.js` and `sculpt.js` were converted from the design's minified bundle. Functions have been given
proper names, but many local variables still have short ones.

## Good to know

- `engine.js` uses private chess.js methods for speed. Test it when updating chess.js.
- `ban-co.webp` is a transparent capture of the starting position. Retake it if the pieces or board change.
- `window.game` is available in the console, for example `game.loadFen('8/P6k/8/8/8/8/8/K7 w - - 0 1')`.
