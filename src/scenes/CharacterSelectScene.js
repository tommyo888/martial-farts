import Phaser from 'phaser';
import { CHARACTER_ROSTER, ROSTER_ORDER } from '../data/CharacterRoster.js';

export class CharacterSelectScene extends Phaser.Scene {
  constructor() {
    super({ key: 'CharacterSelectScene' });
  }

  create() {
    this.cameras.main.setBackgroundColor('#0a0a1e');
    this.cameras.main.setZoom(2);
    this.cameras.main.centerOn(400, 225);

    // Title
    this.add.text(400, 50, 'CHOOSE YOUR FIGHTER', {
      fontSize: '20px', fontFamily: 'monospace', color: '#f1c40f',
      fontStyle: 'bold', stroke: '#000', strokeThickness: 3,
    }).setOrigin(0.5);

    // Draw character cards in a row
    const cardW = 110, cardH = 170;
    const totalW = ROSTER_ORDER.length * cardW + (ROSTER_ORDER.length - 1) * 10;
    const startX = (800 - totalW) / 2 + cardW / 2;
    const cardY = 195;

    this.selectedIndex = 0;
    this.cards = [];

    ROSTER_ORDER.forEach((key, i) => {
      const cfg = CHARACTER_ROSTER[key];
      const x = startX + i * (cardW + 12);

      // Card background
      const bg = this.add.rectangle(x, cardY, cardW, cardH, 0x1a1a3e, 0.8)
        .setStrokeStyle(2, 0x333355)
        .setInteractive({ useHandCursor: true });

      // Character portrait — draw on a canvas texture
      const portraitKey = `portrait_${key}`;
      this.drawPortrait(portraitKey, key, cfg);
      const portrait = this.add.image(x, cardY - 20, portraitKey).setScale(0.75);

      // Name
      const nameText = this.add.text(x, cardY + 42, cfg.name, {
        fontSize: '10px', fontFamily: 'monospace', color: '#f1c40f',
        fontStyle: 'bold',
      }).setOrigin(0.5);

      // Tagline
      const tagText = this.add.text(x, cardY + 56, cfg.tagline, {
        fontSize: '7px', fontFamily: 'monospace', color: '#888',
      }).setOrigin(0.5);

      // Fart type indicator
      const fartLabel = this.add.text(x, cardY + 68, `⚡ ${cfg.fartType.toUpperCase()}`, {
        fontSize: '7px', fontFamily: 'monospace', color: cfg.fartCloudColor,
      }).setOrigin(0.5);

      const card = { bg, portrait, nameText, tagText, fartLabel, key, x };
      this.cards.push(card);

      // Click to select
      bg.on('pointerdown', () => {
        this.selectedIndex = i;
        this.updateSelection();
        this.selectCharacter(key);
      });

      bg.on('pointerover', () => {
        if (this.selectedIndex !== i) {
          bg.setStrokeStyle(2, 0xf39c12);
        }
      });

      bg.on('pointerout', () => {
        if (this.selectedIndex !== i) {
          bg.setStrokeStyle(2, 0x333355);
        }
      });
    });

    // "Create Your Own" button at bottom
    const customBtn = this.add.rectangle(400, 365, 220, 28, 0x27ae60, 0.9)
      .setStrokeStyle(1, 0x2ecc71)
      .setInteractive({ useHandCursor: true });
    const customText = this.add.text(400, 365, '✏️  CREATE YOUR OWN FIGHTER', {
      fontSize: '10px', fontFamily: 'monospace', color: '#fff', fontStyle: 'bold',
    }).setOrigin(0.5);

    customBtn.on('pointerover', () => customBtn.setFillStyle(0x2ecc71));
    customBtn.on('pointerout', () => customBtn.setFillStyle(0x27ae60));
    customBtn.on('pointerdown', () => {
      this.scene.start('CharacterCreateScene');
    });

    // Keyboard navigation
    this.keys = {
      left: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
      right: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
      a: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      d: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      enter: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.ENTER),
      space: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
    };

    this.updateSelection();
  }

  update() {
    if (Phaser.Input.Keyboard.JustDown(this.keys.left) || Phaser.Input.Keyboard.JustDown(this.keys.a)) {
      this.selectedIndex = (this.selectedIndex - 1 + ROSTER_ORDER.length) % ROSTER_ORDER.length;
      this.updateSelection();
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.right) || Phaser.Input.Keyboard.JustDown(this.keys.d)) {
      this.selectedIndex = (this.selectedIndex + 1) % ROSTER_ORDER.length;
      this.updateSelection();
    }
    if (Phaser.Input.Keyboard.JustDown(this.keys.enter) || Phaser.Input.Keyboard.JustDown(this.keys.space)) {
      this.selectCharacter(ROSTER_ORDER[this.selectedIndex]);
    }
  }

  updateSelection() {
    const key = ROSTER_ORDER[this.selectedIndex];
    const cfg = CHARACTER_ROSTER[key];

    this.cards.forEach((card, i) => {
      const selected = i === this.selectedIndex;
      card.bg.setStrokeStyle(selected ? 3 : 2, selected ? 0xf1c40f : 0x333355);
      card.bg.setFillStyle(selected ? 0x2a2a4e : 0x1a1a3e);
      card.portrait.setScale(selected ? 0.9 : 0.75);
      card.nameText.setColor(selected ? '#f1c40f' : '#888');
    });

  }

  selectCharacter(key) {
    // Flash the selected card
    const card = this.cards[this.selectedIndex];
    this.tweens.add({
      targets: card.bg,
      alpha: 0.3,
      duration: 100,
      yoyo: true,
      repeat: 2,
      onComplete: () => {
        this.scene.start('BootScene', {
          selectedCharacter: key,
          customCharacter: null,
        });
      },
    });
  }

  drawPortrait(textureKey, charKey, cfg) {
    const pw = 96, ph = 112;
    // Remove existing texture if re-entering scene
    if (this.textures.exists(textureKey)) this.textures.remove(textureKey);
    const tex = this.textures.createCanvas(textureKey, pw, ph);
    const ctx = tex.getContext();
    ctx.scale(2, 2);
    const cx = pw / 2 / 2; // 48 (half of unscaled 48)
    const { skin, hair, outfit } = cfg.portraitColors;

    // Character-specific mini portraits
    switch (charKey) {
      case 'boomba':
        this.drawBoombaPortrait(ctx, cx, skin, hair, outfit);
        break;
      case 'grandma':
        this.drawGrandmaPortrait(ctx, cx, skin, hair, outfit);
        break;
      case 'gymbro':
        this.drawGymBroPortrait(ctx, cx, skin, hair, outfit);
        break;
      case 'queen':
        this.drawQueenPortrait(ctx, cx, skin, hair, outfit);
        break;
      case 'fairy':
        this.drawFairyPortrait(ctx, cx, skin, hair, outfit);
        break;
    }

    tex.refresh();
  }

  drawBoombaPortrait(ctx, cx, skin, hair, outfit) {
    // Big barrel body
    ctx.fillStyle = outfit;
    ctx.fillRect(cx - 14, 24, 28, 20);
    // Head
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.ellipse(cx, 14, 10, 11, 0, 0, Math.PI * 2); ctx.fill();
    // Spiky hair
    ctx.fillStyle = hair;
    ctx.fillRect(cx - 9, 3, 18, 5);
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(cx - 8 + i * 5, 5);
      ctx.lineTo(cx - 6 + i * 5, -2);
      ctx.lineTo(cx - 4 + i * 5, 5);
      ctx.fill();
    }
    // Eyes
    ctx.fillStyle = '#fff';
    ctx.fillRect(cx - 6, 12, 4, 3);
    ctx.fillRect(cx + 2, 12, 4, 3);
    ctx.fillStyle = '#000';
    ctx.fillRect(cx - 5, 13, 2, 2);
    ctx.fillRect(cx + 3, 13, 2, 2);
    // Camo pants
    ctx.fillStyle = '#6B6B3C';
    ctx.fillRect(cx - 12, 44, 10, 10);
    ctx.fillRect(cx + 2, 44, 10, 10);
    // Boots
    ctx.fillStyle = '#5C3A1E';
    ctx.fillRect(cx - 13, 52, 11, 4);
    ctx.fillRect(cx + 2, 52, 11, 4);
  }

  drawGrandmaPortrait(ctx, cx, skin, hair, outfit) {
    // Tiny hunched body
    ctx.fillStyle = outfit;
    ctx.fillRect(cx - 10, 26, 20, 16);
    // Shawl
    ctx.fillStyle = '#9955BB';
    ctx.fillRect(cx - 12, 24, 24, 6);
    // Head
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.ellipse(cx, 15, 8, 9, 0, 0, Math.PI * 2); ctx.fill();
    // Bun
    ctx.fillStyle = hair;
    ctx.beginPath(); ctx.arc(cx, 5, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(cx - 7, 7, 14, 4);
    // Glasses
    ctx.strokeStyle = '#666';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(cx - 4, 14, 3, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + 4, 14, 3, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - 1, 14); ctx.lineTo(cx + 1, 14); ctx.stroke();
    // Smile
    ctx.strokeStyle = '#000';
    ctx.beginPath();
    ctx.arc(cx, 19, 3, 0.1, Math.PI - 0.1);
    ctx.stroke();
    // Skirt
    ctx.fillStyle = outfit;
    ctx.fillRect(cx - 11, 42, 22, 8);
    // Little shoes
    ctx.fillStyle = '#333';
    ctx.fillRect(cx - 8, 50, 6, 3);
    ctx.fillRect(cx + 2, 50, 6, 3);
  }

  drawGymBroPortrait(ctx, cx, skin, hair, outfit) {
    // Big muscular body
    ctx.fillStyle = outfit;
    ctx.fillRect(cx - 14, 24, 28, 18);
    // Tank top straps
    ctx.fillStyle = skin;
    ctx.fillRect(cx - 12, 24, 6, 4);
    ctx.fillRect(cx + 6, 24, 6, 4);
    // Huge arms
    ctx.fillStyle = skin;
    ctx.fillRect(cx - 20, 26, 7, 16);
    ctx.fillRect(cx + 13, 26, 7, 16);
    // Head
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.ellipse(cx, 14, 9, 10, 0, 0, Math.PI * 2); ctx.fill();
    // Buzz cut
    ctx.fillStyle = hair;
    ctx.fillRect(cx - 8, 4, 16, 5);
    // Headband
    ctx.fillStyle = '#e74c3c';
    ctx.fillRect(cx - 9, 7, 18, 3);
    // Smirk
    ctx.strokeStyle = '#000';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - 2, 19);
    ctx.quadraticCurveTo(cx + 3, 22, cx + 5, 19);
    ctx.stroke();
    // Eyes
    ctx.fillStyle = '#fff';
    ctx.fillRect(cx - 6, 12, 4, 3);
    ctx.fillRect(cx + 2, 12, 4, 3);
    ctx.fillStyle = '#000';
    ctx.fillRect(cx - 5, 13, 2, 2);
    ctx.fillRect(cx + 3, 13, 2, 2);
    // Shorts
    ctx.fillStyle = '#2ecc71';
    ctx.fillRect(cx - 12, 42, 10, 8);
    ctx.fillRect(cx + 2, 42, 10, 8);
    // Sneakers
    ctx.fillStyle = '#e74c3c';
    ctx.fillRect(cx - 13, 50, 11, 4);
    ctx.fillRect(cx + 2, 50, 11, 4);
  }

  drawQueenPortrait(ctx, cx, skin, hair, outfit) {
    // Royal dress body
    ctx.fillStyle = outfit;
    ctx.fillRect(cx - 10, 26, 20, 14);
    // Flowing skirt (wider)
    ctx.fillStyle = outfit;
    ctx.beginPath();
    ctx.moveTo(cx - 10, 40);
    ctx.lineTo(cx - 16, 54);
    ctx.lineTo(cx + 16, 54);
    ctx.lineTo(cx + 10, 40);
    ctx.fill();
    // Gold trim
    ctx.fillStyle = '#FFD700';
    ctx.fillRect(cx - 10, 39, 20, 2);
    ctx.fillRect(cx - 16, 52, 32, 2);
    // Head
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.ellipse(cx, 16, 8, 9, 0, 0, Math.PI * 2); ctx.fill();
    // Updo hair
    ctx.fillStyle = hair;
    ctx.beginPath(); ctx.ellipse(cx, 8, 7, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(cx - 7, 8, 14, 4);
    // Crown
    ctx.fillStyle = '#FFD700';
    ctx.fillRect(cx - 6, 1, 12, 4);
    ctx.fillRect(cx - 6, 0, 2, 5);
    ctx.fillRect(cx - 1, -1, 2, 6);
    ctx.fillRect(cx + 4, 0, 2, 5);
    // Gems on crown
    ctx.fillStyle = '#e74c3c';
    ctx.fillRect(cx - 1, 1, 2, 2);
    // Pearl necklace
    ctx.fillStyle = '#FFFFF0';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(cx - 4 + i * 2, 24, 1, 0, Math.PI * 2);
      ctx.fill();
    }
    // Eyes (proper)
    ctx.fillStyle = '#000';
    ctx.fillRect(cx - 4, 14, 2, 2);
    ctx.fillRect(cx + 2, 14, 2, 2);
    // Small dainty mouth
    ctx.fillStyle = '#cc4466';
    ctx.fillRect(cx - 2, 20, 4, 1);
    // Shoes peeking out
    ctx.fillStyle = '#FFD700';
    ctx.fillRect(cx - 6, 54, 5, 2);
    ctx.fillRect(cx + 1, 54, 5, 2);
  }

  drawFairyPortrait(ctx, cx, skin, hair, outfit) {
    // Wings (behind body)
    ctx.fillStyle = 'rgba(200, 220, 255, 0.5)';
    // Left wing
    ctx.beginPath();
    ctx.ellipse(cx - 14, 28, 8, 14, -0.3, 0, Math.PI * 2);
    ctx.fill();
    // Right wing
    ctx.beginPath();
    ctx.ellipse(cx + 14, 28, 8, 14, 0.3, 0, Math.PI * 2);
    ctx.fill();
    // Wing sparkle dots
    ctx.fillStyle = '#fff';
    ctx.fillRect(cx - 16, 22, 2, 2);
    ctx.fillRect(cx - 12, 30, 2, 2);
    ctx.fillRect(cx + 14, 22, 2, 2);
    ctx.fillRect(cx + 10, 30, 2, 2);

    // Sparkly dress
    ctx.fillStyle = outfit;
    ctx.fillRect(cx - 8, 26, 16, 12);
    // Skirt flare
    ctx.beginPath();
    ctx.moveTo(cx - 8, 38);
    ctx.lineTo(cx - 12, 48);
    ctx.lineTo(cx + 12, 48);
    ctx.lineTo(cx + 8, 38);
    ctx.fill();
    // Sparkles on dress
    ctx.fillStyle = '#FFE4FF';
    ctx.fillRect(cx - 4, 30, 1, 1);
    ctx.fillRect(cx + 3, 33, 1, 1);
    ctx.fillRect(cx - 1, 42, 1, 1);
    ctx.fillRect(cx + 5, 44, 1, 1);

    // Head
    ctx.fillStyle = skin;
    ctx.beginPath(); ctx.ellipse(cx, 16, 7, 8, 0, 0, Math.PI * 2); ctx.fill();
    // Long golden hair
    ctx.fillStyle = hair;
    ctx.fillRect(cx - 7, 8, 14, 5);
    ctx.fillRect(cx - 8, 12, 4, 16);
    ctx.fillRect(cx + 4, 12, 4, 16);
    // Tiara
    ctx.fillStyle = '#FFD700';
    ctx.fillRect(cx - 5, 7, 10, 2);
    ctx.fillStyle = '#FF69B4';
    ctx.fillRect(cx - 1, 6, 2, 2);

    // Eyes (big cute)
    ctx.fillStyle = '#88CCFF';
    ctx.fillRect(cx - 4, 14, 3, 3);
    ctx.fillRect(cx + 1, 14, 3, 3);
    ctx.fillStyle = '#000';
    ctx.fillRect(cx - 3, 15, 2, 2);
    ctx.fillRect(cx + 2, 15, 2, 2);
    // Rosy cheeks
    ctx.fillStyle = 'rgba(255, 150, 150, 0.5)';
    ctx.fillRect(cx - 6, 17, 3, 2);
    ctx.fillRect(cx + 3, 17, 3, 2);
    // Smile
    ctx.fillStyle = '#000';
    ctx.fillRect(cx - 1, 20, 2, 1);

    // Wand (held to the side)
    ctx.fillStyle = '#FFD700';
    ctx.fillRect(cx + 14, 20, 2, 12);
    // Star on wand
    ctx.fillStyle = '#FFFF00';
    ctx.fillRect(cx + 13, 17, 4, 4);
    ctx.fillStyle = '#FFF';
    ctx.fillRect(cx + 14, 18, 2, 2);

    // Shoes
    ctx.fillStyle = '#FF69B4';
    ctx.fillRect(cx - 6, 48, 5, 3);
    ctx.fillRect(cx + 1, 48, 5, 3);
  }
}
