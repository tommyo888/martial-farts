// Generates all sprite textures for a custom character from trait JSON
import { polishSprite } from './SpriteUtils.js';

export const BODY_CONFIGS = {
  small:  { w: 36, h: 50, headRx: 7,  headRy: 8,  neckW: 6,  chestW: 12, chestH: 14, shoulderR: 3, armW: 4, legW: 5 },
  medium: { w: 48, h: 68, headRx: 9,  headRy: 10, neckW: 10, chestW: 20, chestH: 20, shoulderR: 5, armW: 6, legW: 8 },
  large:  { w: 62, h: 82, headRx: 11, headRy: 12, neckW: 12, chestW: 26, chestH: 24, shoulderR: 6, armW: 7, legW: 10 },
  huge:   { w: 78, h: 96, headRx: 14, headRy: 15, neckW: 16, chestW: 34, chestH: 28, shoulderR: 8, armW: 9, legW: 13 },
};

function hexToRgb(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return { r, g, b };
}

function lightenHex(hex, amount = 0.5) {
  const { r, g, b } = hexToRgb(hex);
  const lr = Math.min(255, Math.floor(r + (255 - r) * amount));
  const lg = Math.min(255, Math.floor(g + (255 - g) * amount));
  const lb = Math.min(255, Math.floor(b + (255 - b) * amount));
  return `#${lr.toString(16).padStart(2, '0')}${lg.toString(16).padStart(2, '0')}${lb.toString(16).padStart(2, '0')}`;
}

function drawCharacter(ctx, w, h, traits, opts = {}) {
  const { punchArm, kickLeg, isHit, isBlock, isSatisfied } = opts;
  const cfg = BODY_CONFIGS[traits.bodyType] || BODY_CONFIGS.medium;
  const cx = w / 2;

  const skin = isHit ? '#ffffff' : traits.skinTone;
  const gi = isHit ? lightenHex(traits.giColor, 0.6) : traits.giColor;
  const giDark = isHit ? lightenHex(traits.giAccentColor, 0.6) : traits.giAccentColor;
  const hair = isHit ? '#dddddd' : traits.hairColor;
  const belt = traits.beltColor;
  const shoe = traits.shoeColor;

  // Proportional offsets
  const headY = cfg.headRy + 1;
  const neckTop = headY + cfg.headRy - 2;
  const torsoTop = neckTop + 6;
  const beltY = torsoTop + cfg.chestH;
  const legTop = beltY + 4;
  const legH = h - legTop - 8;
  const footY = legTop + legH;

  // ── NECK ──
  ctx.fillStyle = skin;
  ctx.fillRect(cx - cfg.neckW / 2, neckTop, cfg.neckW, 7);

  // ── HEAD ──
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(cx, headY, cfg.headRx, cfg.headRy, 0, 0, Math.PI * 2);
  ctx.fill();

  // ── HAIR ──
  drawHair(ctx, cx, headY, cfg, hair, traits.hairStyle);

  // ── EYES ──
  drawEyes(ctx, cx, headY, cfg, traits.eyeStyle, isHit, isSatisfied);

  // ── MOUTH ──
  drawMouth(ctx, cx, headY, cfg, traits.mouthStyle, isHit, isSatisfied);

  // ── TORSO ──
  ctx.fillStyle = gi;
  ctx.fillRect(cx - cfg.chestW, torsoTop, cfg.chestW * 2, cfg.chestH);
  // Shoulders
  ctx.beginPath();
  ctx.ellipse(cx - cfg.chestW + 2, torsoTop + 4, cfg.shoulderR, cfg.shoulderR + 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx + cfg.chestW - 2, torsoTop + 4, cfg.shoulderR, cfg.shoulderR + 2, 0, 0, Math.PI * 2);
  ctx.fill();
  // Gi fold (V-neck)
  ctx.fillStyle = giDark;
  const foldW = Math.floor(cfg.chestW * 0.5);
  ctx.beginPath();
  ctx.moveTo(cx, torsoTop);
  ctx.lineTo(cx - foldW, torsoTop + cfg.chestH * 0.55);
  ctx.lineTo(cx, torsoTop + cfg.chestH * 0.7);
  ctx.lineTo(cx + foldW, torsoTop + cfg.chestH * 0.55);
  ctx.closePath();
  ctx.fill();
  // Belt
  ctx.fillStyle = belt;
  ctx.fillRect(cx - cfg.chestW, beltY, cfg.chestW * 2, 4);
  // Belt knot
  ctx.fillStyle = giDark;
  ctx.fillRect(cx - 3, beltY - 1, 6, 6);

  // ── ARMS ──
  ctx.fillStyle = skin;
  const armLen = Math.floor(cfg.chestH * 0.85);
  if (isBlock) {
    ctx.fillRect(cx - cfg.chestW + 2, torsoTop + 6, cfg.chestW * 2 - 4, cfg.armW + 2);
    ctx.fillRect(cx - cfg.chestW + 4, torsoTop + 6 + cfg.armW + 2, cfg.chestW * 2 - 8, cfg.armW);
  } else if (punchArm) {
    // Extended punch arm
    ctx.fillRect(cx + cfg.chestW, torsoTop + 6, 24, cfg.armW + 1);
    // Fist
    ctx.fillStyle = isHit ? '#ffffff' : lightenHex(traits.skinTone, -0.15);
    ctx.fillRect(cx + cfg.chestW + 20, torsoTop + 4, 10, cfg.armW + 5);
    // Other arm resting
    ctx.fillStyle = skin;
    ctx.fillRect(cx - cfg.chestW - cfg.armW, torsoTop + 4, cfg.armW, armLen);
    ctx.fillStyle = isHit ? '#ffffff' : lightenHex(traits.skinTone, -0.15);
    ctx.fillRect(cx - cfg.chestW - cfg.armW - 1, torsoTop + 4 + armLen - 2, cfg.armW + 2, cfg.armW + 2);
  } else {
    // Fighting stance
    ctx.fillRect(cx - cfg.chestW - cfg.armW, torsoTop + 4, cfg.armW, armLen);
    ctx.fillRect(cx + cfg.chestW, torsoTop + 4, cfg.armW, armLen);
    // Fists
    ctx.fillStyle = isHit ? '#ffffff' : lightenHex(traits.skinTone, -0.15);
    ctx.fillRect(cx - cfg.chestW - cfg.armW - 1, torsoTop + 4 + armLen - 2, cfg.armW + 2, cfg.armW + 2);
    ctx.fillRect(cx + cfg.chestW - 1, torsoTop + 4 + armLen - 2, cfg.armW + 2, cfg.armW + 2);
  }

  // ── LEGS ──
  ctx.fillStyle = gi;
  const legSpread = Math.floor(cfg.legW * 0.3);
  if (kickLeg) {
    ctx.fillRect(cx - cfg.legW - legSpread, legTop, cfg.legW, legH);
    ctx.fillRect(cx + legSpread + 2, legTop + 4, 28, cfg.legW);
    ctx.fillStyle = shoe;
    ctx.fillRect(cx - cfg.legW - legSpread - 2, footY - 2, cfg.legW + 2, 7);
    ctx.fillRect(cx + legSpread + 24, legTop + 2, 10, cfg.legW + 4);
  } else {
    ctx.fillRect(cx - cfg.legW - legSpread, legTop, cfg.legW, legH);
    ctx.fillRect(cx + legSpread, legTop, cfg.legW, legH);
    ctx.fillStyle = shoe;
    ctx.fillRect(cx - cfg.legW - legSpread - 2, footY - 2, cfg.legW + 2, 7);
    ctx.fillRect(cx + legSpread - 1, footY - 2, cfg.legW + 2, 7);
  }
}

// ── HAIR STYLES ──

function drawHair(ctx, cx, headY, cfg, color, style) {
  ctx.fillStyle = color;
  const rx = cfg.headRx;

  switch (style) {
    case 'flat_top':
      ctx.fillRect(cx - rx, headY - rx - 2, rx * 2, Math.floor(rx * 0.7));
      break;

    case 'spiky':
      for (let i = 0; i < 5; i++) {
        const sx = cx - rx + i * Math.floor(rx * 2 / 5);
        const spikeH = (i % 2 === 0) ? rx * 0.8 : rx * 0.5;
        ctx.beginPath();
        ctx.moveTo(sx, headY - rx + 3);
        ctx.lineTo(sx + Math.floor(rx / 3), headY - rx - spikeH);
        ctx.lineTo(sx + Math.floor(rx * 2 / 3), headY - rx + 3);
        ctx.fill();
      }
      ctx.fillRect(cx - rx, headY - rx + 1, rx * 2, Math.floor(rx * 0.4));
      break;

    case 'mohawk':
      ctx.fillRect(cx - 3, headY - rx - 6, 6, rx + 4);
      // Taper
      ctx.fillRect(cx - 2, headY - rx - 8, 4, 3);
      break;

    case 'curly':
      for (let i = 0; i < 6; i++) {
        const angle = (Math.PI / 6) + (Math.PI * i / 5);
        const bx = cx + Math.cos(angle) * (rx + 1);
        const by = headY - Math.sin(angle) * (cfg.headRy + 1);
        ctx.beginPath();
        ctx.arc(bx, by, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      break;

    case 'afro':
      ctx.beginPath();
      ctx.arc(cx, headY - 3, rx + 6, 0, Math.PI * 2);
      ctx.fill();
      break;

    case 'long': {
      // Hair draped down past the head on both sides
      const hairW = Math.floor(rx * 0.35);
      // Top cap
      ctx.fillRect(cx - rx, headY - cfg.headRy - 2, rx * 2, Math.floor(cfg.headRy * 0.5));
      // Left side flowing down
      ctx.fillRect(cx - rx - hairW, headY - cfg.headRy, hairW, cfg.headRy * 2 + 4);
      // Right side flowing down
      ctx.fillRect(cx + rx, headY - cfg.headRy, hairW, cfg.headRy * 2 + 4);
      // Slight rounded bottom on sides
      ctx.beginPath();
      ctx.arc(cx - rx - hairW / 2, headY + cfg.headRy + 4, hairW / 2, 0, Math.PI);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + rx + hairW / 2, headY + cfg.headRy + 4, hairW / 2, 0, Math.PI);
      ctx.fill();
      break;
    }

    case 'bald':
    default:
      // Subtle scalp shading
      ctx.globalAlpha = 0.15;
      ctx.fillRect(cx - rx + 2, headY - rx, rx * 2 - 4, 3);
      ctx.globalAlpha = 1;
      break;
  }
}

// ── EYE STYLES ──

function drawEyes(ctx, cx, headY, cfg, style, isHit, isSatisfied) {
  const eyeY = headY + 2;
  const eyeSpread = Math.floor(cfg.headRx * 0.4);

  if (isSatisfied) {
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2;
    [-eyeSpread, eyeSpread].forEach(ox => {
      ctx.beginPath();
      ctx.arc(cx + ox, eyeY, 3, Math.PI * 0.2, Math.PI * 0.8);
      ctx.stroke();
    });
    return;
  }

  if (isHit) {
    ctx.strokeStyle = '#cc0000';
    ctx.lineWidth = 2;
    [-eyeSpread, eyeSpread].forEach(ox => {
      ctx.beginPath();
      ctx.moveTo(cx + ox - 3, eyeY - 2);
      ctx.lineTo(cx + ox + 3, eyeY + 4);
      ctx.moveTo(cx + ox + 3, eyeY - 2);
      ctx.lineTo(cx + ox - 3, eyeY + 4);
      ctx.stroke();
    });
    return;
  }

  const eyeW = style === 'wide' ? 6 : style === 'narrow' ? 4 : 5;
  const eyeH = style === 'wide' ? 5 : style === 'narrow' ? 3 : 4;

  // Whites
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(cx - eyeSpread - eyeW / 2, eyeY, eyeW, eyeH);
  ctx.fillRect(cx + eyeSpread - eyeW / 2, eyeY, eyeW, eyeH);

  // Pupils
  ctx.fillStyle = '#000000';
  const pupilW = Math.max(2, eyeW - 2);
  const pupilH = Math.max(2, eyeH - 1);
  ctx.fillRect(cx - eyeSpread - pupilW / 2, eyeY + 1, pupilW, pupilH);
  ctx.fillRect(cx + eyeSpread - pupilW / 2, eyeY + 1, pupilW, pupilH);

  // Angry brow for fierce
  if (style === 'fierce') {
    ctx.fillStyle = '#000000';
    ctx.save();
    ctx.translate(cx - eyeSpread, eyeY - 3);
    ctx.rotate(-0.2);
    ctx.fillRect(-eyeW / 2, 0, eyeW + 1, 2);
    ctx.restore();
    ctx.save();
    ctx.translate(cx + eyeSpread, eyeY - 3);
    ctx.rotate(0.2);
    ctx.fillRect(-eyeW / 2, 0, eyeW + 1, 2);
    ctx.restore();
  }
}

// ── MOUTH STYLES ──

function drawMouth(ctx, cx, headY, cfg, style, isHit, isSatisfied) {
  const mouthY = headY + cfg.headRy - 4;

  if (isHit) return; // No mouth when hit (X eyes say it all)

  if (isSatisfied) {
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(cx, mouthY, 5, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 3, mouthY, 6, 2);
    return;
  }

  switch (style) {
    case 'grimace':
      ctx.fillStyle = '#000000';
      ctx.fillRect(cx - 4, mouthY, 8, 3);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(cx - 3, mouthY, 2, 2);
      ctx.fillRect(cx + 1, mouthY, 2, 2);
      break;

    case 'grin':
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, mouthY - 1, 4, 0.1, Math.PI - 0.1);
      ctx.stroke();
      break;

    case 'smirk':
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx - 3, mouthY);
      ctx.quadraticCurveTo(cx + 2, mouthY + 4, cx + 5, mouthY - 1);
      ctx.stroke();
      break;

    case 'frown':
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, mouthY + 4, 4, Math.PI + 0.3, -0.3);
      ctx.stroke();
      break;

    default:
      ctx.fillStyle = '#000000';
      ctx.fillRect(cx - 3, mouthY, 6, 2);
  }
}

// ── PUBLIC: Generate all textures for a custom character ──

export function generateCustomSprites(scene, traits, key = 'custom') {
  const cfg = BODY_CONFIGS[traits.bodyType] || BODY_CONFIGS.medium;
  const W = cfg.w;
  const H = cfg.h;
  const extraW = traits.bodyType === 'huge' ? 20 : 16;

  // Helper: create texture, draw, polish, refresh
  const makeTex = (name, tw, th, opts) => {
    const tex = scene.textures.createCanvas(name, tw, th);
    const ctx = tex.getContext();
    drawCharacter(ctx, tw, th, traits, opts);
    polishSprite(ctx, tw, th);
    tex.refresh();
  };

  makeTex(`${key}_idle`, W, H, {});
  makeTex(`${key}_punch`, W + extraW, H, { punchArm: true });
  makeTex(`${key}_kick`, W + extraW, H, { kickLeg: true });
  makeTex(`${key}_hit`, W, H, { isHit: true });
  makeTex(`${key}_block`, W, H, { isBlock: true });
  makeTex(`${key}_ultimate`, W, H, { isSatisfied: true });

  return { width: W, height: H };
}
