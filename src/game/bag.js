import { PIECE_TYPES } from './tetrominoes.js';

// 7-bag randomizer: each of the 7 pieces appears exactly once per bag,
// so the player never sees a long drought of (or flood of) one piece.
export class Bag {
  constructor() {
    this.queue = [];
  }

  next() {
    if (this.queue.length === 0) this.refill();
    return this.queue.shift();
  }

  refill() {
    const bag = [...PIECE_TYPES];
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    this.queue.push(...bag);
  }
}
