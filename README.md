# Tetris (Phaser, CDN, no build step)

Plain HTML + ES modules. Phaser itself loads from a CDN `<script>` tag in
`index.html`; everything else is our own code under `src/`, using native
`import`/`export` — no `node_modules`, no bundler.

## Run it

Browsers block ES module `import` on `file://` pages, so serve the folder
over local HTTP instead of double-clicking `index.html`:

```
python3 -m http.server 8000
```

then open http://localhost:8000

## Structure

```
index.html              loads Phaser (CDN) + src/main.js
src/main.js              Phaser game config, registers the 3 scenes
src/scenes/
  StartScene.js          title + "press any key to start"
  GameScene.js            the game (grid, piece, sidebar, input, scoring)
  GameOverScene.js         final score + "press any key to restart"
src/game/
  constants.js            grid size, layout, colors, scoring/level tuning
  tetrominoes.js           the 7 piece shapes and their rotations
  bag.js                   7-bag piece randomizer
  board.js                 grid model: collision, merge, line clear
```

## Controls

Arrow keys or WASD — left/right move, down soft-drops, up rotates.
