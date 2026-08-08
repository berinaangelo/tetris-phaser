import { CANVAS_WIDTH, CANVAS_HEIGHT, PALETTE_CSS } from '../game/constants.js';
import { setTouchControlsVisible } from '../ui/touchControls.js';

export class StartScene extends Phaser.Scene {
  constructor() {
    super('StartScene');
  }

  create() {
    setTouchControlsVisible(false);
    window.tetrisControls = null;

    const cx = CANVAS_WIDTH / 2;
    const cy = CANVAS_HEIGHT / 2;

    this.add.text(cx, cy - 80, 'TETRIS', {
      fontFamily: 'monospace',
      fontSize: '48px',
      color: PALETTE_CSS.textBright,
    }).setOrigin(0.5);

    this.add.text(cx, cy, 'Arrows or WASD to move / rotate', {
      fontFamily: 'monospace',
      fontSize: '16px',
      color: PALETTE_CSS.textDim,
    }).setOrigin(0.5);

    this.add.text(cx, cy + 60, 'Press any key or click to start', {
      fontFamily: 'monospace',
      fontSize: '16px',
      color: PALETTE_CSS.textBright,
    }).setOrigin(0.5);

    this.input.keyboard.once('keydown', () => this.scene.start('GameScene'));
    this.input.once('pointerdown', () => this.scene.start('GameScene'));
  }
}
