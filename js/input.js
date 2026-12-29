(function (global) {
  'use strict';

  const WindRacer = (global.WindRacer = global.WindRacer || {});

  /**
   * Continuous keyboard input manager supporting WASD and Arrow keys
   * with safe clearing on blur, visibility change, pause, and reset.
   */
  class InputController {
    constructor() {
      this.keys = {
        up: false,
        down: false,
        left: false,
        right: false
      };
      this._onKeyDown = this._onKeyDown.bind(this);
      this._onKeyUp = this._onKeyUp.bind(this);
      this._onBlur = this.clear.bind(this);
      this._enabled = false;
      this._bound = false;
    }

    attach() {
      if (this._bound) return;
      this._bound = true;
      window.addEventListener('keydown', this._onKeyDown);
      window.addEventListener('keyup', this._onKeyUp);
      window.addEventListener('blur', this._onBlur);
    }

    setEnabled(enabled) {
      this._enabled = Boolean(enabled);
      if (!this._enabled) {
        this.clear();
      }
    }

    clear() {
      this.keys.up = false;
      this.keys.down = false;
      this.keys.left = false;
      this.keys.right = false;
    }

    getState() {
      return {
        throttle: this.keys.up ? 1 : 0,
        brake: this.keys.down ? 1 : 0,
        steer: (this.keys.right ? 1 : 0) - (this.keys.left ? 1 : 0)
      };
    }

    _mapAction(event) {
      const key = (event.key || '').toLowerCase();
      if (key === 'w' || key === 'arrowup') return 'up';
      if (key === 's' || key === 'arrowdown') return 'down';
      if (key === 'a' || key === 'arrowleft') return 'left';
      if (key === 'd' || key === 'arrowright') return 'right';
      return null;
    }

    _isTypingTarget(event) {
      const tag = event.target && event.target.tagName ? event.target.tagName.toLowerCase() : '';
      return tag === 'input' || tag === 'textarea' || tag === 'select';
    }

    _onKeyDown(event) {
      if (!this._enabled || this._isTypingTarget(event)) return;
      const action = this._mapAction(event);
      if (!action) return;
      if (event.preventDefault) event.preventDefault();
      this.keys[action] = true;
    }

    _onKeyUp(event) {
      const action = this._mapAction(event);
      if (!action) return;
      this.keys[action] = false;
    }
  }

  WindRacer.InputController = InputController;
})(window);
