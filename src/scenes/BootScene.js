import Phaser from 'phaser';
import { generateCustomSprites } from '../rendering/CustomCharacterRenderer.js';
import { polishSprite } from '../rendering/SpriteUtils.js';
import { CHARACTER_ROSTER, ROSTER_ORDER } from '../data/CharacterRoster.js';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  init(data) {
    this.customCharacter = data?.customCharacter || null;
    this.selectedCharacter = data?.selectedCharacter || null;
  }

  create() {
    // If there's a custom character, generate their sprites
    if (this.customCharacter) {
      generateCustomSprites(this, this.customCharacter.traits, 'custom');
    }

    // Create sprites for the selected roster character (or default Boomba)
    const playerKey = this.selectedCharacter || 'boomba';
    this.createRosterSprites(playerKey);

    // Pick a random opponent from the roster (different from player)
    const opponentPool = ROSTER_ORDER.filter(k => k !== playerKey);
    const opponentKey = opponentPool[Math.floor(Math.random() * opponentPool.length)];
    this.opponentCharKey = opponentKey;

    // Create opponent sprites with 'opp_' prefix so textures don't collide
    this.createRosterSprites(opponentKey, 'opp_' + opponentKey);

    this.createGroundTexture();
    this.createBackgroundTexture();
    this.createParticleTextures();

    this.scene.start('FightScene', {
      customCharacter: this.customCharacter,
      selectedCharacter: this.selectedCharacter,
      opponentCharKey: this.opponentCharKey,
    });
  }

  // ── Create sprites for any roster character ──
  // textureKey lets us create duplicate sprites with different keys (for opponent)
  createRosterSprites(charKey, textureKey = null) {
    const key = textureKey || charKey;
    switch (charKey) {
      case 'boomba': this.createBoombaSprites(key); break;
      case 'grandma': this.createGrandmaSprites(key); break;
      case 'gymbro': this.createGymBroSprites(key); break;
      case 'queen': this.createQueenSprites(key); break;
      case 'fairy': this.createFairySprites(key); break;
      default: this.createBoombaSprites(key); break;
    }
  }

  // ── BOOMBA — Big, chunky brawler. Red gi, dark skin, wide stance ──
  createBoombaSprites(key = 'boomba') {
    const W = 72, H = 88;

    const drawBoomba = (ctx, w, h, opts = {}) => {
      const { punchArm, kickLeg, isHit, isBlock, isSatisfied } = opts;
      const skin = isHit ? '#ffffff' : '#D4A574';
      const gi = isHit ? '#ffcccc' : '#c0392b';
      const giDark = isHit ? '#ff9999' : '#962d22';
      const pants = isHit ? '#ccccaa' : '#6B6B3C';
      const belt = '#8B6914';
      const shoe = '#5C3A1E';
      const cx = w / 2;

      // NECK
      ctx.fillStyle = skin;
      ctx.fillRect(cx - 8, 24, 16, 8);
      // HEAD
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.ellipse(cx, 15, 14, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      // Hair (spiky blonde)
      const hairColor = isHit ? '#dddddd' : '#E8C840';
      ctx.fillStyle = hairColor;
      ctx.fillRect(cx - 13, 2, 26, 8);
      for (let i = 0; i < 5; i++) {
        const sx = cx - 12 + i * 6;
        const spikeH = (i % 2 === 0) ? 10 : 7;
        ctx.beginPath();
        ctx.moveTo(sx, 4);
        ctx.lineTo(sx + 3, -spikeH + 2);
        ctx.lineTo(sx + 6, 4);
        ctx.fill();
      }
      // Eyebrows
      ctx.fillStyle = isHit ? '#cccccc' : '#C4A830';
      if (isSatisfied) {
        ctx.fillRect(cx - 10, 10, 8, 2);
        ctx.fillRect(cx + 2, 10, 8, 2);
      } else {
        ctx.fillRect(cx - 10, 12, 8, 3);
        ctx.fillRect(cx + 2, 12, 8, 3);
      }
      // Eyes
      if (isSatisfied) {
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 2;
        [-5, 5].forEach(ox => {
          ctx.beginPath();
          ctx.arc(cx + ox, 19, 4, Math.PI * 0.2, Math.PI * 0.8);
          ctx.stroke();
        });
      } else if (!isHit) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx - 9, 16, 7, 6);
        ctx.fillRect(cx + 2, 16, 7, 6);
        ctx.fillStyle = '#000000';
        ctx.fillRect(cx - 7, 17, 4, 4);
        ctx.fillRect(cx + 4, 17, 4, 4);
      } else {
        ctx.strokeStyle = '#cc0000';
        ctx.lineWidth = 2;
        [-5, 5].forEach(ox => {
          ctx.beginPath();
          ctx.moveTo(cx + ox - 3, 16);
          ctx.lineTo(cx + ox + 3, 22);
          ctx.moveTo(cx + ox + 3, 16);
          ctx.lineTo(cx + ox - 3, 22);
          ctx.stroke();
        });
      }
      // Mouth
      if (isSatisfied) {
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.arc(cx, 25, 6, 0, Math.PI);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx - 4, 25, 8, 3);
      } else if (!isHit) {
        ctx.fillStyle = '#000000';
        ctx.fillRect(cx - 4, 25, 8, 3);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx - 3, 25, 2, 2);
        ctx.fillRect(cx + 1, 25, 2, 2);
      }

      // TORSO
      ctx.fillStyle = gi;
      ctx.fillRect(cx - 22, 30, 44, 28);
      ctx.beginPath();
      ctx.ellipse(cx - 20, 34, 6, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx + 20, 34, 6, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = giDark;
      ctx.beginPath();
      ctx.moveTo(cx, 30);
      ctx.lineTo(cx - 10, 44);
      ctx.lineTo(cx, 50);
      ctx.lineTo(cx + 10, 44);
      ctx.closePath();
      ctx.fill();
      // Belt
      ctx.fillStyle = belt;
      ctx.fillRect(cx - 22, 56, 44, 5);
      ctx.fillStyle = '#d4ac0d';
      ctx.fillRect(cx - 5, 55, 10, 7);
      ctx.fillStyle = '#c0a020';
      ctx.fillRect(cx - 18, 57, 3, 2);
      ctx.fillRect(cx - 12, 57, 3, 2);
      ctx.fillRect(cx + 10, 57, 3, 2);
      ctx.fillRect(cx + 16, 57, 3, 2);

      // ARMS
      const wristband = isHit ? '#666' : '#3a3a3a';
      ctx.fillStyle = skin;
      if (isBlock) {
        ctx.fillRect(cx - 18, 36, 36, 10);
        ctx.fillRect(cx - 16, 46, 32, 8);
      } else if (punchArm) {
        ctx.fillRect(cx + 22, 36, 30, 9);
        ctx.fillStyle = wristband;
        ctx.fillRect(cx + 40, 35, 6, 11);
        ctx.fillStyle = isHit ? '#ffffff' : '#C49A6C';
        ctx.fillRect(cx + 46, 33, 14, 15);
        ctx.fillStyle = skin;
        ctx.fillRect(cx - 30, 34, 9, 22);
        ctx.fillStyle = wristband;
        ctx.fillRect(cx - 30, 48, 9, 5);
        ctx.fillStyle = isHit ? '#ffffff' : '#C49A6C';
        ctx.fillRect(cx - 31, 54, 11, 9);
      } else {
        ctx.fillRect(cx - 30, 34, 9, 22);
        ctx.fillRect(cx + 21, 34, 9, 22);
        ctx.fillStyle = wristband;
        ctx.fillRect(cx - 30, 48, 9, 5);
        ctx.fillRect(cx + 21, 48, 9, 5);
        ctx.fillStyle = '#d4ac0d';
        ctx.fillRect(cx - 28, 49, 2, 2);
        ctx.fillRect(cx - 24, 49, 2, 2);
        ctx.fillRect(cx + 23, 49, 2, 2);
        ctx.fillRect(cx + 27, 49, 2, 2);
        ctx.fillStyle = isHit ? '#ffffff' : '#C49A6C';
        ctx.fillRect(cx - 31, 54, 11, 9);
        ctx.fillRect(cx + 20, 54, 11, 9);
      }

      // LEGS
      ctx.fillStyle = pants;
      if (kickLeg) {
        ctx.fillRect(cx - 14, 61, 14, 20);
        ctx.fillRect(cx + 4, 66, 34, 10);
        ctx.fillStyle = shoe;
        ctx.fillRect(cx - 16, 79, 16, 8);
        ctx.fillRect(cx + 30, 64, 14, 14);
      } else {
        ctx.fillRect(cx - 18, 61, 14, 20);
        ctx.fillRect(cx + 4, 61, 14, 20);
        ctx.fillStyle = isHit ? '#bbbb99' : '#555530';
        ctx.fillRect(cx - 16, 65, 4, 4);
        ctx.fillRect(cx - 12, 72, 5, 3);
        ctx.fillRect(cx + 6, 67, 4, 4);
        ctx.fillRect(cx + 10, 74, 5, 3);
        ctx.fillStyle = shoe;
        ctx.fillRect(cx - 20, 79, 16, 8);
        ctx.fillRect(cx + 3, 79, 16, 8);
        ctx.fillStyle = isHit ? '#888' : '#3D2010';
        ctx.fillRect(cx - 20, 78, 16, 3);
        ctx.fillRect(cx + 3, 78, 16, 3);
      }
    };

    const makeTex = (name, tw, th, opts) => {
      const tex = this.textures.createCanvas(name, tw, th);
      const ctx = tex.getContext();
      drawBoomba(ctx, tw, th, opts);
      polishSprite(ctx, tw, th);
      tex.refresh();
    };

    makeTex(`${key}_idle`, W, H, {});
    makeTex(`${key}_punch`, W + 20, H, { punchArm: true });
    makeTex(`${key}_kick`, W + 20, H, { kickLeg: true });
    makeTex(`${key}_hit`, W, H, { isHit: true });
    makeTex(`${key}_block`, W, H, { isBlock: true });
    makeTex(`${key}_ultimate`, W, H, { isSatisfied: true });
  }

  // ── GRANDMA — Tiny old woman, deceptively fast, silent but deadly ──
  createGrandmaSprites(key = 'grandma') {
    const W = 40, H = 54;

    const drawGrandma = (ctx, w, h, opts = {}) => {
      const { punchArm, kickLeg, isHit, isBlock, isSatisfied } = opts;
      const skin = isHit ? '#ffffff' : '#F0D0B0';
      const dress = isHit ? '#ccaadd' : '#8844AA';
      const dressDark = isHit ? '#aa88cc' : '#663388';
      const shawl = isHit ? '#ddbbee' : '#9955BB';
      const shoe = '#333333';
      const hairColor = isHit ? '#eeeeee' : '#CCCCCC';
      const cx = w / 2;

      // HEAD (slightly hunched forward)
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.ellipse(cx + 1, 12, 8, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      // Hair bun on top
      ctx.fillStyle = hairColor;
      ctx.beginPath();
      ctx.arc(cx + 1, 3, 5, 0, Math.PI * 2);
      ctx.fill();
      // Hair sides
      ctx.fillRect(cx - 6, 6, 14, 4);

      // Glasses
      if (!isHit) {
        ctx.strokeStyle = '#888888';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(cx - 3, 12, 3, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(cx + 5, 12, 3, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx, 12); ctx.lineTo(cx + 2, 12); ctx.stroke();
        // Temple arms
        ctx.beginPath(); ctx.moveTo(cx - 6, 11); ctx.lineTo(cx - 8, 10); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + 8, 11); ctx.lineTo(cx + 10, 10); ctx.stroke();
      }

      // Eyes (behind glasses)
      if (isSatisfied) {
        ctx.fillStyle = '#000';
        ctx.fillRect(cx - 4, 12, 2, 1);
        ctx.fillRect(cx + 4, 12, 2, 1);
      } else if (!isHit) {
        ctx.fillStyle = '#000';
        ctx.fillRect(cx - 4, 11, 2, 2);
        ctx.fillRect(cx + 4, 11, 2, 2);
      } else {
        ctx.strokeStyle = '#cc0000';
        ctx.lineWidth = 1;
        [-3, 5].forEach(ox => {
          ctx.beginPath();
          ctx.moveTo(cx + ox - 1, 11);
          ctx.lineTo(cx + ox + 1, 13);
          ctx.moveTo(cx + ox + 1, 11);
          ctx.lineTo(cx + ox - 1, 13);
          ctx.stroke();
        });
      }

      // Mouth
      if (isSatisfied) {
        // Sweet smile
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx + 1, 17, 3, 0.1, Math.PI - 0.1);
        ctx.stroke();
      } else if (!isHit) {
        // Pursed lips
        ctx.fillStyle = '#AA6666';
        ctx.fillRect(cx - 1, 17, 4, 2);
      }

      // NECK (thin)
      ctx.fillStyle = skin;
      ctx.fillRect(cx - 2, 19, 6, 4);

      // SHAWL over shoulders
      ctx.fillStyle = shawl;
      ctx.fillRect(cx - 12, 22, 26, 5);
      // Shawl drape
      ctx.beginPath();
      ctx.moveTo(cx - 12, 22);
      ctx.lineTo(cx - 14, 30);
      ctx.lineTo(cx - 8, 30);
      ctx.lineTo(cx - 10, 22);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx + 12, 22);
      ctx.lineTo(cx + 14, 30);
      ctx.lineTo(cx + 8, 30);
      ctx.lineTo(cx + 10, 22);
      ctx.fill();

      // TORSO (dress)
      ctx.fillStyle = dress;
      ctx.fillRect(cx - 10, 26, 22, 14);
      // Floral dots on dress
      if (!isHit) {
        ctx.fillStyle = '#BB66CC';
        ctx.fillRect(cx - 6, 29, 2, 2);
        ctx.fillRect(cx + 4, 32, 2, 2);
        ctx.fillRect(cx - 2, 35, 2, 2);
        ctx.fillRect(cx + 7, 28, 2, 2);
      }

      // ARMS (thin)
      ctx.fillStyle = skin;
      if (isBlock) {
        ctx.fillRect(cx - 6, 26, 14, 5);
        ctx.fillRect(cx - 4, 31, 10, 4);
      } else if (punchArm) {
        // Punch — surprisingly quick!
        ctx.fillRect(cx + 10, 28, 18, 5);
        // Fist
        ctx.fillStyle = isHit ? '#ffffff' : '#E0C0A0';
        ctx.fillRect(cx + 26, 27, 6, 7);
        // Other arm with purse
        ctx.fillStyle = skin;
        ctx.fillRect(cx - 14, 26, 5, 12);
        // Purse
        ctx.fillStyle = isHit ? '#dddddd' : '#AA4444';
        ctx.fillRect(cx - 16, 36, 7, 5);
      } else {
        // Idle — one arm holds purse
        ctx.fillRect(cx - 14, 26, 5, 12);
        ctx.fillRect(cx + 10, 26, 5, 12);
        // Fists
        ctx.fillStyle = isHit ? '#ffffff' : '#E0C0A0';
        ctx.fillRect(cx - 15, 36, 7, 5);
        ctx.fillRect(cx + 9, 36, 7, 5);
        // Purse hanging
        ctx.fillStyle = isHit ? '#dddddd' : '#AA4444';
        ctx.fillRect(cx - 17, 38, 8, 5);
        ctx.fillRect(cx - 16, 36, 2, 3);
      }

      // SKIRT (long dress bottom)
      ctx.fillStyle = dress;
      ctx.fillRect(cx - 11, 40, 24, 8);
      ctx.fillStyle = dressDark;
      ctx.fillRect(cx - 11, 46, 24, 2);

      // LEGS/FEET
      if (kickLeg) {
        ctx.fillStyle = skin;
        ctx.fillRect(cx - 6, 48, 5, 4);
        ctx.fillRect(cx + 3, 46, 18, 4);
        ctx.fillStyle = shoe;
        ctx.fillRect(cx - 7, 50, 6, 3);
        ctx.fillRect(cx + 17, 45, 7, 6);
      } else {
        // Little shoes peeking out from dress
        ctx.fillStyle = shoe;
        ctx.fillRect(cx - 8, 48, 6, 4);
        ctx.fillRect(cx + 3, 48, 6, 4);
        // Stockings
        ctx.fillStyle = isHit ? '#eee' : '#D4B896';
        ctx.fillRect(cx - 6, 46, 4, 3);
        ctx.fillRect(cx + 4, 46, 4, 3);
      }
    };

    const makeTex = (name, tw, th, opts) => {
      const tex = this.textures.createCanvas(name, tw, th);
      const ctx = tex.getContext();
      drawGrandma(ctx, tw, th, opts);
      polishSprite(ctx, tw, th);
      tex.refresh();
    };

    makeTex(`${key}_idle`, W, H, {});
    makeTex(`${key}_punch`, W + 16, H, { punchArm: true });
    makeTex(`${key}_kick`, W + 16, H, { kickLeg: true });
    makeTex(`${key}_hit`, W, H, { isHit: true });
    makeTex(`${key}_block`, W, H, { isBlock: true });
    makeTex(`${key}_ultimate`, W, H, { isSatisfied: true });
  }

  // ── GYM BRO — Protein-obsessed, big muscles, toxic cloud ──
  createGymBroSprites(key = 'gymbro') {
    const W = 66, H = 86;

    const drawGymBro = (ctx, w, h, opts = {}) => {
      const { punchArm, kickLeg, isHit, isBlock, isSatisfied } = opts;
      const skin = isHit ? '#ffffff' : '#C68642';
      const tank = isHit ? '#eeeeee' : '#ffffff';
      const shorts = isHit ? '#aaddaa' : '#2ecc71';
      const shoe = isHit ? '#ddaaaa' : '#e74c3c';
      const headband = isHit ? '#ddaaaa' : '#e74c3c';
      const hairColor = isHit ? '#eeeeee' : '#F0D58C';
      const cx = w / 2;

      // NECK (thick, muscular)
      ctx.fillStyle = skin;
      ctx.fillRect(cx - 8, 22, 16, 8);
      // Neck veins
      if (!isHit) {
        ctx.strokeStyle = '#A06030';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx - 5, 23);
        ctx.lineTo(cx - 6, 28);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx + 5, 23);
        ctx.lineTo(cx + 6, 28);
        ctx.stroke();
      }

      // HEAD
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.ellipse(cx, 14, 11, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      // Buzz cut hair
      ctx.fillStyle = hairColor;
      ctx.fillRect(cx - 9, 3, 18, 6);
      ctx.beginPath();
      ctx.ellipse(cx, 5, 9, 4, 0, Math.PI, Math.PI * 2);
      ctx.fill();

      // Headband
      ctx.fillStyle = headband;
      ctx.fillRect(cx - 11, 7, 22, 4);
      // Headband tails
      ctx.fillRect(cx + 10, 8, 6, 2);
      ctx.fillRect(cx + 14, 10, 4, 2);

      // Eyes
      if (isSatisfied) {
        // Bro smirk eyes
        ctx.fillStyle = '#000';
        ctx.fillRect(cx - 6, 14, 4, 1);
        ctx.fillRect(cx + 2, 14, 4, 1);
      } else if (!isHit) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx - 7, 12, 5, 5);
        ctx.fillRect(cx + 2, 12, 5, 5);
        ctx.fillStyle = '#000000';
        ctx.fillRect(cx - 5, 13, 3, 3);
        ctx.fillRect(cx + 3, 13, 3, 3);
      } else {
        ctx.strokeStyle = '#cc0000';
        ctx.lineWidth = 2;
        [-4, 4].forEach(ox => {
          ctx.beginPath();
          ctx.moveTo(cx + ox - 2, 12);
          ctx.lineTo(cx + ox + 2, 17);
          ctx.moveTo(cx + ox + 2, 12);
          ctx.lineTo(cx + ox - 2, 17);
          ctx.stroke();
        });
      }

      // Mouth
      if (isSatisfied) {
        // Big cocky grin
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(cx, 22, 5, 0, Math.PI);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.fillRect(cx - 3, 22, 6, 2);
      } else if (!isHit) {
        // Cocky smirk
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx - 3, 21);
        ctx.quadraticCurveTo(cx + 2, 25, cx + 5, 21);
        ctx.stroke();
      }

      // TORSO — tank top on massive chest
      ctx.fillStyle = tank;
      ctx.fillRect(cx - 16, 28, 32, 24);
      // Tank top straps (showing shoulders)
      ctx.fillStyle = skin;
      ctx.fillRect(cx - 16, 28, 5, 6);
      ctx.fillRect(cx + 11, 28, 5, 6);
      // Tank top scoop neck
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.arc(cx, 30, 6, 0, Math.PI);
      ctx.fill();
      // Text on tank: "WHEY"
      if (!isHit) {
        ctx.fillStyle = '#e74c3c';
        ctx.font = '6px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('WHEY', cx, 44);
      }

      // ARMS (HUGE)
      ctx.fillStyle = skin;
      if (isBlock) {
        // Arms crossed
        ctx.fillRect(cx - 14, 32, 28, 8);
        ctx.fillRect(cx - 12, 40, 24, 6);
      } else if (punchArm) {
        // Massive punch
        ctx.fillRect(cx + 16, 32, 28, 10);
        // Big fist
        ctx.fillStyle = isHit ? '#ffffff' : '#B07030';
        ctx.fillRect(cx + 40, 30, 12, 14);
        // Other arm down
        ctx.fillStyle = skin;
        ctx.fillRect(cx - 24, 30, 9, 22);
        // Bicep bulge
        ctx.beginPath();
        ctx.ellipse(cx - 20, 34, 5, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = isHit ? '#ffffff' : '#B07030';
        ctx.fillRect(cx - 25, 50, 11, 8);
      } else {
        // Flexing stance — arms bent, biceps showing
        ctx.fillRect(cx - 24, 30, 9, 22);
        ctx.fillRect(cx + 15, 30, 9, 22);
        // Bicep bulges
        ctx.beginPath();
        ctx.ellipse(cx - 20, 34, 5, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(cx + 20, 34, 5, 7, 0, 0, Math.PI * 2);
        ctx.fill();
        // Fists
        ctx.fillStyle = isHit ? '#ffffff' : '#B07030';
        ctx.fillRect(cx - 25, 50, 11, 8);
        ctx.fillRect(cx + 14, 50, 11, 8);
      }

      // SHORTS
      ctx.fillStyle = shorts;
      if (kickLeg) {
        ctx.fillRect(cx - 12, 52, 12, 14);
        ctx.fillRect(cx + 2, 56, 28, 8);
        // Shoes
        ctx.fillStyle = shoe;
        ctx.fillRect(cx - 14, 64, 14, 6);
        ctx.fillRect(cx + 24, 54, 12, 12);
      } else {
        ctx.fillRect(cx - 14, 52, 12, 18);
        ctx.fillRect(cx + 2, 52, 12, 18);
        // Calves (visible below shorts)
        ctx.fillStyle = skin;
        ctx.fillRect(cx - 12, 64, 8, 10);
        ctx.fillRect(cx + 4, 64, 8, 10);
        // Sneakers
        ctx.fillStyle = shoe;
        ctx.fillRect(cx - 14, 72, 12, 8);
        ctx.fillRect(cx + 3, 72, 12, 8);
        // Shoe details
        ctx.fillStyle = '#fff';
        ctx.fillRect(cx - 13, 74, 3, 2);
        ctx.fillRect(cx + 4, 74, 3, 2);
      }

      // Shaker bottle (behind arm) in idle/ultimate
      if (!punchArm && !kickLeg && !isBlock) {
        ctx.fillStyle = isHit ? '#dddddd' : '#3498db';
        ctx.fillRect(cx + 20, 44, 5, 10);
        ctx.fillStyle = '#555';
        ctx.fillRect(cx + 20, 43, 5, 2);
        ctx.fillRect(cx + 21, 41, 3, 3);
      }
    };

    const makeTex = (name, tw, th, opts) => {
      const tex = this.textures.createCanvas(name, tw, th);
      const ctx = tex.getContext();
      drawGymBro(ctx, tw, th, opts);
      polishSprite(ctx, tw, th);
      tex.refresh();
    };

    makeTex(`${key}_idle`, W, H, {});
    makeTex(`${key}_punch`, W + 20, H, { punchArm: true });
    makeTex(`${key}_kick`, W + 20, H, { kickLeg: true });
    makeTex(`${key}_hit`, W, H, { isHit: true });
    makeTex(`${key}_block`, W, H, { isBlock: true });
    makeTex(`${key}_ultimate`, W, H, { isSatisfied: true });
  }

  // ── THE QUEEN — Prim royalty, mortified by her own farts ──
  createQueenSprites(key = 'queen') {
    const W = 50, H = 70;

    const drawQueen = (ctx, w, h, opts = {}) => {
      const { punchArm, kickLeg, isHit, isBlock, isSatisfied } = opts;
      const skin = isHit ? '#ffffff' : '#FDDCC8';
      const gown = isHit ? '#ccaadd' : '#7B2D8E';
      const gownDark = isHit ? '#aa88bb' : '#5A1A6E';
      const gold = '#FFD700';
      const shoe = '#FFD700';
      const hairColor = isHit ? '#dddddd' : '#5C3317';
      const cx = w / 2;

      // NECK
      ctx.fillStyle = skin;
      ctx.fillRect(cx - 4, 20, 8, 5);

      // HEAD
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.ellipse(cx, 13, 9, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // Hair — updo
      ctx.fillStyle = hairColor;
      ctx.beginPath();
      ctx.ellipse(cx, 5, 8, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(cx - 8, 6, 16, 4);
      // Hair curls on sides
      ctx.beginPath();
      ctx.arc(cx - 8, 12, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + 8, 12, 3, 0, Math.PI * 2);
      ctx.fill();

      // CROWN
      ctx.fillStyle = gold;
      ctx.fillRect(cx - 7, -1, 14, 5);
      // Crown points
      ctx.fillRect(cx - 7, -4, 3, 4);
      ctx.fillRect(cx - 1, -5, 3, 5);
      ctx.fillRect(cx + 5, -4, 3, 4);
      // Crown gems
      ctx.fillStyle = '#e74c3c';
      ctx.fillRect(cx - 1, -3, 2, 2);
      ctx.fillStyle = '#3498db';
      ctx.fillRect(cx - 6, -2, 2, 2);
      ctx.fillRect(cx + 5, -2, 2, 2);

      // Pearl necklace
      ctx.fillStyle = '#FFFFF0';
      for (let i = 0; i < 7; i++) {
        ctx.beginPath();
        ctx.arc(cx - 5 + i * 2, 23, 1.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Eyes
      if (isSatisfied) {
        // MORTIFIED expression — wide shocked eyes, O mouth
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx - 6, 10, 5, 5);
        ctx.fillRect(cx + 1, 10, 5, 5);
        ctx.fillStyle = '#000';
        ctx.fillRect(cx - 5, 11, 3, 3);
        ctx.fillRect(cx + 2, 11, 3, 3);
        // Blush
        ctx.fillStyle = 'rgba(255, 100, 100, 0.4)';
        ctx.fillRect(cx - 8, 15, 4, 3);
        ctx.fillRect(cx + 4, 15, 4, 3);
      } else if (!isHit) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx - 6, 11, 4, 4);
        ctx.fillRect(cx + 2, 11, 4, 4);
        ctx.fillStyle = '#2c3e50';
        ctx.fillRect(cx - 5, 12, 2, 3);
        ctx.fillRect(cx + 3, 12, 2, 3);
        // Eyelashes
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(cx - 6, 11); ctx.lineTo(cx - 7, 9); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + 5, 11); ctx.lineTo(cx + 7, 9); ctx.stroke();
      } else {
        ctx.strokeStyle = '#cc0000';
        ctx.lineWidth = 1;
        [-3, 3].forEach(ox => {
          ctx.beginPath();
          ctx.moveTo(cx + ox - 2, 11);
          ctx.lineTo(cx + ox + 2, 15);
          ctx.moveTo(cx + ox + 2, 11);
          ctx.lineTo(cx + ox - 2, 15);
          ctx.stroke();
        });
      }

      // Mouth
      if (isSatisfied) {
        // Small shocked "O" — mortified!
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(cx, 20, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#cc4466';
        ctx.beginPath();
        ctx.arc(cx, 20, 2, 0, Math.PI * 2);
        ctx.fill();
      } else if (!isHit) {
        // Prim, tight lips
        ctx.fillStyle = '#cc4466';
        ctx.fillRect(cx - 3, 19, 6, 2);
      }

      // TORSO — royal gown bodice
      ctx.fillStyle = gown;
      ctx.fillRect(cx - 12, 24, 24, 18);
      // Gold trim at neckline
      ctx.fillStyle = gold;
      ctx.fillRect(cx - 12, 24, 24, 2);
      // Gown detail — darker center panel
      ctx.fillStyle = gownDark;
      ctx.fillRect(cx - 4, 26, 8, 16);
      // Gold buttons
      ctx.fillStyle = gold;
      ctx.fillRect(cx - 1, 28, 2, 2);
      ctx.fillRect(cx - 1, 33, 2, 2);
      ctx.fillRect(cx - 1, 38, 2, 2);

      // ARMS (dainty)
      ctx.fillStyle = skin;
      if (isBlock) {
        ctx.fillRect(cx - 8, 28, 16, 5);
        ctx.fillRect(cx - 6, 33, 12, 4);
      } else if (punchArm) {
        // Royal slap!
        ctx.fillRect(cx + 12, 28, 16, 5);
        // Open hand (slap, not fist)
        ctx.fillStyle = isHit ? '#fff' : '#F0C0A0';
        ctx.fillRect(cx + 26, 26, 4, 8);
        ctx.fillRect(cx + 25, 26, 6, 2);
        // Other arm
        ctx.fillStyle = skin;
        ctx.fillRect(cx - 16, 26, 5, 14);
        // Gloved hand
        ctx.fillStyle = '#fff';
        ctx.fillRect(cx - 17, 38, 7, 5);
      } else {
        ctx.fillRect(cx - 16, 26, 5, 14);
        ctx.fillRect(cx + 11, 26, 5, 14);
        // White gloves
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx - 17, 38, 7, 5);
        ctx.fillRect(cx + 10, 38, 7, 5);
      }

      // SKIRT — flowing royal gown
      ctx.fillStyle = gown;
      ctx.beginPath();
      ctx.moveTo(cx - 12, 42);
      ctx.lineTo(cx - 18, 64);
      ctx.lineTo(cx + 18, 64);
      ctx.lineTo(cx + 12, 42);
      ctx.fill();
      // Gold trim at bottom
      ctx.fillStyle = gold;
      ctx.fillRect(cx - 18, 62, 36, 2);

      // LEGS/FEET
      if (kickLeg) {
        ctx.fillStyle = skin;
        ctx.fillRect(cx + 4, 58, 18, 4);
        ctx.fillStyle = shoe;
        ctx.fillRect(cx + 18, 57, 8, 6);
        // Standing leg shoe
        ctx.fillRect(cx - 8, 62, 7, 4);
      } else {
        // Dainty shoes peeking from gown
        ctx.fillStyle = shoe;
        ctx.fillRect(cx - 8, 64, 7, 4);
        ctx.fillRect(cx + 2, 64, 7, 4);
      }

      // Scepter (held in idle/block)
      if (!punchArm && !kickLeg) {
        ctx.fillStyle = gold;
        ctx.fillRect(cx + 14, 22, 2, 20);
        // Scepter orb
        ctx.fillStyle = '#e74c3c';
        ctx.beginPath();
        ctx.arc(cx + 15, 20, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = gold;
        ctx.fillRect(cx + 13, 20, 4, 1);
      }
    };

    const makeTex = (name, tw, th, opts) => {
      const tex = this.textures.createCanvas(name, tw, th);
      const ctx = tex.getContext();
      drawQueen(ctx, tw, th, opts);
      polishSprite(ctx, tw, th);
      tex.refresh();
    };

    makeTex(`${key}_idle`, W, H, {});
    makeTex(`${key}_punch`, W + 16, H, { punchArm: true });
    makeTex(`${key}_kick`, W + 16, H, { kickLeg: true });
    makeTex(`${key}_hit`, W, H, { isHit: true });
    makeTex(`${key}_block`, W, H, { isBlock: true });
    makeTex(`${key}_ultimate`, W, H, { isSatisfied: true });
  }

  // ── FART FAIRY — Magical, can fly higher, sparkle fart ──
  createFairySprites(key = 'fairy') {
    const W = 38, H = 52;

    const drawFairy = (ctx, w, h, opts = {}) => {
      const { punchArm, kickLeg, isHit, isBlock, isSatisfied } = opts;
      const skin = isHit ? '#ffffff' : '#FFE0D0';
      const dress = isHit ? '#ffccdd' : '#FF69B4';
      const dressDark = isHit ? '#dd99bb' : '#CC3388';
      const wingColor = isHit ? 'rgba(200,200,255,0.4)' : 'rgba(180,220,255,0.5)';
      const hairColor = isHit ? '#eeeeee' : '#FFD700';
      const shoe = isHit ? '#ffccdd' : '#FF69B4';
      const cx = w / 2;

      // WINGS (drawn first, behind body)
      ctx.fillStyle = wingColor;
      // Left upper wing
      ctx.beginPath();
      ctx.ellipse(cx - 12, 22, 7, 12, -0.3, 0, Math.PI * 2);
      ctx.fill();
      // Right upper wing
      ctx.beginPath();
      ctx.ellipse(cx + 12, 22, 7, 12, 0.3, 0, Math.PI * 2);
      ctx.fill();
      // Left lower wing (smaller)
      ctx.beginPath();
      ctx.ellipse(cx - 10, 32, 5, 8, -0.2, 0, Math.PI * 2);
      ctx.fill();
      // Right lower wing
      ctx.beginPath();
      ctx.ellipse(cx + 10, 32, 5, 8, 0.2, 0, Math.PI * 2);
      ctx.fill();
      // Wing sparkle dots
      if (!isHit) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(cx - 14, 18, 2, 2);
        ctx.fillRect(cx - 10, 26, 1, 1);
        ctx.fillRect(cx + 12, 18, 2, 2);
        ctx.fillRect(cx + 9, 26, 1, 1);
        ctx.fillRect(cx - 8, 30, 1, 1);
        ctx.fillRect(cx + 7, 30, 1, 1);
      }

      // HEAD
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.ellipse(cx, 10, 7, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      // Long golden hair
      ctx.fillStyle = hairColor;
      ctx.fillRect(cx - 7, 4, 14, 5);
      // Hair flowing down sides
      ctx.fillRect(cx - 8, 8, 4, 16);
      ctx.fillRect(cx + 4, 8, 4, 16);
      // Hair rounded bottoms
      ctx.beginPath();
      ctx.arc(cx - 6, 24, 2, 0, Math.PI);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + 6, 24, 2, 0, Math.PI);
      ctx.fill();

      // TIARA
      ctx.fillStyle = '#FFD700';
      ctx.fillRect(cx - 5, 2, 10, 2);
      // Tiara gem
      ctx.fillStyle = '#FF69B4';
      ctx.fillRect(cx - 1, 0, 2, 3);
      ctx.fillStyle = '#FFD700';
      ctx.fillRect(cx - 3, 1, 2, 2);
      ctx.fillRect(cx + 1, 1, 2, 2);

      // Eyes (big, cute anime-style)
      if (isSatisfied) {
        // Happy sparkle eyes
        ctx.fillStyle = '#FF69B4';
        ctx.beginPath(); ctx.arc(cx - 3, 10, 2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(cx + 3, 10, 2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.fillRect(cx - 4, 9, 1, 1);
        ctx.fillRect(cx + 2, 9, 1, 1);
      } else if (!isHit) {
        ctx.fillStyle = '#88CCFF';
        ctx.fillRect(cx - 5, 8, 3, 4);
        ctx.fillRect(cx + 2, 8, 3, 4);
        ctx.fillStyle = '#000';
        ctx.fillRect(cx - 4, 9, 2, 2);
        ctx.fillRect(cx + 3, 9, 2, 2);
        // Eye shine
        ctx.fillStyle = '#fff';
        ctx.fillRect(cx - 4, 8, 1, 1);
        ctx.fillRect(cx + 3, 8, 1, 1);
      } else {
        ctx.strokeStyle = '#cc0000';
        ctx.lineWidth = 1;
        [-3, 3].forEach(ox => {
          ctx.beginPath();
          ctx.moveTo(cx + ox - 1, 8);
          ctx.lineTo(cx + ox + 1, 12);
          ctx.moveTo(cx + ox + 1, 8);
          ctx.lineTo(cx + ox - 1, 12);
          ctx.stroke();
        });
      }

      // Rosy cheeks
      if (!isHit) {
        ctx.fillStyle = 'rgba(255, 150, 150, 0.4)';
        ctx.fillRect(cx - 6, 12, 3, 2);
        ctx.fillRect(cx + 3, 12, 3, 2);
      }

      // Mouth
      if (isSatisfied) {
        ctx.fillStyle = '#000';
        ctx.fillRect(cx - 1, 15, 2, 1);
      } else if (!isHit) {
        ctx.fillStyle = '#cc6688';
        ctx.fillRect(cx - 1, 14, 2, 1);
      }

      // NECK
      ctx.fillStyle = skin;
      ctx.fillRect(cx - 2, 16, 4, 3);

      // TORSO — sparkly dress
      ctx.fillStyle = dress;
      ctx.fillRect(cx - 8, 18, 16, 12);
      // Sparkle details on dress
      if (!isHit) {
        ctx.fillStyle = '#FFE4FF';
        ctx.fillRect(cx - 4, 21, 1, 1);
        ctx.fillRect(cx + 3, 24, 1, 1);
        ctx.fillRect(cx - 1, 27, 1, 1);
        ctx.fillStyle = '#fff';
        ctx.fillRect(cx + 5, 20, 1, 1);
        ctx.fillRect(cx - 6, 25, 1, 1);
      }

      // ARMS
      ctx.fillStyle = skin;
      if (isBlock) {
        ctx.fillRect(cx - 5, 20, 10, 4);
        ctx.fillRect(cx - 4, 24, 8, 3);
      } else if (punchArm) {
        // Wand strike!
        ctx.fillRect(cx + 8, 22, 12, 4);
        // Wand in hand
        ctx.fillStyle = '#FFD700';
        ctx.fillRect(cx + 18, 18, 2, 12);
        // Star on wand tip
        ctx.fillStyle = '#FFFF00';
        ctx.fillRect(cx + 17, 15, 4, 4);
        ctx.fillStyle = '#fff';
        ctx.fillRect(cx + 18, 16, 2, 2);
        // Other arm
        ctx.fillStyle = skin;
        ctx.fillRect(cx - 12, 20, 4, 10);
      } else {
        // Idle — holding wand
        ctx.fillRect(cx - 12, 20, 4, 10);
        ctx.fillRect(cx + 8, 20, 4, 10);
        // Wand
        ctx.fillStyle = '#FFD700';
        ctx.fillRect(cx + 10, 16, 2, 16);
        // Star
        ctx.fillStyle = '#FFFF00';
        ctx.fillRect(cx + 9, 13, 4, 4);
        ctx.fillStyle = '#fff';
        ctx.fillRect(cx + 10, 14, 2, 2);
      }

      // SKIRT (tutu-style flared)
      ctx.fillStyle = dress;
      ctx.beginPath();
      ctx.moveTo(cx - 8, 30);
      ctx.lineTo(cx - 13, 40);
      ctx.lineTo(cx + 13, 40);
      ctx.lineTo(cx + 8, 30);
      ctx.fill();
      // Tutu layers
      ctx.fillStyle = dressDark;
      ctx.fillRect(cx - 12, 38, 24, 2);
      ctx.fillStyle = '#FFB6D9';
      ctx.fillRect(cx - 11, 36, 22, 2);

      // LEGS
      if (kickLeg) {
        ctx.fillStyle = skin;
        ctx.fillRect(cx - 5, 40, 4, 6);
        ctx.fillRect(cx + 2, 40, 14, 4);
        ctx.fillStyle = shoe;
        ctx.fillRect(cx - 6, 44, 6, 4);
        ctx.fillRect(cx + 12, 39, 6, 6);
      } else {
        ctx.fillStyle = skin;
        ctx.fillRect(cx - 6, 40, 4, 6);
        ctx.fillRect(cx + 2, 40, 4, 6);
        ctx.fillStyle = shoe;
        ctx.fillRect(cx - 7, 44, 6, 4);
        ctx.fillRect(cx + 1, 44, 6, 4);
        // Little bows on shoes
        if (!isHit) {
          ctx.fillStyle = '#FF1493';
          ctx.fillRect(cx - 6, 44, 2, 1);
          ctx.fillRect(cx + 2, 44, 2, 1);
        }
      }
    };

    const makeTex = (name, tw, th, opts) => {
      const tex = this.textures.createCanvas(name, tw, th);
      const ctx = tex.getContext();
      drawFairy(ctx, tw, th, opts);
      polishSprite(ctx, tw, th);
      tex.refresh();
    };

    makeTex(`${key}_idle`, W, H, {});
    makeTex(`${key}_punch`, W + 14, H, { punchArm: true });
    makeTex(`${key}_kick`, W + 14, H, { kickLeg: true });
    makeTex(`${key}_hit`, W, H, { isHit: true });
    makeTex(`${key}_block`, W, H, { isBlock: true });
    makeTex(`${key}_ultimate`, W, H, { isSatisfied: true });
  }

  // ── GROUND — Cracked concrete arena floor ──
  createGroundTexture() {
    const ground = this.textures.createCanvas('ground', 800, 40);
    const ctx = ground.getContext();
    const grad = ctx.createLinearGradient(0, 0, 0, 40);
    grad.addColorStop(0, '#5a5a6e');
    grad.addColorStop(0.1, '#4a4a5e');
    grad.addColorStop(1, '#3a3a4e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 800, 40);
    ctx.fillStyle = '#7a7a8e';
    ctx.fillRect(0, 0, 800, 2);
    ctx.strokeStyle = '#3a3a4e';
    ctx.lineWidth = 1;
    for (let x = 0; x < 800; x += 40) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 40); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(0, 20); ctx.lineTo(800, 20); ctx.stroke();
    ctx.strokeStyle = '#2a2a3e';
    [[120, 5], [340, 12], [560, 8], [700, 15]].forEach(([cx, cy]) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy); ctx.lineTo(cx + 15, cy + 8); ctx.lineTo(cx + 10, cy + 20);
      ctx.stroke();
    });
    for (let i = 0; i < 200; i++) {
      ctx.fillStyle = `rgba(255,255,255,${Math.random() * 0.04})`;
      ctx.fillRect(Math.random() * 800, Math.random() * 40, 1, 1);
    }
    ground.refresh();
  }

  // ── BACKGROUND — Night city rooftop ──
  createBackgroundTexture() {
    const bg = this.textures.createCanvas('arena_bg', 800, 450);
    const ctx = bg.getContext();
    const grad = ctx.createLinearGradient(0, 0, 0, 450);
    grad.addColorStop(0, '#070B34');
    grad.addColorStop(0.3, '#141852');
    grad.addColorStop(0.6, '#2B2D6E');
    grad.addColorStop(1, '#1a1a3e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 800, 450);

    for (let i = 0; i < 80; i++) {
      const brightness = 0.3 + Math.random() * 0.7;
      ctx.fillStyle = `rgba(255,255,255,${brightness})`;
      ctx.fillRect(Math.random() * 800, Math.random() * 250, Math.random() * 2, Math.random() * 2);
    }

    ctx.fillStyle = '#f0e6d3';
    ctx.beginPath(); ctx.arc(680, 60, 30, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(240,230,211,0.08)';
    ctx.beginPath(); ctx.arc(680, 60, 50, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    ctx.beginPath(); ctx.arc(672, 52, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(690, 65, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(678, 72, 3, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#0d0d20';
    const bb = [
      [0,240,60,220],[55,200,45,260],[95,250,50,210],[140,220,40,240],[180,190,55,270],
      [240,235,35,225],[280,210,50,250],[340,245,40,215],[380,195,60,265],[450,230,45,230],
      [500,215,55,245],[560,240,40,220],[600,200,50,260],[650,250,45,210],[700,225,55,235],[760,210,45,250],
    ];
    bb.forEach(([x,y,w,h]) => ctx.fillRect(x,y,w,h));

    ctx.fillStyle = '#131335';
    const fb = [
      [20,280,50,180],[80,250,65,210],[160,290,40,170],[210,260,55,200],[280,275,45,185],
      [340,250,60,210],[420,285,50,175],[480,255,55,205],[550,270,45,190],[610,260,60,200],
      [690,280,50,180],[750,265,55,195],
    ];
    fb.forEach(([x,y,w,h]) => ctx.fillRect(x,y,w,h));

    const wc = ['#f39c12','#f5b041','#fad7a0','#e74c3c','#85c1e9'];
    [...bb,...fb].forEach(([bx,by,bw]) => {
      for (let r = 0; r < 6; r++) for (let c = 0; c < Math.floor(bw/10); c++) {
        if (Math.random() > 0.55) continue;
        ctx.fillStyle = wc[Math.floor(Math.random()*wc.length)];
        ctx.globalAlpha = 0.4+Math.random()*0.4;
        ctx.fillRect(bx+4+c*10, by+8+r*25, 5, 6);
      }
    });
    ctx.globalAlpha = 1;

    ctx.strokeStyle = '#3a3a5a'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0,408); ctx.lineTo(800,408); ctx.stroke();
    for (let x = 0; x < 800; x += 60) {
      ctx.beginPath(); ctx.moveTo(x,408); ctx.lineTo(x,420); ctx.stroke();
    }
    bg.refresh();
  }

  // ── PARTICLE TEXTURES ──
  createParticleTextures() {
    const spark = this.textures.createCanvas('spark', 8, 8);
    const sctx = spark.getContext();
    sctx.fillStyle = '#f1c40f';
    sctx.beginPath();
    sctx.moveTo(4,0); sctx.lineTo(5,3); sctx.lineTo(8,4); sctx.lineTo(5,5);
    sctx.lineTo(4,8); sctx.lineTo(3,5); sctx.lineTo(0,4); sctx.lineTo(3,3);
    sctx.closePath(); sctx.fill();
    spark.refresh();

    const dust = this.textures.createCanvas('dust', 6, 6);
    const dctx = dust.getContext();
    dctx.fillStyle = 'rgba(150,150,170,0.6)';
    dctx.beginPath(); dctx.arc(3,3,3,0,Math.PI*2); dctx.fill();
    dust.refresh();

    // Fart cloud color from selected character or custom
    let fcc = '#8BC34A';
    if (this.customCharacter?.traits?.fartCloudColor) {
      fcc = this.customCharacter.traits.fartCloudColor;
    } else if (this.selectedCharacter && CHARACTER_ROSTER[this.selectedCharacter]) {
      fcc = CHARACTER_ROSTER[this.selectedCharacter].fartCloudColor;
    }
    const fr = parseInt(fcc.slice(1,3),16);
    const fg = parseInt(fcc.slice(3,5),16);
    const fb = parseInt(fcc.slice(5,7),16);
    const fartCloud = this.textures.createCanvas('fart_cloud', 12, 12);
    const fctx = fartCloud.getContext();
    const fgrad = fctx.createRadialGradient(6,6,1,6,6,6);
    fgrad.addColorStop(0, `rgba(${fr},${fg},${fb},0.8)`);
    fgrad.addColorStop(1, `rgba(${fr},${fg},${fb},0)`);
    fctx.fillStyle = fgrad;
    fctx.fillRect(0,0,12,12);
    fartCloud.refresh();
  }
}
