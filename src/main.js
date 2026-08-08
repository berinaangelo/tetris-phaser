import { StartScene } from './scenes/StartScene.js';
import { GameScene } from './scenes/GameScene.js';
import { GameOverScene } from './scenes/GameOverScene.js';
import { CANVAS_WIDTH, CANVAS_HEIGHT, PALETTE_CSS } from './game/constants.js';
import { setupTouchControls } from './ui/touchControls.js';

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game-container',
  width: CANVAS_WIDTH,
  height: CANVAS_HEIGHT,
  backgroundColor: PALETTE_CSS.bg,
  scene: [StartScene, GameScene, GameOverScene],
});

setupTouchControls();
