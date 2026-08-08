import { CANVAS_WIDTH, CANVAS_HEIGHT, PALETTE_CSS } from '../game/constants.js';
import { setTouchControlsVisible } from '../ui/touchControls.js';

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super('GameOverScene');
  }

  init(data) {
    this.finalScore = data?.score ?? 0;
  }

  create() {
    setTouchControlsVisible(false);
    window.tetrisControls = null;

    const cx = CANVAS_WIDTH / 2;
    const cy = CANVAS_HEIGHT / 2;

    this.add.text(cx, cy - 60, 'GAME OVER', {
      fontFamily: 'monospace',
      fontSize: '40px',
      color: PALETTE_CSS.danger,
    }).setOrigin(0.5);

    this.add.text(cx, cy, `Score: ${this.finalScore}`, {
      fontFamily: 'monospace',
      fontSize: '24px',
      color: PALETTE_CSS.textBright,
    }).setOrigin(0.5);

    this.add.text(cx, cy + 50, 'Click to play again', {
      fontFamily: 'monospace',
      fontSize: '16px',
      color: PALETTE_CSS.textDim,
    }).setOrigin(0.5);

    // Click only (not any key) — avoids an instantly-repeating key that was
    // held down at the moment of topping out from restarting the game
    // before the player even sees this screen.
    this.input.once('pointerdown', () => this.scene.start('StartScene'));
  }
}
