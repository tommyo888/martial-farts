import Phaser from 'phaser';
import { playPunchHit, playKickHit, playWhiff, playKO } from '../audio/SoundManager.js';
import { BODY_CONFIGS } from '../rendering/CustomCharacterRenderer.js';
import { CHARACTER_ROSTER } from '../data/CharacterRoster.js';

const FART_METER_MAX = 100;
const FART_CHARGE_PER_SHAKE = 4;
const FART_CHARGE_PER_HIT_DEALT = 8;
const FART_CHARGE_PER_HIT_TAKEN = 5;
const HIT_STUN = 300;
const ATTACK_COOLDOWN = 400;

export class Fighter {
  constructor(scene, x, y, key, facingRight = true, bodyType = null, charKey = null) {
    this.scene = scene;
    this.key = key;
    this.charKey = charKey; // roster character key (e.g. 'boomba', 'grandma')
    this.facingRight = facingRight;
    this.isPlayer = false;

    // Load character-specific stats from roster
    const roster = charKey ? CHARACTER_ROSTER[charKey] : null;

    this.moveSpeed = roster?.speed || 160;
    this.jumpVelocity = roster?.jump || -420;
    this.punchDamage = roster?.punchDamage || 8;
    this.kickDamage = roster?.kickDamage || 12;
    this.ultimateDamage = roster?.ultimateDamage || 40;
    this.ultimateRange = roster?.ultimateRange || 400;
    this.punchRange = 60;
    this.kickRange = 70;

    this.maxHP = 100;
    this.hp = this.maxHP;
    this.state = 'idle';
    this.attackTimer = 0;
    this.hitTimer = 0;

    // Fart Meter
    this.fartMeter = 0;
    this.fartMeterMax = FART_METER_MAX;
    this.isUsingUltimate = false;
    this.ultimateTimer = 0;

    // Debuffs
    this.debuffs = {
      slow: { active: false, timer: 0, multiplier: 0.5 },
      blind: { active: false, timer: 0 },
      reverse: { active: false, timer: 0 },
    };
    this._baseSpeed = this.moveSpeed;

    // Create sprite
    this.sprite = scene.physics.add.sprite(x, y, `${key}_idle`);
    this.sprite.setOrigin(0.5, 1);
    this.sprite.setCollideWorldBounds(true);

    // Physics body sized to match character
    let bodyW, bodyH;
    if (roster) {
      bodyW = Math.floor(roster.size[0] * 0.75);
      bodyH = Math.floor(roster.size[1] * 0.85);
    } else if (bodyType && BODY_CONFIGS[bodyType]) {
      const cfg = BODY_CONFIGS[bodyType];
      bodyW = Math.floor(cfg.w * 0.75);
      bodyH = Math.floor(cfg.h * 0.85);
    } else {
      bodyW = 36; bodyH = 60;
    }
    this.sprite.body.setSize(bodyW, bodyH);
    this.sprite.body.setOffset(
      (this.sprite.width - bodyW) / 2,
      this.sprite.height - bodyH
    );

    if (!facingRight) {
      this.sprite.setFlipX(true);
    }
  }

  update(time, delta) {
    if (this.attackTimer > 0) {
      this.attackTimer -= delta;
      if (this.attackTimer <= 0) {
        this.attackTimer = 0;
        if (this.state === 'attacking') this.state = 'idle';
      }
    }

    if (this.hitTimer > 0) {
      this.hitTimer -= delta;
      if (this.hitTimer <= 0) {
        this.hitTimer = 0;
        if (this.state === 'hit') this.state = 'idle';
      }
    }

    if (this.ultimateTimer > 0) {
      this.ultimateTimer -= delta;
      if (this.ultimateTimer <= 0) {
        this.ultimateTimer = 0;
        this.isUsingUltimate = false;
        if (this.state === 'ultimate') this.state = 'idle';
      }
    }

    // Debuff timers
    for (const [key, debuff] of Object.entries(this.debuffs)) {
      if (debuff.active) {
        debuff.timer -= delta;
        if (debuff.timer <= 0) {
          debuff.active = false;
          debuff.timer = 0;
          if (key === 'slow') this.moveSpeed = this._baseSpeed;
          if (key === 'blind' && this.scene.clearBlindOverlay) {
            this.scene.clearBlindOverlay(this);
          }
        }
      }
    }

    // Slow debuff tint
    if (this.debuffs.slow.active) {
      this.sprite.setTint(0x8888ff);
    } else if (this.debuffs.reverse.active) {
      this.sprite.setTint(0xff88ff);
    } else {
      this.sprite.clearTint();
    }

    // Landing dust + squash
    if (this.sprite.body.onFloor() && !this._wasOnFloor && this.sprite.body.velocity.y >= 0) {
      if (this.scene.spawnDust) this.scene.spawnDust(this.sprite.x, this.sprite.y);
      this.squashStretch(1.2, 0.8, 80, () => this.squashStretch(1, 1, 100));
    }
    this._wasOnFloor = this.sprite.body.onFloor();

    this.updateTexture();
    this.sprite.setFlipX(!this.facingRight);
  }

  updateTexture() {
    let texKey;
    switch (this.state) {
      case 'attacking':
        texKey = this._lastAttack === 'kick' ? `${this.key}_kick` : `${this.key}_punch`;
        break;
      case 'hit':
      case 'ko':
        texKey = `${this.key}_hit`;
        break;
      case 'blocking':
        texKey = `${this.key}_block`;
        break;
      case 'ultimate':
        texKey = this.scene.textures.exists(`${this.key}_ultimate`)
          ? `${this.key}_ultimate`
          : `${this.key}_idle`;
        break;
      default:
        texKey = `${this.key}_idle`;
    }
    if (this.sprite.texture.key !== texKey) {
      this.sprite.setTexture(texKey);
    }
  }

  moveLeft() {
    if (this.state === 'hit' || this.state === 'ko' || this.state === 'ultimate') return;
    const dir = this.debuffs.reverse.active ? 1 : -1;
    this.sprite.body.setVelocityX(dir * this.moveSpeed);
  }

  moveRight() {
    if (this.state === 'hit' || this.state === 'ko' || this.state === 'ultimate') return;
    const dir = this.debuffs.reverse.active ? -1 : 1;
    this.sprite.body.setVelocityX(dir * this.moveSpeed);
  }

  stop() {
    if (this.state === 'hit' || this.state === 'ko' || this.state === 'ultimate') return;
    this.sprite.body.setVelocityX(0);
  }

  jump() {
    if (this.state === 'hit' || this.state === 'ko' || this.state === 'ultimate') return;
    if (this.sprite.body.onFloor()) {
      this.sprite.body.setVelocityY(this.jumpVelocity);
      this.squashStretch(1.2, 0.75, 60, () => this.squashStretch(0.85, 1.15, 150));
    }
  }

  punch(target) {
    if (this.state === 'hit' || this.state === 'ko' || this.state === 'ultimate') return false;
    if (this.attackTimer > 0) return false;
    this.state = 'attacking';
    this._lastAttack = 'punch';
    this.attackTimer = ATTACK_COOLDOWN;
    this.squashStretch(0.8, 1.15, 80, () => this.squashStretch(1.2, 0.85, 120));
    const hit = this.tryHit(target, this.punchRange, this.punchDamage);
    if (hit) { playPunchHit(); } else { playWhiff(); }
    return hit;
  }

  kick(target) {
    if (this.state === 'hit' || this.state === 'ko' || this.state === 'ultimate') return false;
    if (this.attackTimer > 0) return false;
    this.state = 'attacking';
    this._lastAttack = 'kick';
    this.attackTimer = ATTACK_COOLDOWN;
    this.squashStretch(1.1, 0.85, 80, () => this.squashStretch(0.85, 1.2, 120));
    const hit = this.tryHit(target, this.kickRange, this.kickDamage);
    if (hit) { playKickHit(); } else { playWhiff(); }
    return hit;
  }

  tryHit(target, range, damage) {
    const dist = Math.abs(this.sprite.x - target.sprite.x);
    if (dist <= range) {
      target.takeHit(damage, this);
      this.chargeFartMeter(FART_CHARGE_PER_HIT_DEALT);
      return true;
    }
    return false;
  }

  chargeFartMeter(amount) {
    if (this.state === 'ko' || this.isUsingUltimate) return;
    this.fartMeter = Math.min(this.fartMeterMax, this.fartMeter + amount);
  }

  chargeFartFromShake() {
    this.chargeFartMeter(FART_CHARGE_PER_SHAKE);
  }

  get isFartReady() {
    return this.fartMeter >= this.fartMeterMax;
  }

  activateUltimate(target) {
    if (!this.isFartReady || this.state === 'ko' || this.isUsingUltimate) return false;

    this.fartMeter = 0;
    this.isUsingUltimate = true;
    this.ultimateTimer = 2500;
    this.state = 'ultimate';
    this.sprite.body.setVelocityX(0);

    const dist = Math.abs(this.sprite.x - target.sprite.x);
    const roster = this.charKey ? CHARACTER_ROSTER[this.charKey] : null;
    const fartType = roster?.fartType || 'classic';

    if (dist <= this.ultimateRange) {
      this.scene.time.delayedCall(800, () => {
        if (target.isAlive) {
          target.takeHit(this.ultimateDamage, this);
          const dir = target.sprite.x > this.sprite.x ? 1 : -1;
          target.sprite.body.setVelocityX(dir * 350);
          target.sprite.body.setVelocityY(-300);

          // Apply fart-type-specific debuff
          switch (fartType) {
            case 'silent':
              target.applyDebuff('slow', 3000);
              break;
            case 'toxic':
              target.applyDebuff('blind', 2500);
              if (this.scene.showBlindOverlay) this.scene.showBlindOverlay(target);
              break;
            case 'sparkle':
              target.applyDebuff('reverse', 3000);
              break;
            case 'explosive':
              target.applyDebuff('launch', 0);
              break;
          }

          // Show debuff announcement
          if (this.scene.showDebuffText) {
            const debuffNames = {
              silent: 'SLOWED!', toxic: 'BLINDED!',
              sparkle: 'REVERSED!', explosive: 'LAUNCHED!',
            };
            if (debuffNames[fartType]) {
              this.scene.showDebuffText(target, debuffNames[fartType]);
            }
          }
        }
      });
    }

    return true;
  }

  takeHit(damage, attacker) {
    if (this.state === 'ko') return;

    if (this.state === 'blocking') {
      damage = Math.floor(damage * 0.2);
    }

    this.hp = Math.max(0, this.hp - damage);
    this.state = 'hit';
    this.hitTimer = HIT_STUN;
    this.chargeFartMeter(FART_CHARGE_PER_HIT_TAKEN);

    const dir = this.sprite.x < attacker.sprite.x ? -1 : 1;
    this.sprite.body.setVelocityX(dir * 200);
    this.sprite.body.setVelocityY(-100);

    const shakeIntensity = damage >= 20 ? 0.02 : damage >= 10 ? 0.012 : 0.006;
    this.scene.cameras.main.shake(100 + damage * 3, shakeIntensity);

    const sparkX = (this.sprite.x + attacker.sprite.x) / 2;
    const sparkY = this.sprite.y - this.sprite.height / 2;
    if (this.scene.spawnHitSparks) this.scene.spawnHitSparks(sparkX, sparkY);

    this.scene.tweens.add({
      targets: this.sprite, alpha: 0.5, duration: 50, yoyo: true, repeat: 2,
    });
    this.squashStretch(1.25, 0.8, 80, () => this.squashStretch(1, 1, 120));

    if (this.hp <= 0) this.ko();
  }

  ko() {
    this.state = 'ko';
    this.sprite.body.setVelocityX(0);
    playKO();
    this.scene.tweens.add({
      targets: this.sprite,
      angle: this.facingRight ? 90 : -90,
      duration: 500,
      ease: 'Bounce.easeOut',
    });
  }

  squashStretch(scaleX, scaleY, duration, onComplete) {
    if (this._squashTween) this._squashTween.stop();
    this._squashTween = this.scene.tweens.add({
      targets: this.sprite, scaleX, scaleY, duration, ease: 'Quad.easeOut',
      onComplete: () => { this._squashTween = null; if (onComplete) onComplete(); },
    });
  }

  applyDebuff(type, duration) {
    if (this.state === 'ko') return;
    switch (type) {
      case 'slow':
        this.debuffs.slow.active = true;
        this.debuffs.slow.timer = duration;
        this.moveSpeed = this._baseSpeed * this.debuffs.slow.multiplier;
        break;
      case 'blind':
        this.debuffs.blind.active = true;
        this.debuffs.blind.timer = duration;
        break;
      case 'reverse':
        this.debuffs.reverse.active = true;
        this.debuffs.reverse.timer = duration;
        break;
      case 'launch':
        this.sprite.body.setVelocityY(-500);
        this.sprite.body.setVelocityX((Math.random() - 0.5) * 300);
        break;
    }
  }

  faceTarget(target) {
    this.facingRight = target.sprite.x > this.sprite.x;
  }

  get x() { return this.sprite.x; }
  get y() { return this.sprite.y; }
  get isAlive() { return this.hp > 0; }
  get isOnGround() { return this.sprite.body.onFloor(); }
}
