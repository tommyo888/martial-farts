// Post-processing utilities for character sprites
// Adds outlines, shading, and other polish effects

/**
 * Add a 1px dark outline around all non-transparent pixels.
 * Uses silhouette technique: draw black copy shifted in 4 cardinal directions.
 */
export function addOutline(ctx, w, h, color = '#111111') {
  // Save original drawing
  const orig = document.createElement('canvas');
  orig.width = w;
  orig.height = h;
  orig.getContext('2d').drawImage(ctx.canvas, 0, 0);

  // Create black silhouette
  const sil = document.createElement('canvas');
  sil.width = w;
  sil.height = h;
  const sCtx = sil.getContext('2d');
  sCtx.drawImage(orig, 0, 0);
  sCtx.globalCompositeOperation = 'source-in';
  sCtx.fillStyle = color;
  sCtx.fillRect(0, 0, w, h);

  // Clear and redraw: outline behind, original on top
  ctx.clearRect(0, 0, w, h);
  const offsets = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  for (const [dx, dy] of offsets) {
    ctx.drawImage(sil, dx, dy);
  }
  ctx.drawImage(orig, 0, 0);
}

/**
 * Add subtle top-to-bottom shading for a 3D look.
 * Uses source-atop compositing so it only affects existing pixels.
 */
export function addShading(ctx, w, h) {
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';

  // Top highlight → transparent → bottom shadow
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, 'rgba(255,255,255,0.18)');
  grad.addColorStop(0.25, 'rgba(255,255,255,0.04)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.14)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  ctx.restore();
}

/**
 * Apply full polish pipeline: shading first, then outline.
 * Order matters — outline should be the outermost layer.
 */
export function polishSprite(ctx, w, h) {
  addShading(ctx, w, h);
  addOutline(ctx, w, h);
}
