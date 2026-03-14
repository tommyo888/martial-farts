import Phaser from 'phaser';

const BAR_WIDTH = 250;
const BAR_HEIGHT = 20;
const BORDER = 2;

export class HealthBar {
  constructor(scene, x, y, name, color = 0xe74c3c, isFlipped = false) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.isFlipped = isFlipped;
    this.color = color;

    // Background (dark)
    this.bgBar = scene.add.rectangle(x, y, BAR_WIDTH + BORDER * 2, BAR_HEIGHT + BORDER * 2, 0x000000);
    this.bgBar.setOrigin(isFlipped ? 1 : 0, 0.5);
    this.bgBar.setDepth(10);

    // Red underlay (shows damage)
    this.damageBar = scene.add.rectangle(
      x + (isFlipped ? -BORDER : BORDER),
      y,
      BAR_WIDTH,
      BAR_HEIGHT,
      0x8b0000
    );
    this.damageBar.setOrigin(isFlipped ? 1 : 0, 0.5);
    this.damageBar.setDepth(11);

    // Health fill
    this.fillBar = scene.add.rectangle(
      x + (isFlipped ? -BORDER : BORDER),
      y,
      BAR_WIDTH,
      BAR_HEIGHT,
      color
    );
    this.fillBar.setOrigin(isFlipped ? 1 : 0, 0.5);
    this.fillBar.setDepth(12);

    // Name label
    this.nameText = scene.add.text(
      x + (isFlipped ? -BORDER - 2 : BORDER + 2),
      y - BAR_HEIGHT,
      name,
      {
        fontSize: '14px',
        fontFamily: 'monospace',
        color: '#ffffff',
        fontStyle: 'bold',
      }
    );
    this.nameText.setOrigin(isFlipped ? 1 : 0, 0.5);
    this.nameText.setDepth(12);
  }

  update(currentHP, maxHP) {
    const ratio = Math.max(0, currentHP / maxHP);
    this.fillBar.setScale(ratio, 1);

    // Color shifts as health drops
    if (ratio > 0.5) {
      this.fillBar.setFillStyle(this.color);
    } else if (ratio > 0.25) {
      this.fillBar.setFillStyle(0xf39c12);
    } else {
      this.fillBar.setFillStyle(0xe74c3c);
    }
  }
}
