const SHAKE_THRESHOLD = 15; // acceleration magnitude to count as a shake
const SHAKE_COOLDOWN = 100; // ms between shake events

export class ShakeDetector {
  constructor(onShake) {
    this.onShake = onShake;
    this.lastShakeTime = 0;
    this.supported = false;
    this.enabled = false;
    this._handler = this._onMotion.bind(this);

    this.init();
  }

  async init() {
    // Check if DeviceMotionEvent is available
    if (typeof DeviceMotionEvent === 'undefined') {
      return;
    }

    // iOS 13+ requires permission
    if (typeof DeviceMotionEvent.requestPermission === 'function') {
      try {
        const permission = await DeviceMotionEvent.requestPermission();
        if (permission === 'granted') {
          this.supported = true;
          this.start();
        }
      } catch {
        // Permission denied or unavailable
      }
    } else {
      // Android / older iOS — just works
      this.supported = true;
      this.start();
    }
  }

  async requestPermission() {
    if (typeof DeviceMotionEvent.requestPermission === 'function') {
      try {
        const permission = await DeviceMotionEvent.requestPermission();
        if (permission === 'granted') {
          this.supported = true;
          this.start();
          return true;
        }
      } catch {
        return false;
      }
    }
    return this.supported;
  }

  start() {
    if (!this.supported || this.enabled) return;
    window.addEventListener('devicemotion', this._handler);
    this.enabled = true;
  }

  stop() {
    window.removeEventListener('devicemotion', this._handler);
    this.enabled = false;
  }

  _onMotion(event) {
    const acc = event.accelerationIncludingGravity;
    if (!acc) return;

    const magnitude = Math.sqrt(acc.x ** 2 + acc.y ** 2 + acc.z ** 2);
    const now = performance.now();

    // Subtract gravity (~9.8) and check against threshold
    if (magnitude > SHAKE_THRESHOLD && now - this.lastShakeTime > SHAKE_COOLDOWN) {
      this.lastShakeTime = now;
      this.onShake();
    }
  }

  destroy() {
    this.stop();
  }
}
