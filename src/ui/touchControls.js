// Bridges the on-screen D-pad (index.html, hidden on non-touch devices via
// a media query) to whichever scene is currently listening. GameScene sets
// window.tetrisControls when it's active; Start/GameOver clear it — so a
// stray tap outside actual gameplay is just a no-op.
const ACTIONS = ['left', 'right', 'down', 'rotate'];

export function setupTouchControls() {
  const container = document.getElementById('touch-controls');
  if (!container) return;

  ACTIONS.forEach((action) => {
    const button = container.querySelector(`[data-action="${action}"]`);
    if (button) {
      button.addEventListener('click', () => window.tetrisControls?.[action]?.());
    }
  });
}

export function setTouchControlsVisible(visible) {
  const container = document.getElementById('touch-controls');
  if (container) container.style.display = visible ? 'flex' : 'none';
}
