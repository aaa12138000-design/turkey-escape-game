// Keyboard, mouse and touch input for Gobble Run. The game polls
// `pressed` once per frame (edge-triggered) and `held` for continuous
// keys, so a key held down never fires twice and a tap is one action.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.held = new Set();
    this.pressed = new Set();
    this.clicked = false;
    this.onFirstGesture = null;
    this._gestured = false;

    window.addEventListener('keydown', (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      if (!e.repeat) this.pressed.add(e.code);
      this.held.add(e.code);
      this._gesture();
    });
    window.addEventListener('keyup', (e) => this.held.delete(e.code));
    window.addEventListener('blur', () => this.held.clear());

    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.clicked = true;
      this._gesture();
    });
    // A tap anywhere is a jump while running; the game decides what a
    // click means on the title and end screens.
    canvas.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  }

  _gesture() {
    if (!this._gestured) {
      this._gestured = true;
      if (typeof this.onFirstGesture === 'function') this.onFirstGesture();
    }
  }

  // Call at the end of each frame: edge-triggered state is consumed.
  endFrame() {
    this.pressed.clear();
    this.clicked = false;
  }

  jumpPressed() {
    return this.pressed.has('Space') || this.pressed.has('ArrowUp') || this.pressed.has('KeyW');
  }

  divePressed() {
    return this.pressed.has('ArrowDown') || this.pressed.has('KeyS');
  }

  slowHeld() {
    return this.held.has('ArrowLeft') || this.held.has('KeyA');
  }

  fastHeld() {
    return this.held.has('ArrowRight') || this.held.has('KeyD');
  }

  startPressed() {
    return (
      this.pressed.has('Space') ||
      this.pressed.has('Enter') ||
      this.pressed.has('ArrowUp') ||
      this.pressed.has('KeyW') ||
      this.clicked
    );
  }

  restartPressed() {
    return this.pressed.has('KeyR') || this.pressed.has('Space') || this.pressed.has('Enter') || this.clicked;
  }

  pausePressed() {
    return this.pressed.has('KeyP') || this.pressed.has('Escape');
  }

  mutePressed() {
    return this.pressed.has('KeyM');
  }
}
