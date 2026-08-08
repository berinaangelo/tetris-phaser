import { COLS, ROWS } from './constants.js';

// Grid model: a ROWS x COLS array where each cell is either null (empty)
// or a piece-type letter (used to look up its color when drawing).
export class Board {
  constructor() {
    this.grid = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  }

  isValidPosition(cells, offsetX, offsetY) {
    return cells.every(([x, y]) => {
      const gx = x + offsetX;
      const gy = y + offsetY;
      if (gx < 0 || gx >= COLS || gy >= ROWS) return false;
      if (gy < 0) return true; // still above the visible field while spawning
      return this.grid[gy][gx] === null;
    });
  }

  merge(cells, offsetX, offsetY, type) {
    cells.forEach(([x, y]) => {
      const gx = x + offsetX;
      const gy = y + offsetY;
      if (gy >= 0) this.grid[gy][gx] = type;
    });
  }

  // Rows that are currently full, without removing them — lets the caller
  // (e.g. to flash a Tetris) show something before the rows actually go.
  getFullRows() {
    const fullRows = [];
    for (let y = 0; y < ROWS; y++) {
      if (this.grid[y].every((cell) => cell !== null)) {
        fullRows.push({ y, cells: [...this.grid[y]] });
      }
    }
    return fullRows;
  }

  // Removes the given rows and drops everything above each one down by one.
  // Processing top-to-bottom keeps every other target row's index stable:
  // splice+unshift only shifts rows *above* the removed one, never below.
  // Returns the removed rows (y + cell contents) for scoring/particles.
  clearRows(rowYs) {
    const sorted = [...rowYs].sort((a, b) => a - b);
    return sorted.map((y) => {
      const cells = [...this.grid[y]];
      this.grid.splice(y, 1);
      this.grid.unshift(Array(COLS).fill(null));
      return { y, cells };
    });
  }
}
