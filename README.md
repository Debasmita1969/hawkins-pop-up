# Hawkins pop-up

A hand-drawn pop-up book that opens in the browser. Five rooms fold out one at a time, drawn in pen and watercolour, and the lights on the alphabet wall spell out messages.

Unofficial fan art of _Stranger Things_, made for fun. Not affiliated with or endorsed by Netflix.

## Open it

- **Online:** [debasmita1969.github.io/hawkins-pop-up](https://debasmita1969.github.io/hawkins-pop-up/)
- **No setup:** download `hawkins-pop-up.html` and open it in a browser. It needs an internet connection for three.js, rough.js and the Caveat font.
- **From the source:** serve this folder, for example with `python3 -m http.server 5173`, and open http://localhost:5173.

Tap the cover to open the book. Drag, or use the ← → arrows on screen or on the keyboard, to turn the pages. Esc closes it.

## How it's made

- `src/fold.js`: the paper engineering. Only the room in view stands open, at a right angle; the rest stay shut in the stack.
- `src/sketch.js`: a small hand-drawn renderer. Pen lines are shaped by rough.js; colour goes on as flat washes.
- `src/main.js`: the three.js scene, the paper and watercolour shader, the pop-up pieces and the controls.
- `src/iso.js`: draws solid-looking furniture on flat cards, in the camera's own projection.
- `src/rooms/`: one file per room.
- `build.mjs`: folds everything into `hawkins-pop-up.html`. Run `node build.mjs` after changing anything.

## Credits

Inspired by [unfold](https://github.com/Dksie09/unfold) by Dakshi Goel. The fold geometry in `src/fold.js` is adapted from unfold's, under its MIT licence, which is copied at the top of that file. The pen-and-wash look takes its cue from [claude-drawing-skill](https://github.com/cloveric/claude-drawing-skill) by cloveric. Built with [three.js](https://threejs.org) and [rough.js](https://roughjs.com). Handwriting in [Caveat](https://fonts.google.com/specimen/Caveat).
