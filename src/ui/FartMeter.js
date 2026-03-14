// Thin fart meter strip that sits directly below the health bar

const BAR_HEIGHT = 6;
const BORDER = 1;

export class FartMeter {
  constructor(scene, x, y, barWidth, isFlipped = false) {
    this.scene = scene;
    this.isFlipped = isFlipped;
    this.barWidth = barWidth;

    // Background
    this.bgBar = scene.add.rectangle(x, y, barWidth + BORDER * 2, BAR_HEIGHT + BORDER * 2, 0x000000);
    this.bgBar.setOrigin(isFlipped ? 1 : 0, 0);
    this.bgBar.setDepth(10);

    // Empty underlay
    this.emptyBar = scene.add.rectangle(
      x + (isFlipped ? -BORDER : BORDER),
      y + BORDER,
      barWidth,
      BAR_HEIGHT,
      0x2d2d2d
    );
    this.emptyBar.setOrigin(isFlipped ? 1 : 0, 0);
    this.emptyBar.setDepth(11);

    // Fill bar
    this.fillBar = scene.add.rectangle(
      x + (isFlipped ? -BORDER : BORDER),
      y + BORDER,
      barWidth,
      BAR_HEIGHT,
      0x27ae60
    );
    this.fillBar.setOrigin(isFlipped ? 1 : 0, 0);
    this.fillBar.setDepth(12);
    this.fillBar.setScale(0, 1);

    // "READY!" text centered on bar
    this.readyText = scene.add.text(
      x + (isFlipped ? -(barWidth / 2) : barWidth / 2),
      y + BORDER + BAR_HEIGHT / 2,
      'FART READY!',
      {
        fontSize: '7px',
        fontFamily: 'monospace',
        color: '#ffffff',
        fontStyle: 'bold',
      }
    );
    this.readyText.setOrigin(0.5, 0.5);
    this.readyText.setDepth(13);
    this.readyText.setVisible(false);

    this._flashTween = null;
    this._wasReady = false;
  }

  update(current, max) {
    const ratio = Math.min(1, Math.max(0, current / max));
    this.fillBar.setScale(ratio, 1);

    if (ratio >= 1) {
      this.fillBar.setFillStyle(0x8BC34A);
      this.readyText.setVisible(true);
      if (!this._wasReady) {
        this._wasReady = true;
        this._flashTween = this.scene.tweens.add({
          targets: [this.fillBar, this.readyText],
          alpha: 0.5,
          duration: 200,
          yoyo: true,
          repeat: -1,
        });
        this.scene.cameras.main.flash(100, 139, 195, 74, true);
      }
    } else {
      this.readyText.setVisible(false);
      if (this._wasReady) {
        this._wasReady = false;
        if (this._flashTween) {
          this._flashTween.stop();
          this._flashTween = null;
        }
        this.fillBar.setAlpha(1);
      }

      if (ratio > 0.7) {
        this.fillBar.setFillStyle(0xf1c40f);
      } else if (ratio > 0.4) {
        this.fillBar.setFillStyle(0x8BC34A);
      } else {
        this.fillBar.setFillStyle(0x27ae60);
      }
    }
  }
}
