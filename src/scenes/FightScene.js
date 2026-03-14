import Phaser from 'phaser';
import { Fighter } from '../entities/Fighter.js';
import { AIController } from '../entities/AIController.js';
import { HealthBar } from '../ui/HealthBar.js';
import { FartMeter } from '../ui/FartMeter.js';
import { ShakeDetector } from '../input/ShakeDetector.js';
import {
  playFartCharge, playFartReady, playUltimateFart,
  playFightAnnounce, playWin, playLose, playFartApocalypse,
} from '../audio/SoundManager.js';
import { recordWin, showLeaderboard } from '../ui/Leaderboard.js';
import { CHARACTER_ROSTER } from '../data/CharacterRoster.js';

export class FightScene extends Phaser.Scene {
  constructor() {
    super({ key: 'FightScene' });
  }

  init(data) {
    this.customCharacter = data?.customCharacter || null;
    this.selectedCharacter = data?.selectedCharacter || null;
    this.opponentCharKey = data?.opponentCharKey || null;
  }

  create() {
    this.cameras.main.setZoom(2);
    this.cameras.main.centerOn(400, 225);
    this.physics.world.setBounds(0, 0, 800, 450);

    // Store data for restart
    this._initData = {
      customCharacter: this.customCharacter,
      selectedCharacter: this.selectedCharacter,
      opponentCharKey: this.opponentCharKey,
    };

    // ── PLAYER setup ──
    let playerKey, playerName, playerColor, playerCharKey;
    const playerRoster = this.selectedCharacter ? CHARACTER_ROSTER[this.selectedCharacter] : null;

    if (this.customCharacter) {
      playerKey = 'custom';
      playerName = this.customCharacter.name.toUpperCase();
      playerColor = parseInt(this.customCharacter.traits.giColor.replace('#', ''), 16);
      playerCharKey = null;
    } else if (playerRoster) {
      playerKey = this.selectedCharacter;
      playerName = playerRoster.name;
      playerColor = parseInt(playerRoster.portraitColors.outfit.replace('#', ''), 16);
      playerCharKey = this.selectedCharacter;
    } else {
      playerKey = 'boomba';
      playerName = 'BOOMBA';
      playerColor = 0xe74c3c;
      playerCharKey = 'boomba';
    }

    // ── OPPONENT setup ──
    const oppRoster = this.opponentCharKey ? CHARACTER_ROSTER[this.opponentCharKey] : null;
    const oppTextureKey = this.opponentCharKey ? 'opp_' + this.opponentCharKey : 'opponent';
    const oppName = oppRoster ? oppRoster.name : 'PAFFY';
    const oppColor = oppRoster
      ? parseInt(oppRoster.portraitColors.outfit.replace('#', ''), 16)
      : 0x3498db;

    // Player fart traits
    if (this.customCharacter) {
      this.fartCloudColor = this.customCharacter.traits.fartCloudColor || '#8BC34A';
      this.fartIntensity = this.customCharacter.traits.fartIntensity || 3;
      this.fartType = this.customCharacter.traits.fartType || 'classic';
      this.ultimateName = this.customCharacter.traits.ultimateName || 'ULTIMATE!';
    } else if (playerRoster) {
      this.fartCloudColor = playerRoster.fartCloudColor;
      this.fartIntensity = playerRoster.fartIntensity;
      this.fartType = playerRoster.fartType;
      this.ultimateName = playerRoster.ultimateName;
    } else {
      this.fartCloudColor = '#FF8800';
      this.fartIntensity = 4;
      this.fartType = 'explosive';
      this.ultimateName = 'BOOMBA BLAST!';
    }

    // Opponent fart traits
    if (oppRoster) {
      this.oppFartCloudColor = oppRoster.fartCloudColor;
      this.oppFartIntensity = oppRoster.fartIntensity;
      this.oppFartType = oppRoster.fartType;
      this.oppUltimateName = oppRoster.ultimateName;
    } else {
      this.oppFartCloudColor = '#3498db';
      this.oppFartIntensity = 3;
      this.oppFartType = 'classic';
      this.oppUltimateName = 'PAFFY PUNCH!';
    }

    // Background
    this.add.image(400, 225, 'arena_bg').setDepth(0);

    // Ground
    const ground = this.physics.add.staticImage(400, 432, 'ground');
    ground.setDepth(1);
    ground.body.setSize(800, 20);
    ground.body.setOffset(0, 10);

    // Fighters
    const playerBodyType = this.customCharacter ? this.customCharacter.traits.bodyType : null;
    this.player = new Fighter(this, 200, 410, playerKey, true, playerBodyType, playerCharKey);
    this.player.isPlayer = true;
    this.opponent = new Fighter(this, 600, 410, oppTextureKey, false, null, this.opponentCharKey);

    // Collide with ground
    this.physics.add.collider(this.player.sprite, ground);
    this.physics.add.collider(this.opponent.sprite, ground);

    // AI
    this.ai = new AIController(this.opponent);
    this.lastPlayerUltimateTime = 0;
    this.lastOpponentUltimateTime = 0;
    this.ai.onUltimate = () => {
      this.lastOpponentUltimateTime = this.time.now;
      this.playUltimateVFX(this.opponent, true);
      this.checkFartApocalypse();
    };

    // Health bars
    this.playerHP = new HealthBar(this, 20, 25, playerName, playerColor, false);
    this.opponentHP = new HealthBar(this, 780, 25, oppName, oppColor, true);

    // Fart Meters
    this.playerFartMeter = new FartMeter(this, 20, 37, 250, false);
    this.opponentFartMeter = new FartMeter(this, 780, 37, 250, true);

    // Round state
    this.roundOver = false;
    this.roundText = null;
    this.fightStartTime = this.time.now;
    this.playerName = this.customCharacter ? this.customCharacter.name : (playerRoster ? playerRoster.name : 'BOOMBA');

    // "FIGHT!" + opponent name announcement
    this.showAnnouncement(`VS ${oppName}!`, 1200, () => {
      this.showAnnouncement('FIGHT!', 800);
    });
    playFightAnnounce();

    this._fartReadySoundPlayed = false;

    // Keyboard Input
    this.keys = {
      left: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      right: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      up: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      punch: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.J),
      kick: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.K),
      fart: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.L),
      space: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      debugApocalypse: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.NINE),
      arrowLeft: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT),
      arrowRight: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT),
      arrowUp: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.UP),
    };

    // Shake Detection
    this.shakeDetector = new ShakeDetector(() => {
      if (!this.roundOver) {
        this.player.chargeFartFromShake();
        this.showShakeChargeFeedback();
        playFartCharge();
      }
    });

    this.spaceChargeTimer = 0;

    // Touch Controls
    this.createTouchControls();
    this.touchState = { left: false, right: false, up: false };

    this.ultimateVFXActive = false;
    this.idleBobTimer = 0;

    // Spawn environmental hazard — exploding candle
    this.time.delayedCall(2000, () => this.spawnCandle());
  }

  createTouchControls() {
    const depth = 20;
    const alpha = 0.5;
    const dpadX = 55, dpadY = 395;

    this.btnLeft = this.createTouchButton(dpadX - 35, dpadY, 22, '\u25C0', 0xffffff, depth, alpha);
    this.btnRight = this.createTouchButton(dpadX + 35, dpadY, 22, '\u25B6', 0xffffff, depth, alpha);
    this.btnJump = this.createTouchButton(dpadX, dpadY - 38, 22, '\u25B2', 0xffffff, depth, alpha);

    const atkX = 720;
    this.btnPunch = this.createTouchButton(atkX, 405, 28, 'P', 0xe74c3c, depth, 0.6);
    this.btnKick = this.createTouchButton(atkX - 55, 380, 25, 'K', 0xe67e22, depth, 0.6);
    this.btnFart = this.createTouchButton(atkX - 25, 330, 24, 'F', 0x8BC34A, depth, 0.7);
    this.btnFart.bg.setVisible(false);
    this.btnFart.label.setVisible(false);

    this.bindHoldButton(this.btnLeft, () => { this.touchState.left = true; }, () => { this.touchState.left = false; });
    this.bindHoldButton(this.btnRight, () => { this.touchState.right = true; }, () => { this.touchState.right = false; });
    this.bindHoldButton(this.btnJump, () => { this.touchState.up = true; }, () => { this.touchState.up = false; });

    this.btnPunch.bg.on('pointerdown', () => { if (!this.roundOver) this.player.punch(this.opponent); });
    this.btnKick.bg.on('pointerdown', () => { if (!this.roundOver) this.player.kick(this.opponent); });
    this.btnFart.bg.on('pointerdown', () => { if (!this.roundOver) this.tryPlayerUltimate(); });
  }

  createTouchButton(x, y, radius, text, color, depth, alpha) {
    const bg = this.add.circle(x, y, radius, color, 0.2)
      .setDepth(depth).setInteractive().setScrollFactor(0).setAlpha(alpha);
    bg.setStrokeStyle(2, color, 0.5);
    const label = this.add.text(x, y, text, {
      fontSize: `${Math.floor(radius * 0.8)}px`, fontFamily: 'monospace', color: '#ffffff', fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(depth + 1).setScrollFactor(0).setAlpha(alpha);
    return { bg, label };
  }

  bindHoldButton(btn, onDown, onUp) {
    btn.bg.on('pointerdown', onDown);
    btn.bg.on('pointerup', onUp);
    btn.bg.on('pointerout', onUp);
  }

  update(time, delta) {
    if (this.roundOver) return;

    const left = this.keys.left.isDown || this.keys.arrowLeft.isDown || this.touchState.left;
    const right = this.keys.right.isDown || this.keys.arrowRight.isDown || this.touchState.right;
    const up = this.keys.up.isDown || this.keys.arrowUp.isDown || this.touchState.up;

    if (left) this.player.moveLeft();
    else if (right) this.player.moveRight();
    else this.player.stop();

    if (up) this.player.jump();

    if (Phaser.Input.Keyboard.JustDown(this.keys.punch)) this.player.punch(this.opponent);
    if (Phaser.Input.Keyboard.JustDown(this.keys.kick)) this.player.kick(this.opponent);

    // Spacebar charge
    if (this.keys.space.isDown) {
      this.spaceChargeTimer += delta;
      if (this.spaceChargeTimer >= 80) {
        this.spaceChargeTimer = 0;
        this.player.chargeFartFromShake();
        this.showShakeChargeFeedback();
        playFartCharge();
      }
    } else {
      this.spaceChargeTimer = 0;
    }

    // Fart ready sound
    if (this.player.isFartReady && !this._fartReadySoundPlayed) {
      this._fartReadySoundPlayed = true;
      playFartReady();
    } else if (!this.player.isFartReady) {
      this._fartReadySoundPlayed = false;
    }

    if (Phaser.Input.Keyboard.JustDown(this.keys.fart)) this.tryPlayerUltimate();

    // Debug: press 9 for Fart Apocalypse
    if (Phaser.Input.Keyboard.JustDown(this.keys.debugApocalypse)) this.triggerFartApocalypse();

    // Face each other
    this.player.faceTarget(this.opponent);
    this.opponent.faceTarget(this.player);

    // Idle bob
    this.idleBobTimer += delta * 0.004;
    const bob = Math.sin(this.idleBobTimer) * 1.5;
    if (this.player.state === 'idle') this.player.sprite.y += bob;
    if (this.opponent.state === 'idle') this.opponent.sprite.y += bob;

    // Update
    this.player.update(time, delta);
    this.opponent.update(time, delta);
    this.ai.update(time, delta, this.player);

    this.playerHP.update(this.player.hp, this.player.maxHP);
    this.opponentHP.update(this.opponent.hp, this.opponent.maxHP);
    this.playerFartMeter.update(this.player.fartMeter, this.player.fartMeterMax);
    this.opponentFartMeter.update(this.opponent.fartMeter, this.opponent.fartMeterMax);

    this.btnFart.bg.setVisible(this.player.isFartReady);
    this.btnFart.label.setVisible(this.player.isFartReady);

    if (!this.player.isAlive) { playLose(); this.endRound('YOU LOSE'); }
    else if (!this.opponent.isAlive) { playWin(); this.endRound('YOU WIN!'); }
  }

  tryPlayerUltimate() {
    if (this.player.isFartReady) {
      const fired = this.player.activateUltimate(this.opponent);
      if (fired) {
        this.lastPlayerUltimateTime = this.time.now;
        this.playUltimateVFX(this.player, false);
        this.checkFartApocalypse();
      }
    }
  }

  checkFartApocalypse() {
    const gap = Math.abs(this.lastPlayerUltimateTime - this.lastOpponentUltimateTime);
    if (gap < 800 && this.lastPlayerUltimateTime > 0 && this.lastOpponentUltimateTime > 0) {
      this.lastPlayerUltimateTime = 0;
      this.lastOpponentUltimateTime = 0;
      this.time.delayedCall(600, () => this.triggerFartApocalypse());
    }
  }

  triggerFartApocalypse() {
    if (this.roundOver) return;
    this.roundOver = true;
    playFartApocalypse();

    this.physics.pause();
    this.showAnnouncement('FART APOCALYPSE!!!', 3000);
    this.cameras.main.shake(4000, 0.06);
    this.cameras.main.flash(800, 255, 255, 200);

    // Doom rings
    for (let i = 0; i < 5; i++) {
      this.time.delayedCall(i * 300, () => {
        const colors = [0xFF4400, 0xFFCC00, 0x88FF00, 0x44CCFF, 0xFF44FF];
        const ring = this.add.circle(400, 300, 10, colors[i], 0.7).setDepth(35);
        ring.setStrokeStyle(5, 0xFFFFFF);
        this.tweens.add({
          targets: ring, radius: 600, alpha: 0, duration: 1200, ease: 'Expo.easeOut',
          onUpdate: () => ring.setRadius(ring.radius),
          onComplete: () => ring.destroy(),
        });
      });
    }

    // Cloud explosion
    for (let i = 0; i < 40; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 100 + Math.random() * 250;
      const delay = Math.random() * 500;
      const colors = [0x88CC00, 0xFFCC00, 0xFF6600, 0x9900FF, 0xFF00AA];
      const color = colors[Math.floor(Math.random() * colors.length)];
      const size = 15 + Math.random() * 25;
      const cloud = this.add.circle(400, 350, size, color, 0.8).setDepth(28).setAlpha(0);
      this.tweens.add({
        targets: cloud, alpha: 0.8, duration: 50, delay,
        onComplete: () => {
          this.tweens.add({
            targets: cloud,
            x: 400 + Math.cos(angle) * speed, y: 350 + Math.sin(angle) * speed * 0.7,
            alpha: 0, scale: 3, duration: 1500 + Math.random() * 1000,
            ease: 'Quad.easeOut', onComplete: () => cloud.destroy(),
          });
        },
      });
    }

    // Lightning
    for (let i = 0; i < 6; i++) {
      this.time.delayedCall(200 + i * 250, () => {
        const bolt = this.add.graphics().setDepth(36);
        bolt.lineStyle(3, 0xFFFF44, 1);
        bolt.beginPath();
        const startX = 100 + Math.random() * 600;
        bolt.moveTo(startX, 0);
        let bx = startX, by = 0;
        for (let s = 0; s < 8; s++) {
          bx += (Math.random() - 0.5) * 80;
          by += 40 + Math.random() * 30;
          bolt.lineTo(bx, by);
        }
        bolt.strokePath();
        this.tweens.add({
          targets: bolt, alpha: 0, duration: 150, delay: 100,
          onComplete: () => bolt.destroy(),
        });
      });
    }

    // City collapse
    this.time.delayedCall(1500, () => {
      const bg = this.children.list.find(c => c.texture && c.texture.key === 'arena_bg');
      if (bg) {
        this.tweens.add({ targets: bg, y: bg.y + 200, alpha: 0.3, duration: 2000, ease: 'Bounce.easeOut' });
      }
      for (let i = 0; i < 30; i++) {
        const dx = Math.random() * 800;
        const debrisColors = [0x5a5a6e, 0x4a4a5e, 0x3a3a4e, 0x888888];
        const debris = this.add.rectangle(
          dx, 200 + Math.random() * 100, 4 + Math.random() * 8, 4 + Math.random() * 8,
          debrisColors[Math.floor(Math.random() * debrisColors.length)]
        ).setDepth(27);
        this.tweens.add({
          targets: debris, y: 500 + Math.random() * 50, x: dx + (Math.random() - 0.5) * 60,
          angle: Math.random() * 360, duration: 1000 + Math.random() * 1500,
          delay: Math.random() * 800, ease: 'Quad.easeIn', onComplete: () => debris.destroy(),
        });
      }
    });

    // Both fighters die
    this.time.delayedCall(800, () => {
      this.player.hp = 0;
      this.opponent.hp = 0;
      if (this.physics.world) this.physics.resume();
      this.player.sprite.setVelocity(-300, -400);
      this.opponent.sprite.setVelocity(300, -400);
      this.player.ko();
      this.opponent.ko();
      this.playerHP.update(0, this.player.maxHP);
      this.opponentHP.update(0, this.opponent.maxHP);
    });

    // Mutual destruction overlay
    this.time.delayedCall(2500, () => {
      const darkness = this.add.rectangle(400, 300, 800, 600, 0x000000, 0).setDepth(40);
      this.tweens.add({
        targets: darkness, alpha: 0.7, duration: 1500,
        onComplete: () => {
          this.add.text(400, 250, 'MUTUAL DESTRUCTION', {
            fontSize: '24px', fontFamily: 'monospace', color: '#ff4444',
            fontStyle: 'bold', stroke: '#000', strokeThickness: 4,
          }).setOrigin(0.5).setDepth(41);
          this.add.text(400, 290, 'Both fighters eliminated!', {
            fontSize: '14px', fontFamily: 'monospace', color: '#cccccc',
          }).setOrigin(0.5).setDepth(41);
          const rematchBg = this.add.rectangle(400, 340, 200, 36, 0x27ae60, 0.95)
            .setStrokeStyle(2, 0x2ecc71)
            .setDepth(50);
          const rematchText = this.add.text(400, 340, '▶  PLAY AGAIN', {
            fontSize: '14px', fontFamily: 'monospace', color: '#fff', fontStyle: 'bold',
          }).setOrigin(0.5).setDepth(50);
          this.tweens.add({ targets: [rematchBg, rematchText], alpha: 0.5, duration: 800, yoyo: true, repeat: -1 });
          // Full-screen overlay — tap anywhere
          darkness.setInteractive({ useHandCursor: true });
          darkness.on('pointerdown', () => this.scene.start('CharacterSelectScene'));
          this.input.keyboard.once('keydown', () => this.scene.start('CharacterSelectScene'));
        },
      });
    });
  }

  showShakeChargeFeedback() {
    const p = this.player.sprite;
    const x = p.x + (Math.random() - 0.5) * 20;
    const y = p.y - p.height + Math.random() * 10;
    const cloud = this.add.image(x, y, 'fart_cloud').setDepth(15).setScale(0.5);
    this.tweens.add({
      targets: cloud, y: y - 25, alpha: 0, scale: 1.5, duration: 400,
      onComplete: () => cloud.destroy(),
    });
  }

  spawnHitSparks(x, y) {
    for (let i = 0; i < 6; i++) {
      const spark = this.add.image(x, y, 'spark').setDepth(15).setScale(0.5 + Math.random());
      const angle = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 80;
      this.tweens.add({
        targets: spark, x: x + Math.cos(angle) * speed, y: y + Math.sin(angle) * speed,
        alpha: 0, scale: 0, duration: 200 + Math.random() * 150,
        onComplete: () => spark.destroy(),
      });
    }
  }

  spawnDust(x, y) {
    for (let i = 0; i < 4; i++) {
      const d = this.add.image(x + (Math.random() - 0.5) * 20, y, 'dust').setDepth(2).setScale(1 + Math.random());
      this.tweens.add({
        targets: d, y: y - 10 - Math.random() * 15, alpha: 0, scale: 2,
        duration: 300 + Math.random() * 200, onComplete: () => d.destroy(),
      });
    }
  }

  hexToColor(hex) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return { r, g, b, int: Phaser.Display.Color.GetColor(r, g, b) };
  }

  randFartColor(baseHex) {
    const c = this.hexToColor(baseHex || this.fartCloudColor || '#8BC34A');
    return Phaser.Display.Color.GetColor(
      Math.max(0, Math.min(255, c.r - 30 + Math.floor(Math.random() * 60))),
      Math.max(0, Math.min(255, c.g - 30 + Math.floor(Math.random() * 60))),
      Math.max(0, Math.min(255, c.b - 30 + Math.floor(Math.random() * 60)))
    );
  }

  playUltimateVFX(fighter, isOpponent = false) {
    this.ultimateVFXActive = true;

    // Use the correct fart traits for player vs opponent
    const type = isOpponent ? (this.oppFartType || 'classic') : (this.fartType || 'classic');
    const intensity = isOpponent ? (this.oppFartIntensity || 3) : (this.fartIntensity || 3);
    const cloudColorHex = isOpponent ? (this.oppFartCloudColor || '#3498db') : (this.fartCloudColor || '#8BC34A');
    const ultName = isOpponent ? (this.oppUltimateName || 'ULTIMATE!') : (this.ultimateName || 'ULTIMATE!');
    const baseColor = this.hexToColor(cloudColorHex);

    const cloudCount = 6 + intensity * 4;
    const cloudSize = 6 + intensity * 3;
    const shakeIntensity = 0.008 + intensity * 0.006;
    const shakeDuration = 800 + intensity * 300;
    const ringRadius = 200 + intensity * 60;
    const cloudSpeed = 30 + intensity * 25;

    playUltimateFart(type, intensity);

    // Hitstop
    if (type !== 'silent') {
      this.physics.pause();
      this.time.delayedCall(300 + intensity * 60, () => {
        if (this.physics.world) this.physics.resume();
      });
    }

    // Flash
    const flashColors = {
      classic: [baseColor.r, baseColor.g, baseColor.b],
      silent: [100, 0, 160], wet: [50, 120, 200], explosive: [255, 150, 0],
      fire: [255, 80, 0], ice: [100, 200, 255], thunder: [255, 255, 100],
      toxic: [0, 200, 50], sparkle: [255, 150, 255],
    };
    const fc = flashColors[type] || flashColors.classic;
    if (type === 'silent') {
      this.cameras.main.flash(1200, fc[0], fc[1], fc[2], true);
    } else {
      this.cameras.main.flash(300 + intensity * 80, fc[0], fc[1], fc[2], true);
    }

    // Shake
    if (type === 'silent') {
      this.cameras.main.shake(600, 0.005);
    } else if (type === 'explosive' || type === 'thunder') {
      this.cameras.main.shake(shakeDuration * 1.3, shakeIntensity * 1.5);
    } else {
      this.cameras.main.shake(shakeDuration, shakeIntensity);
    }

    // Determine VFX origin — fairy wand tip vs normal center
    const charKey = isOpponent ? this.opponentCharKey : (this.selectedCharacter || 'boomba');
    const isFairy = charKey === 'fairy';
    const wandOffsetX = fighter.facingRight ? 14 : -14;
    const fx = isFairy ? fighter.sprite.x + wandOffsetX : fighter.sprite.x;
    const fy = isFairy ? fighter.sprite.y - 40 : fighter.sprite.y - 30;

    // Fairy wand beam — shoots a sparkle projectile toward the opponent
    if (isFairy) {
      const target = isOpponent ? this.player : this.opponent;
      const tx = target.sprite.x;
      const ty = target.sprite.y - target.sprite.height / 2;

      // Wand glow pulse at origin
      const glow = this.add.circle(fx, fy, 6, 0xFFFF00, 1).setDepth(26);
      this.tweens.add({
        targets: glow, scale: 3, alpha: 0, duration: 400,
        ease: 'Quad.easeOut', onComplete: () => glow.destroy(),
      });

      // Sparkle beam — a trail of sparkles from wand to target
      const beamSteps = 12;
      for (let i = 0; i < beamSteps; i++) {
        const t = i / beamSteps;
        const bx = fx + (tx - fx) * t;
        const by = fy + (ty - fy) * t - Math.sin(t * Math.PI) * 30; // arc upward
        const sparkColors = [0xFF88FF, 0xFFAAFF, 0xFFFF88, 0xFFCCFF, 0xFFFFFF];
        const sc = sparkColors[Math.floor(Math.random() * sparkColors.length)];
        const sparkSize = 2 + Math.random() * 3;
        const spark = this.add.circle(fx, fy, sparkSize, sc, 0).setDepth(26);
        this.tweens.add({
          targets: spark, x: bx, y: by, alpha: 1, duration: 150,
          delay: i * 50, ease: 'Quad.easeOut',
          onComplete: () => {
            // Sparkle lingers then fades
            this.tweens.add({
              targets: spark, alpha: 0, scale: 2.5, y: by - 15,
              duration: 400 + Math.random() * 300,
              ease: 'Sine.easeOut', onComplete: () => spark.destroy(),
            });
          },
        });
      }

      // Star burst at impact point
      this.time.delayedCall(beamSteps * 50, () => {
        for (let i = 0; i < 10; i++) {
          const angle = (Math.PI * 2 / 10) * i;
          const starColors = [0xFF88FF, 0xFFFF44, 0xFFAAFF, 0xFFCCFF];
          const sc = starColors[Math.floor(Math.random() * starColors.length)];
          const star = this.add.circle(tx, ty, 3 + Math.random() * 3, sc, 1).setDepth(26);
          this.tweens.add({
            targets: star,
            x: tx + Math.cos(angle) * (40 + Math.random() * 30),
            y: ty + Math.sin(angle) * (40 + Math.random() * 30),
            alpha: 0, scale: 0.2, duration: 500 + Math.random() * 300,
            ease: 'Quad.easeOut', onComplete: () => star.destroy(),
          });
        }
        // Pink impact flash
        const flash = this.add.circle(tx, ty, 8, 0xFF44FF, 0.8).setDepth(25);
        this.tweens.add({
          targets: flash, scale: 5, alpha: 0, duration: 400,
          ease: 'Expo.easeOut', onComplete: () => flash.destroy(),
        });
      });
    }

    // Rings
    if (type === 'silent') {
      const ring = this.add.circle(fx, fy, 10, baseColor.int, 0.2).setDepth(25);
      ring.setStrokeStyle(1, baseColor.int);
      this.tweens.add({
        targets: ring, radius: ringRadius, alpha: 0, duration: 2000, ease: 'Sine.easeOut',
        onUpdate: () => ring.setRadius(ring.radius), onComplete: () => ring.destroy(),
      });
    } else if (type === 'explosive' || type === 'thunder') {
      for (let i = 0; i < 3; i++) {
        this.time.delayedCall(i * 200, () => {
          const color = type === 'thunder' ? 0xFFFF44 : 0xFF8800;
          const ring = this.add.circle(fx, fy, 10, color, 0.7 - i * 0.15).setDepth(25);
          ring.setStrokeStyle(4 - i, type === 'thunder' ? 0xFFFFAA : 0xFFCC00);
          this.tweens.add({
            targets: ring, radius: ringRadius - i * 40, alpha: 0, duration: 800, ease: 'Expo.easeOut',
            onUpdate: () => ring.setRadius(ring.radius), onComplete: () => ring.destroy(),
          });
        });
      }
    } else if (type === 'ice') {
      for (let i = 0; i < 2; i++) {
        this.time.delayedCall(i * 300, () => {
          const ring = this.add.circle(fx, fy, 10, 0x88DDFF, 0.5).setDepth(25);
          ring.setStrokeStyle(3, 0xCCEEFF);
          this.tweens.add({
            targets: ring, radius: ringRadius - i * 60, alpha: 0, duration: 1400, ease: 'Quad.easeOut',
            onUpdate: () => ring.setRadius(ring.radius), onComplete: () => ring.destroy(),
          });
        });
      }
    } else {
      const ring = this.add.circle(fx, fy, 10, baseColor.int, 0.6).setDepth(25);
      ring.setStrokeStyle(4, this.randFartColor(cloudColorHex));
      this.tweens.add({
        targets: ring, radius: ringRadius, alpha: 0, duration: 1200, ease: 'Quad.easeOut',
        onUpdate: () => ring.setRadius(ring.radius), onComplete: () => ring.destroy(),
      });
      this.time.delayedCall(400, () => {
        const ring2 = this.add.circle(fx, fy, 10, this.randFartColor(cloudColorHex), 0.4).setDepth(25);
        ring2.setStrokeStyle(3, baseColor.int);
        this.tweens.add({
          targets: ring2, radius: ringRadius * 0.8, alpha: 0, duration: 1000, ease: 'Quad.easeOut',
          onUpdate: () => ring2.setRadius(ring2.radius), onComplete: () => ring2.destroy(),
        });
      });
    }

    // Particles
    for (let i = 0; i < cloudCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = cloudSpeed + Math.random() * cloudSpeed;
      const delay = Math.random() * (type === 'explosive' ? 100 : 400);
      const color = this.randFartColor(cloudColorHex);
      const size = cloudSize + Math.random() * cloudSize * 0.8;

      if (type === 'fire') {
        const flame = this.add.circle(fx, fy, size * 0.7, color, 0.8).setDepth(5).setAlpha(0);
        this.tweens.add({
          targets: flame, alpha: 0.8, duration: 80, delay,
          onComplete: () => {
            this.tweens.add({
              targets: flame, x: flame.x + Math.cos(angle) * speed * 0.5,
              y: flame.y - speed * 0.8 - Math.random() * 40, alpha: 0, scale: 0.3,
              duration: 600 + Math.random() * 400, ease: 'Quad.easeOut', onComplete: () => flame.destroy(),
            });
          },
        });
      } else if (type === 'ice') {
        const shard = this.add.circle(fx, fy, size * 0.4, 0xCCEEFF, 0.9).setDepth(5).setAlpha(0);
        this.tweens.add({
          targets: shard, alpha: 0.9, duration: 50, delay,
          onComplete: () => {
            this.tweens.add({
              targets: shard, x: shard.x + Math.cos(angle) * speed * 0.7,
              y: shard.y + Math.sin(angle) * speed * 0.3, alpha: 0, scale: 1.5,
              duration: 1400 + Math.random() * 400, ease: 'Sine.easeOut', onComplete: () => shard.destroy(),
            });
          },
        });
      } else if (type === 'sparkle') {
        const sparkColor = Phaser.Display.Color.GetColor(
          200 + Math.floor(Math.random() * 55), 100 + Math.floor(Math.random() * 155),
          200 + Math.floor(Math.random() * 55)
        );
        const spark = this.add.circle(fx, fy, 2 + Math.random() * 4, sparkColor, 1).setDepth(5).setAlpha(0);
        this.tweens.add({
          targets: spark, alpha: 1, duration: 50, delay,
          onComplete: () => {
            this.tweens.add({
              targets: spark, x: spark.x + Math.cos(angle) * speed,
              y: spark.y + Math.sin(angle) * speed * 0.6 - 20, alpha: 0,
              scale: { from: 1, to: 0.2 }, duration: 800 + Math.random() * 800,
              ease: 'Sine.easeInOut', onComplete: () => spark.destroy(),
            });
            this.tweens.add({ targets: spark, scale: 2, duration: 150, yoyo: true, repeat: 3 });
          },
        });
      } else if (type === 'wet') {
        const blob = this.add.circle(fx, fy, size * 0.6, color, 0.8).setDepth(5).setAlpha(0);
        this.tweens.add({
          targets: blob, alpha: 0.8, duration: 60, delay,
          onComplete: () => {
            this.tweens.add({
              targets: blob, x: blob.x + Math.cos(angle) * speed * 0.4,
              y: blob.y + Math.abs(Math.sin(angle)) * speed + 30, alpha: 0.2, scale: 0.5,
              duration: 900 + Math.random() * 500, ease: 'Bounce.easeOut', onComplete: () => blob.destroy(),
            });
          },
        });
      } else if (type === 'thunder') {
        if (i < 8) {
          this.time.delayedCall(delay, () => {
            const bolt = this.add.graphics().setDepth(25);
            bolt.lineStyle(2, 0xFFFF44, 0.9);
            bolt.beginPath(); bolt.moveTo(fx, fy);
            let bx = fx, by = fy;
            for (let s = 0; s < 5; s++) {
              bx += (Math.random() - 0.5) * 60;
              by += 15 + Math.random() * 20;
              bolt.lineTo(bx, by);
            }
            bolt.strokePath();
            this.tweens.add({
              targets: bolt, alpha: 0, duration: 300 + Math.random() * 200, delay: 100,
              onComplete: () => bolt.destroy(),
            });
          });
        }
        const spark = this.add.circle(fx, fy, 3 + Math.random() * 5, 0xFFFF88, 0.9).setDepth(5).setAlpha(0);
        this.tweens.add({
          targets: spark, alpha: 0.9, duration: 30, delay,
          onComplete: () => {
            this.tweens.add({
              targets: spark, x: spark.x + Math.cos(angle) * speed * 1.3,
              y: spark.y + Math.sin(angle) * speed * 0.5, alpha: 0, scale: 0.1,
              duration: 400 + Math.random() * 300, ease: 'Expo.easeOut', onComplete: () => spark.destroy(),
            });
          },
        });
      } else if (type === 'silent') {
        if (i < 6) {
          const wisp = this.add.circle(fx, fy, size, color, 0.3).setDepth(5).setAlpha(0);
          this.tweens.add({
            targets: wisp, alpha: 0.3, duration: 400, delay: delay * 3,
            onComplete: () => {
              this.tweens.add({
                targets: wisp, x: wisp.x + Math.cos(angle) * speed * 0.5,
                y: wisp.y - 20 + Math.sin(angle) * speed * 0.3, alpha: 0, scale: 3,
                duration: 2500, ease: 'Sine.easeOut', onComplete: () => wisp.destroy(),
              });
            },
          });
        }
      } else {
        const cloud = this.add.circle(fx, fy, size, color, 0.7).setDepth(5).setAlpha(0);
        this.tweens.add({
          targets: cloud, alpha: 0.7, duration: 100, delay,
          onComplete: () => {
            this.tweens.add({
              targets: cloud, x: cloud.x + Math.cos(angle) * speed,
              y: cloud.y + Math.sin(angle) * speed * 0.6, alpha: 0, scale: 2.5,
              duration: 1000 + Math.random() * 600, ease: 'Quad.easeOut', onComplete: () => cloud.destroy(),
            });
          },
        });
      }
    }

    // Screen cracks
    if (type !== 'silent' && type !== 'sparkle') {
      const crackCount = type === 'explosive' || type === 'thunder' ? 12 : 8;
      const crackColor = type === 'fire' ? 0xFF6600 : type === 'ice' ? 0xAADDFF : type === 'thunder' ? 0xFFFF44 : 0xffffff;
      const crackLines = [];
      for (let i = 0; i < crackCount; i++) {
        const graphics = this.add.graphics().setDepth(30);
        graphics.lineStyle(2, crackColor, 0.8);
        const a = (Math.PI * 2 / crackCount) * i + (Math.random() - 0.5) * 0.5;
        const len = (60 + Math.random() * 80) * (intensity / 3);
        graphics.beginPath(); graphics.moveTo(fx, fy);
        let px = fx, py = fy;
        for (let seg = 0; seg < 4; seg++) {
          px += Math.cos(a) * (len / 4) + (Math.random() - 0.5) * 15;
          py += Math.sin(a) * (len / 4) + (Math.random() - 0.5) * 15;
          graphics.lineTo(px, py);
        }
        graphics.strokePath();
        crackLines.push(graphics);
      }
      this.time.delayedCall(1200, () => {
        crackLines.forEach(g => {
          this.tweens.add({ targets: g, alpha: 0, duration: 600, onComplete: () => g.destroy() });
        });
      });
    }

    // Check candle explosion
    this.checkCandleExplosion(fx);

    // Ultimate name
    this.showAnnouncement(ultName, 1500);

    // Color overlay
    const overlay = this.add.rectangle(400, 225, 800, 450, baseColor.int, type === 'silent' ? 0.1 : 0.25).setDepth(24);
    this.tweens.add({
      targets: overlay, alpha: 0, duration: 1800, ease: 'Sine.easeOut',
      onComplete: () => { overlay.destroy(); this.ultimateVFXActive = false; },
    });
  }

  endRound(message) {
    this.roundOver = true;
    this.player.stop();
    this.opponent.stop();
    if (this.shakeDetector) this.shakeDetector.stop();

    const isWin = message.includes('WIN');
    if (isWin) {
      const duration = this.time.now - this.fightStartTime;
      recordWin(this.playerName, duration);
    }

    this.showAnnouncement(message, 2000, () => {
      showLeaderboard(this, 400, 310);

      // Play Again button — above leaderboard
      const btnBg = this.add.rectangle(400, 270, 200, 36, 0x27ae60, 0.95)
        .setStrokeStyle(2, 0x2ecc71)
        .setDepth(50);
      const btnText = this.add.text(400, 270, '▶  PLAY AGAIN', {
        fontSize: '14px', fontFamily: 'monospace', color: '#fff', fontStyle: 'bold',
      }).setOrigin(0.5).setDepth(50);
      this.tweens.add({ targets: [btnBg, btnText], alpha: 0.5, duration: 800, yoyo: true, repeat: -1 });

      // Full-screen invisible clickable overlay — tap ANYWHERE to go back
      const overlay = this.add.rectangle(400, 225, 800, 450, 0x000000, 0.001)
        .setInteractive({ useHandCursor: true })
        .setDepth(45);
      overlay.on('pointerdown', () => this.scene.start('CharacterSelectScene'));
      this.input.keyboard.once('keydown', () => this.scene.start('CharacterSelectScene'));
    });
  }

  showAnnouncement(text, duration, onComplete) {
    if (this._activeAnnouncement) {
      this._activeAnnouncement.destroy();
      this._activeAnnouncement = null;
    }
    const ann = this.add.text(400, 200, text, {
      fontSize: '48px', fontFamily: 'monospace', color: '#f1c40f',
      fontStyle: 'bold', stroke: '#000000', strokeThickness: 6,
    }).setOrigin(0.5).setDepth(50).setScale(0.1);
    this._activeAnnouncement = ann;

    this.tweens.add({
      targets: ann, scale: 1, duration: 300, ease: 'Back.easeOut',
      onComplete: () => {
        this.time.delayedCall(duration, () => {
          this.tweens.add({
            targets: ann, alpha: 0, duration: 300,
            onComplete: () => {
              ann.destroy();
              if (this._activeAnnouncement === ann) this._activeAnnouncement = null;
              if (onComplete) onComplete();
            },
          });
        });
      },
    });
  }

  // ── DEBUFF VISUALS ──

  showBlindOverlay(target) {
    // If player is blinded, show toxic green overlay on screen
    const isPlayerBlinded = target === this.player;
    if (!isPlayerBlinded) return; // Only show overlay when player is affected

    if (this._blindOverlay) this._blindOverlay.destroy();
    this._blindOverlay = this.add.rectangle(400, 225, 800, 450, 0x44CC00, 0.55)
      .setDepth(22);

    // Add "stink lines" floating across
    for (let i = 0; i < 8; i++) {
      const stink = this.add.text(
        Math.random() * 800, 100 + Math.random() * 300,
        '~', { fontSize: '24px', color: '#88FF44' }
      ).setDepth(23).setAlpha(0.6);
      this.tweens.add({
        targets: stink,
        x: stink.x + (Math.random() - 0.5) * 200,
        y: stink.y - 50 - Math.random() * 50,
        alpha: 0, duration: 2500,
        onComplete: () => stink.destroy(),
      });
    }
  }

  clearBlindOverlay(target) {
    if (target === this.player && this._blindOverlay) {
      this.tweens.add({
        targets: this._blindOverlay, alpha: 0, duration: 500,
        onComplete: () => { this._blindOverlay.destroy(); this._blindOverlay = null; },
      });
    }
  }

  showDebuffText(target, text) {
    const x = target.sprite.x;
    const y = target.sprite.y - target.sprite.height - 10;
    const colors = {
      'SLOWED!': '#8888FF', 'BLINDED!': '#44CC00',
      'REVERSED!': '#FF88FF', 'LAUNCHED!': '#FF8800',
    };
    const label = this.add.text(x, y, text, {
      fontSize: '14px', fontFamily: 'monospace',
      color: colors[text] || '#fff', fontStyle: 'bold',
      stroke: '#000', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(30);

    this.tweens.add({
      targets: label, y: y - 40, alpha: 0, duration: 1500,
      ease: 'Quad.easeOut', onComplete: () => label.destroy(),
    });
  }

  // ── EXPLODING CANDLE ──

  spawnCandle() {
    // Place a candle at a random position on the ground
    const cx = 250 + Math.random() * 300; // middle area of stage
    const cy = 420; // ground level

    // Draw candle texture if not exists
    if (!this.textures.exists('candle')) {
      const tex = this.textures.createCanvas('candle', 16, 32);
      const ctx = tex.getContext();
      // Wax body
      ctx.fillStyle = '#EECC88';
      ctx.fillRect(4, 10, 8, 20);
      // Wick
      ctx.fillStyle = '#333';
      ctx.fillRect(7, 6, 2, 6);
      // Flame
      ctx.fillStyle = '#FF8800';
      ctx.beginPath();
      ctx.ellipse(8, 5, 3, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFCC00';
      ctx.beginPath();
      ctx.ellipse(8, 5, 2, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      // White hot center
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(7, 4, 2, 2);
      tex.refresh();
    }

    this.candle = this.add.image(cx, cy, 'candle').setOrigin(0.5, 1).setDepth(3);

    // Flickering flame glow
    this.candleGlow = this.add.circle(cx, cy - 28, 8, 0xFF8800, 0.3).setDepth(2);
    this.tweens.add({
      targets: this.candleGlow,
      alpha: { from: 0.15, to: 0.4 },
      scaleX: { from: 0.8, to: 1.3 },
      scaleY: { from: 0.9, to: 1.2 },
      duration: 300 + Math.random() * 200,
      yoyo: true, repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.candleAlive = true;
  }

  checkCandleExplosion(ultimateX) {
    if (!this.candleAlive || !this.candle) return;

    const dist = Math.abs(ultimateX - this.candle.x);
    if (dist > 250) return; // Out of range

    this.candleAlive = false;

    // BOOM! The candle explodes
    const cx = this.candle.x;
    const cy = this.candle.y - 16;

    // Remove candle
    this.candle.destroy();
    if (this.candleGlow) this.candleGlow.destroy();

    // Explosion VFX
    this.cameras.main.shake(500, 0.03);
    this.cameras.main.flash(200, 255, 200, 0);

    // Fire burst
    for (let i = 0; i < 20; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 40 + Math.random() * 100;
      const colors = [0xFF6600, 0xFFAA00, 0xFF4400, 0xFFDD00];
      const color = colors[Math.floor(Math.random() * colors.length)];
      const size = 4 + Math.random() * 8;
      const flame = this.add.circle(cx, cy, size, color, 0.9).setDepth(15);
      this.tweens.add({
        targets: flame,
        x: cx + Math.cos(angle) * speed,
        y: cy + Math.sin(angle) * speed - 30,
        alpha: 0, scale: 0.3,
        duration: 400 + Math.random() * 400,
        ease: 'Quad.easeOut',
        onComplete: () => flame.destroy(),
      });
    }

    // Candle explosion ring
    const ring = this.add.circle(cx, cy, 5, 0xFF8800, 0.8).setDepth(15);
    ring.setStrokeStyle(3, 0xFFCC00);
    this.tweens.add({
      targets: ring, radius: 120, alpha: 0, duration: 600, ease: 'Expo.easeOut',
      onUpdate: () => ring.setRadius(ring.radius),
      onComplete: () => ring.destroy(),
    });

    // Show announcement
    this.showDebuffText({ sprite: { x: cx, y: cy, height: 0 } }, '🕯️ CANDLE BOOM!');

    // Deal damage to anyone near the candle
    const blastRadius = 120;
    [this.player, this.opponent].forEach(fighter => {
      if (!fighter.isAlive) return;
      const d = Math.abs(fighter.sprite.x - cx);
      if (d < blastRadius) {
        const dmg = Math.floor(15 * (1 - d / blastRadius)); // 15 max, less at edges
        fighter.takeHit(dmg, fighter); // self-damage style
        fighter.sprite.body.setVelocityY(-250);
        const dir = fighter.sprite.x > cx ? 1 : -1;
        fighter.sprite.body.setVelocityX(dir * 200);
      }
    });

    // Respawn a new candle after a delay
    this.time.delayedCall(8000 + Math.random() * 5000, () => {
      if (!this.roundOver) this.spawnCandle();
    });
  }

  shutdown() {
    if (this.shakeDetector) this.shakeDetector.destroy();
  }
}
