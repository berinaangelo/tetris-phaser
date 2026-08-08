// Playfield grid
export const COLS = 10;
export const ROWS = 20;
export const CELL = 24;

// Layout (matches the wireframe: field on the left, sidebar on the right)
export const FIELD_X = 40;
export const FIELD_Y = 40;
export const FIELD_WIDTH = COLS * CELL;
export const FIELD_HEIGHT = ROWS * CELL;

export const SIDEBAR_X = FIELD_X + FIELD_WIDTH + 40;
export const SIDEBAR_WIDTH = 160;

export const CANVAS_WIDTH = SIDEBAR_X + SIDEBAR_WIDTH + 40;
export const CANVAS_HEIGHT = FIELD_Y + FIELD_HEIGHT + 40;

// Piece colors — Solarized accent colors, kept close to each piece's
// traditional color (I=cyan, O=yellow, S=green, Z=red, J=blue, L=orange)
// so the shapes stay easy to tell apart at a glance.
export const COLORS = {
  I: 0x2aa198, // cyan
  O: 0xb58900, // yellow
  T: 0x6c71c4, // violet
  S: 0x859900, // green
  Z: 0xdc322f, // red
  J: 0x268bd2, // blue
  L: 0xcb4b16, // orange
};

// Ghost (landing-guide) piece opacity.
export const GHOST_ALPHA = 0.25;

// Solarized Dark palette (https://ethanschoonover.com/solarized/)
// Numeric (0x...) for Phaser Graphics/GameObjects, CSS (#...) for text styles.
export const PALETTE = {
  bg: 0x002b36, // base03 - page/canvas background
  panel: 0x073642, // base02 - box fills
  border: 0x586e75, // base01 - box/field borders
  textDim: 0x93a1a1, // base1 - secondary text
  textBright: 0xeee8d5, // base2 - headings / primary text
  danger: 0xdc322f, // red - game over
};
export const PALETTE_CSS = {
  bg: '#002b36',
  textDim: '#93a1a1',
  textBright: '#eee8d5',
  danger: '#dc322f',
};

// Scoring / leveling
export const SCORE_TABLE = { 1: 100, 2: 300, 3: 500, 4: 800 };
export const LINES_PER_LEVEL = 10;
export const BASE_DROP_MS = 800;
export const MIN_DROP_MS = 100;
export const DROP_MS_PER_LEVEL = 150;

// Game-over "board fill" transition (classic NES Tetris style): the field
// fills solid from the bottom row upward, one row at a time, then holds
// briefly before the Game Over screen appears.
export const GAME_OVER_ROW_MS = 30;
export const GAME_OVER_HOLD_MS = 400;

// Block-flash effect, reused for both a Tetris (4-line) clear and a level
// up. Only ever tints board cells — never the sidebar/UI.
export const FLASH_BLINKS = 6;
export const FLASH_INTERVAL_MS = 50;

// Brief input lockout after a new piece spawns, so a key still held (or
// repeating) from dropping the last piece doesn't immediately yank the
// next one too.
export const SPAWN_INPUT_DELAY_MS = 150;
