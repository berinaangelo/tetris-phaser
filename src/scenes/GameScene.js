import {
  COLS, ROWS, CELL, FIELD_X, FIELD_Y, FIELD_WIDTH, FIELD_HEIGHT,
  SIDEBAR_X, SIDEBAR_WIDTH, COLORS, SCORE_TABLE, LINES_PER_LEVEL,
  BASE_DROP_MS, MIN_DROP_MS, DROP_MS_PER_LEVEL, PALETTE, PALETTE_CSS, GHOST_ALPHA,
  GAME_OVER_ROW_MS, GAME_OVER_HOLD_MS, FLASH_BLINKS, FLASH_INTERVAL_MS, SPAWN_INPUT_DELAY_MS,
} from '../game/constants.js';
import { SHAPES } from '../game/tetrominoes.js';
import { Bag } from '../game/bag.js';
import { Board } from '../game/board.js';
import { setTouchControlsVisible } from '../ui/touchControls.js';

export class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
  }

  create() {
    this.board = new Board();
    this.bag = new Bag();
    this.score = 0;
    this.level = 1;
    this.linesCleared = 0;
    this.paused = false;
    this.dropCounter = 0;
    this.toppedOut = false;
    this.fillRows = 0;
    this.busy = false;
    this.flashCells = null;
    this.flashOn = true;
    this.inputLockedUntil = 0;

    this.currentType = this.bag.next();
    this.currentRotation = 0;
    this.currentX = 3;
    this.currentY = -1;
    this.nextType = this.bag.next();

    this.boardGraphics = this.add.graphics();
    this.createParticleTexture();
    this.buildSidebar();
    this.buildInput();

    // On-screen D-pad for touch devices (hidden on desktop via CSS media
    // query) — routes taps to the same handlers as keyboard input, so it
    // automatically respects pause/flash/spawn-cooldown state too.
    setTouchControlsVisible(true);
    window.tetrisControls = {
      left: () => this.handleMove(-1, 0),
      right: () => this.handleMove(1, 0),
      down: () => this.handleMove(0, 1),
      rotate: () => this.handleRotate(),
    };
  }

  // A single white square texture, tinted per-piece-color at emit time —
  // reused by every particle burst. Guarded since scene create() re-runs
  // on every restart but textures live on the global texture manager.
  createParticleTexture() {
    if (this.textures.exists('particle')) return;
    const g = this.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0xffffff);
    g.fillRect(0, 0, 8, 8);
    g.generateTexture('particle', 8, 8);
    g.destroy();
  }

  buildSidebar() {
    const labelStyle = { fontFamily: 'monospace', fontSize: '16px', color: PALETTE_CSS.textBright };

    this.add.text(SIDEBAR_X, FIELD_Y, 'next', labelStyle);
    this.nextBoxY = FIELD_Y + 24;
    this.add.rectangle(SIDEBAR_X, this.nextBoxY, SIDEBAR_WIDTH, SIDEBAR_WIDTH, PALETTE.panel)
      .setOrigin(0).setStrokeStyle(1, PALETTE.border);
    this.nextGraphics = this.add.graphics();

    const scoreLabelY = this.nextBoxY + SIDEBAR_WIDTH + 20;
    this.add.text(SIDEBAR_X, scoreLabelY, 'score', labelStyle);
    this.add.rectangle(SIDEBAR_X, scoreLabelY + 24, SIDEBAR_WIDTH, 36, PALETTE.panel)
      .setOrigin(0).setStrokeStyle(1, PALETTE.border);
    this.scoreText = this.add.text(SIDEBAR_X + 8, scoreLabelY + 32, '0', labelStyle);

    const levelLabelY = scoreLabelY + 24 + 36 + 20;
    this.add.text(SIDEBAR_X, levelLabelY, 'level', labelStyle);
    this.add.rectangle(SIDEBAR_X, levelLabelY + 24, SIDEBAR_WIDTH, 36, PALETTE.panel)
      .setOrigin(0).setStrokeStyle(1, PALETTE.border);
    this.levelText = this.add.text(SIDEBAR_X + 8, levelLabelY + 32, '1', labelStyle);

    const buttonY = FIELD_Y + FIELD_HEIGHT - 100;
    this.makeButton(SIDEBAR_X, buttonY, 'PAUSE', () => this.togglePause());
    this.makeButton(SIDEBAR_X, buttonY + 60, 'QUIT', () => this.scene.start('StartScene'));

    this.pausedText = this.add.text(FIELD_X + FIELD_WIDTH / 2, FIELD_Y + FIELD_HEIGHT / 2, 'PAUSED', {
      fontFamily: 'monospace', fontSize: '28px', color: PALETTE_CSS.textBright,
    }).setOrigin(0.5).setVisible(false);

    this.drawNextPreview();
    this.updateSidebarText();
  }

  makeButton(x, y, label, onClick) {
    const rect = this.add.rectangle(x, y, SIDEBAR_WIDTH, 44, PALETTE.panel)
      .setOrigin(0).setStrokeStyle(1, PALETTE.border).setInteractive({ useHandCursor: true });
    this.add.text(x + SIDEBAR_WIDTH / 2, y + 22, label, {
      fontFamily: 'monospace', fontSize: '18px', color: PALETTE_CSS.textBright,
    }).setOrigin(0.5);
    rect.on('pointerdown', onClick);
  }

  buildInput() {
    const kb = this.input.keyboard;
    kb.on('keydown-LEFT', () => this.handleMove(-1, 0));
    kb.on('keydown-A', () => this.handleMove(-1, 0));
    kb.on('keydown-RIGHT', () => this.handleMove(1, 0));
    kb.on('keydown-D', () => this.handleMove(1, 0));
    kb.on('keydown-DOWN', () => this.handleMove(0, 1));
    kb.on('keydown-S', () => this.handleMove(0, 1));
    kb.on('keydown-UP', () => this.handleRotate());
    kb.on('keydown-W', () => this.handleRotate());
  }

  // True while manual input should be ignored: paused, mid game-over fill,
  // mid flash, or still within the brief post-spawn grace period (so a key
  // held/repeating from dropping the last piece doesn't yank the next one).
  get inputBlocked() {
    return this.paused || this.toppedOut || this.busy || this.time.now < this.inputLockedUntil;
  }

  handleMove(dx, dy) {
    if (this.inputBlocked) return;
    const moved = this.tryMove(dx, dy);
    if (!moved && dy === 1) this.lockPiece();
  }

  handleRotate() {
    if (this.inputBlocked) return;
    this.tryRotate();
  }

  togglePause() {
    this.paused = !this.paused;
    this.pausedText.setVisible(this.paused);
  }

  getCells(type = this.currentType, rotation = this.currentRotation) {
    return SHAPES[type][rotation];
  }

  tryMove(dx, dy) {
    const cells = this.getCells();
    if (this.board.isValidPosition(cells, this.currentX + dx, this.currentY + dy)) {
      this.currentX += dx;
      this.currentY += dy;
      return true;
    }
    return false;
  }

  // Rotate with a small 3-way kick (no shift, shift left, shift right) so
  // rotation near walls/stacks doesn't just fail outright.
  tryRotate() {
    const nextRotation = (this.currentRotation + 1) % 4;
    const cells = this.getCells(this.currentType, nextRotation);
    for (const kick of [0, -1, 1]) {
      if (this.board.isValidPosition(cells, this.currentX + kick, this.currentY)) {
        this.currentRotation = nextRotation;
        this.currentX += kick;
        return true;
      }
    }
    return false;
  }

  lockPiece() {
    const cells = this.getCells();
    this.board.merge(cells, this.currentX, this.currentY, this.currentType);
    const fullRows = this.board.getFullRows();

    if (fullRows.length === 0) {
      this.spawnNext();
      return;
    }

    if (fullRows.length === 4) {
      // Tetris: flash the four full rows before they actually clear.
      this.busy = true;
      const targets = [];
      fullRows.forEach(({ y }) => {
        for (let x = 0; x < COLS; x++) targets.push([x, y]);
      });
      this.runFlash(targets, () => {
        this.busy = false;
        this.finishLineClear(fullRows);
      });
      return;
    }

    this.finishLineClear(fullRows);
  }

  finishLineClear(fullRows) {
    const clearedRows = this.board.clearRows(fullRows.map((row) => row.y));
    this.applyScore(clearedRows.length);
    this.spawnLineClearParticles(clearedRows);
    this.spawnNext();
  }

  // Blinks the given board cells a few times, alternating a bright flash
  // color with the empty background, then restores normal rendering. Used
  // for both the Tetris clear and the level-up celebration — board cells
  // only, never the sidebar/UI.
  runFlash(positions, onComplete) {
    this.flashCells = new Set(positions.map(([x, y]) => `${x},${y}`));
    this.flashOn = true;
    let blinkCount = 0;

    this.time.addEvent({
      delay: FLASH_INTERVAL_MS,
      repeat: FLASH_BLINKS - 1,
      callback: () => {
        this.flashOn = !this.flashOn;
        this.drawBoard();
        blinkCount++;
        if (blinkCount === FLASH_BLINKS) {
          this.flashCells = null;
          if (onComplete) onComplete();
        }
      },
    });
  }

  flashLevelUp() {
    const targets = [];
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (this.board.grid[y][x]) targets.push([x, y]);
      }
    }
    if (targets.length > 0) this.runFlash(targets);
  }

  // One particle burst per cleared block, grouped by color so each color
  // only needs a single emitter (reused across positions via .explode).
  spawnLineClearParticles(clearedRows) {
    const emittersByColor = new Map();

    clearedRows.forEach(({ y, cells }) => {
      cells.forEach((type, x) => {
        if (!type) return;
        const color = COLORS[type];
        let emitter = emittersByColor.get(color);
        if (!emitter) {
          emitter = this.add.particles(0, 0, 'particle', {
            speed: { min: 60, max: 180 },
            angle: { min: 0, max: 360 },
            scale: { start: 1, end: 0 },
            alpha: { start: 1, end: 0 },
            gravityY: 300,
            lifespan: 450,
            tint: color,
            emitting: false,
          });
          emittersByColor.set(color, emitter);
        }
        const cx = FIELD_X + x * CELL + CELL / 2;
        const cy = FIELD_Y + y * CELL + CELL / 2;
        emitter.explode(6, cx, cy);
      });
    });

    this.time.delayedCall(500, () => {
      emittersByColor.forEach((emitter) => emitter.destroy());
    });
  }

  applyScore(cleared) {
    this.score += SCORE_TABLE[cleared] * this.level;
    this.linesCleared += cleared;
    const priorLevel = this.level;
    this.level = Math.floor(this.linesCleared / LINES_PER_LEVEL) + 1;
    this.updateSidebarText();
    if (this.level > priorLevel) this.flashLevelUp();
  }

  spawnNext() {
    this.currentType = this.nextType;
    this.currentRotation = 0;
    this.currentX = 3;
    this.currentY = -1;
    this.nextType = this.bag.next();
    this.drawNextPreview();
    this.inputLockedUntil = this.time.now + SPAWN_INPUT_DELAY_MS;

    if (!this.board.isValidPosition(this.getCells(), this.currentX, this.currentY)) {
      this.startGameOverTransition();
    }
  }

  // Classic NES-style top-out: the field fills solid from the bottom row
  // upward, one row per tick, then holds briefly before Game Over shows.
  startGameOverTransition() {
    this.toppedOut = true;
    this.fillRows = 0;

    this.time.addEvent({
      delay: GAME_OVER_ROW_MS,
      repeat: ROWS - 1,
      callback: () => {
        this.fillRows++;
        this.drawBoard();
        if (this.fillRows === ROWS) {
          this.time.delayedCall(GAME_OVER_HOLD_MS, () => {
            this.scene.start('GameOverScene', { score: this.score });
          });
        }
      },
    });
  }

  updateSidebarText() {
    this.scoreText.setText(String(this.score));
    this.levelText.setText(String(this.level));
  }

  drawNextPreview() {
    this.nextGraphics.clear();
    const cells = SHAPES[this.nextType][0];
    const previewCell = 20;
    const offsetX = SIDEBAR_X + (SIDEBAR_WIDTH - 4 * previewCell) / 2;
    const offsetY = this.nextBoxY + (SIDEBAR_WIDTH - 4 * previewCell) / 2;
    this.nextGraphics.fillStyle(COLORS[this.nextType]);
    cells.forEach(([x, y]) => {
      this.nextGraphics.fillRect(
        offsetX + x * previewCell,
        offsetY + y * previewCell,
        previewCell - 2,
        previewCell - 2,
      );
    });
  }

  get dropInterval() {
    return Math.max(MIN_DROP_MS, BASE_DROP_MS - (this.level - 1) * DROP_MS_PER_LEVEL);
  }

  update(time, delta) {
    if (this.toppedOut) return; // the game-over fill timer drives its own redraws

    if (this.paused || this.busy) {
      this.drawBoard();
      return;
    }

    this.dropCounter += delta;
    if (this.dropCounter > this.dropInterval) {
      this.dropCounter = 0;
      if (!this.tryMove(0, 1)) this.lockPiece();
    }

    this.drawBoard();
  }

  // How far the current piece would fall if dropped straight down from here —
  // used to draw the translucent landing-guide piece.
  getGhostY() {
    let ghostY = this.currentY;
    while (this.board.isValidPosition(this.getCells(), this.currentX, ghostY + 1)) {
      ghostY++;
    }
    return ghostY;
  }

  drawBoard() {
    const g = this.boardGraphics;
    g.clear();

    g.lineStyle(1, PALETTE.border);
    g.strokeRect(FIELD_X, FIELD_Y, FIELD_WIDTH, FIELD_HEIGHT);

    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (this.flashCells && this.flashCells.has(`${x},${y}`)) {
          if (this.flashOn) this.drawCell(x, y, PALETTE.textBright);
          continue;
        }
        const cell = this.board.grid[y][x];
        if (cell) this.drawCell(x, y, COLORS[cell]);
      }
    }

    if (this.toppedOut) {
      for (let i = 0; i < this.fillRows; i++) {
        const y = ROWS - 1 - i;
        for (let x = 0; x < COLS; x++) this.drawCell(x, y, PALETTE.textBright);
      }
      return;
    }

    if (this.busy) return; // mid-flash: no active piece to draw yet

    const cells = this.getCells();
    const ghostY = this.getGhostY();
    cells.forEach(([x, y]) => {
      const gy = ghostY + y;
      if (gy >= 0) this.drawCell(this.currentX + x, gy, COLORS[this.currentType], GHOST_ALPHA);
    });

    cells.forEach(([x, y]) => {
      const gy = this.currentY + y;
      if (gy >= 0) this.drawCell(this.currentX + x, gy, COLORS[this.currentType]);
    });
  }

  drawCell(x, y, color, alpha = 1) {
    this.boardGraphics.fillStyle(color, alpha);
    this.boardGraphics.fillRect(FIELD_X + x * CELL + 1, FIELD_Y + y * CELL + 1, CELL - 2, CELL - 2);
  }
}
