'use strict';
// Room, furniture, garments, puddles.
// Art only. Game state is read-only here: never change G, P, K, B, M or call game logic.

const room_INK = '#4a3426';
const room_INK_SOFT = 'rgba(74,52,38,.42)';
const room_SHAD = 'rgba(60,30,10,.18)';
const room_SHAD_SOFT = 'rgba(60,30,10,.09)';
const room_PILE_COLS = ['#2fb5a5', '#fde047', '#6bbcf0', '#ec5fa0', '#f97316', '#ab47bc', '#66bb6a', '#ef5350', '#38bdf8', '#fb923c'];
const room_cache = { cv: null, ctx: null, key: '' };

function room_rr(c, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function room_circ(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); }
function room_ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU); }
function room_line(c, x1, y1, x2, y2) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }

function room_shade(col, amt) {
  if (typeof col !== 'string' || col[0] !== '#') return col;
  let hex = col.slice(1);
  if (hex.length === 3) hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
  const n = parseInt(hex, 16);
  if (isNaN(n)) return col;
  const r = clamp(((n >> 16) & 255) + amt, 0, 255);
  const g = clamp(((n >> 8) & 255) + amt, 0, 255);
  const b = clamp((n & 255) + amt, 0, 255);
  return 'rgb(' + r + ',' + g + ',' + b + ')';
}

function room_hash(a, b) {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function shirt(cx, top, s, color, rot) {
  ctx.save();
  ctx.translate(cx, top);
  ctx.rotate(rot || 0);
  ctx.scale(s / 10, s / 10);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const bodyPath = () => {
    ctx.beginPath();
    ctx.moveTo(-2.0, 0.1);
    ctx.quadraticCurveTo(0, 1.55, 2.0, 0.1);
    ctx.quadraticCurveTo(3.6, 0.7, 5.1, 1.85);
    ctx.quadraticCurveTo(5.3, 2.2, 4.95, 2.7);
    ctx.lineTo(4.05, 4.45);
    ctx.quadraticCurveTo(3.85, 4.7, 3.5, 4.5);
    ctx.lineTo(2.75, 3.9);
    ctx.lineTo(2.85, 9.5);
    ctx.quadraticCurveTo(2.85, 10.1, 2.2, 10.15);
    ctx.quadraticCurveTo(0, 10.4, -2.2, 10.15);
    ctx.quadraticCurveTo(-2.85, 10.1, -2.85, 9.5);
    ctx.lineTo(-2.75, 3.9);
    ctx.lineTo(-3.5, 4.5);
    ctx.quadraticCurveTo(-3.85, 4.7, -4.05, 4.45);
    ctx.lineTo(-4.95, 2.7);
    ctx.quadraticCurveTo(-5.3, 2.2, -5.1, 1.85);
    ctx.quadraticCurveTo(-3.6, 0.7, -2.0, 0.1);
    ctx.closePath();
  };

  // base fill + inner cel shading clipped to silhouette
  bodyPath();
  fill(color);
  ctx.save();
  ctx.clip();

  // top-left soft light sheen
  ctx.fillStyle = 'rgba(255,252,240,.30)';
  ctx.beginPath();
  ctx.moveTo(-5.4, 0);
  ctx.lineTo(0.8, 0);
  ctx.quadraticCurveTo(-1.0, 4.2, -1.5, 10.5);
  ctx.lineTo(-5.4, 10.5);
  ctx.closePath();
  ctx.fill();

  // bottom-right shade fold
  ctx.fillStyle = 'rgba(60,28,12,.18)';
  ctx.beginPath();
  ctx.moveTo(1.2, 0.2);
  ctx.lineTo(5.5, 0.2);
  ctx.lineTo(5.5, 10.6);
  ctx.lineTo(-3.2, 10.6);
  ctx.lineTo(-3.2, 8.9);
  ctx.quadraticCurveTo(0.8, 9.1, 1.35, 7.2);
  ctx.quadraticCurveTo(1.8, 4.0, 1.2, 0.2);
  ctx.closePath();
  ctx.fill();

  // subtle ribbed neckline & inner collar shadow
  ctx.fillStyle = 'rgba(60,28,12,.22)';
  ctx.beginPath();
  ctx.moveTo(-2.2, -0.1);
  ctx.quadraticCurveTo(0, 2.2, 2.2, -0.1);
  ctx.lineTo(2.0, 0.1);
  ctx.quadraticCurveTo(0, 1.4, -2.0, 0.1);
  ctx.closePath();
  ctx.fill();

  // cute little pocket detail
  rr(0.45, 3.55, 1.45, 1.55, 0.35);
  fill('rgba(255,255,255,.22)');
  stroke('rgba(74,52,38,.28)', 0.25);

  ctx.restore();

  // crisp warm brown outline
  bodyPath();
  stroke(room_INK, 0.5);
  ctx.restore();
}

function sockShape(x, y, rot, c) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const sockPath = () => {
    ctx.beginPath();
    ctx.moveTo(-0.85, -2.25);
    ctx.lineTo(0.85, -2.25);
    ctx.lineTo(0.85, 0.15);
    ctx.quadraticCurveTo(1.8, 0.25, 2.05, 0.95);
    ctx.quadraticCurveTo(2.15, 1.72, 1.2, 1.82);
    ctx.lineTo(-0.35, 1.75);
    ctx.quadraticCurveTo(-1.05, 1.65, -0.95, 0.65);
    ctx.lineTo(-0.85, -2.25);
    ctx.closePath();
  };

  sockPath();
  fill(c);

  ctx.save();
  ctx.clip();
  // white ribbed cuff
  ctx.fillStyle = '#fffaf0';
  ctx.fillRect(-1.1, -2.4, 2.2, 1.0);
  // stripe on cuff
  ctx.fillStyle = room_shade(c, -15);
  ctx.fillRect(-1.1, -1.72, 2.2, 0.26);
  // cream heel & toe patches
  circ(-0.65, 1.15, 0.65);
  fill('#fff6e5');
  circ(1.68, 1.08, 0.62);
  fill('#fff6e5');
  // bottom-right cel shade
  ctx.fillStyle = 'rgba(60,28,12,.16)';
  ctx.fillRect(-1.1, 1.15, 3.4, 0.9);
  // top-left highlight
  ctx.fillStyle = 'rgba(255,255,255,.28)';
  ctx.fillRect(-0.75, -1.35, 0.45, 2.2);
  ctx.restore();

  sockPath();
  stroke(room_INK, 0.26);
  ctx.restore();
}

const mix = (a, b, f) => 'rgb(' + a.map((v, i) => Math.round(lerp(v, b[i], f))).join(',') + ')';
const SKY = [[[107, 188, 240], [218, 242, 255]], [[252, 134, 88], [255, 214, 148]], [[26, 32, 74], [64, 72, 132]]];

// ---------- static room painting (cached offscreen when supported) ----------
function room_paintWallDecor(c) {
  const { W, wallY } = L;
  const isPort = W < 80;

  // 1. Small framed Emilia crayon artwork on the wall
  const fx = isPort ? 19.2 : 38.6;
  const fy = isPort ? 4.6 : 6.4;
  const fw = isPort ? 4.2 : 4.8;
  const fh = isPort ? 4.9 : 5.6;

  // hanging cord & brass tack
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.strokeStyle = room_INK_SOFT;
  c.lineWidth = 0.2;
  c.beginPath();
  c.moveTo(fx - fw * 0.28, fy);
  c.lineTo(fx, fy - 1.35);
  c.lineTo(fx + fw * 0.28, fy);
  c.stroke();
  room_circ(c, fx, fy - 1.35, 0.32);
  c.fillStyle = '#d97706';
  c.fill();

  // frame drop shadow
  room_rr(c, fx - fw / 2 + 0.3, fy + 0.35, fw, fh, 0.55);
  c.fillStyle = 'rgba(74,52,38,.14)';
  c.fill();

  // wooden frame
  room_rr(c, fx - fw / 2, fy, fw, fh, 0.55);
  c.fillStyle = '#c88746';
  c.fill();
  c.strokeStyle = room_INK;
  c.lineWidth = 0.26;
  c.stroke();

  // paper mat
  room_rr(c, fx - fw / 2 + 0.55, fy + 0.55, fw - 1.1, fh - 1.1, 0.25);
  c.fillStyle = '#fffaf0';
  c.fill();

  // kid's rainbow + sun + grass drawing inside frame
  const ix = fx - fw / 2 + 0.7, iy = fy + 0.7, iw = fw - 1.4, ih = fh - 1.4;
  c.save();
  room_rr(c, ix, iy, iw, ih, 0.15);
  c.clip();
  // soft sky wash
  c.fillStyle = '#eef8ff';
  c.fillRect(ix, iy, iw, ih);
  // rainbow arcs
  const rCols = ['#ec5fa0', '#fde047', '#6bbcf0'];
  for (let i = 0; i < 3; i++) {
    c.beginPath();
    c.arc(fx, iy + ih * 0.85, iw * (0.46 - i * 0.11), PI, TAU);
    c.strokeStyle = rCols[i];
    c.lineWidth = 0.34;
    c.stroke();
  }
  // tiny sun
  room_circ(c, ix + iw * 0.24, iy + ih * 0.26, 0.45);
  c.fillStyle = '#fde047';
  c.fill();
  // green hill
  room_ell(c, fx, iy + ih + 0.3, iw * 0.7, 1.1);
  c.fillStyle = '#66bb6a';
  c.fill();
  c.restore();
  c.restore();

  // 2. Cozy floating wooden laundry shelf with detergent + trailing plant
  const sx = isPort ? 52.0 : 61.2;
  const sy = isPort ? 8.2 : 9.4;
  const sw = isPort ? 8.6 : 9.4;

  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';

  // shelf shadow on wall
  room_rr(c, sx - sw / 2 + 0.25, sy + 0.4, sw, 1.15, 0.4);
  c.fillStyle = 'rgba(74,52,38,.13)';
  c.fill();

  // two little wooden brackets under shelf
  for (const sd of [-1, 1]) {
    room_rr(c, sx + sd * (sw * 0.33) - 0.35, sy + 0.75, 0.7, 1.1, 0.25);
    c.fillStyle = '#9c6329';
    c.fill();
    c.strokeStyle = room_INK;
    c.lineWidth = 0.22;
    c.stroke();
  }

  // detergent bottle on left of shelf (teal)
  const bx = sx - sw * 0.26;
  room_rr(c, bx - 1.1, sy - 3.0, 2.2, 3.05, 0.65);
  c.fillStyle = '#2fb5a5';
  c.fill();
  // bottle right shade
  c.fillStyle = 'rgba(30,80,75,.22)';
  room_rr(c, bx + 0.15, sy - 2.95, 0.9, 2.95, 0.4);
  c.fill();
  // bottle highlight
  c.fillStyle = 'rgba(255,255,255,.38)';
  room_rr(c, bx - 0.8, sy - 2.55, 0.38, 1.8, 0.2);
  c.fill();
  // bottle label
  room_rr(c, bx - 0.75, sy - 1.8, 1.5, 1.1, 0.25);
  c.fillStyle = '#fffaf0';
  c.fill();
  room_circ(c, bx, sy - 1.25, 0.3);
  c.fillStyle = '#fde047';
  c.fill();
  // cap
  room_rr(c, bx - 0.5, sy - 3.65, 1.0, 0.7, 0.25);
  c.fillStyle = '#f97316';
  c.fill();
  c.strokeStyle = room_INK;
  c.lineWidth = 0.22;
  c.stroke();
  room_rr(c, bx - 1.1, sy - 3.0, 2.2, 3.05, 0.65);
  c.stroke();

  // soft pink fabric softener bottle in middle
  const fx2 = sx + 0.15;
  room_rr(c, fx2 - 0.85, sy - 2.35, 1.7, 2.4, 0.65);
  c.fillStyle = '#f9a8d4';
  c.fill();
  c.fillStyle = 'rgba(255,255,255,.35)';
  room_rr(c, fx2 - 0.6, sy - 2.0, 0.3, 1.35, 0.15);
  c.fill();
  room_rr(c, fx2 - 0.4, sy - 2.85, 0.8, 0.55, 0.2);
  c.fillStyle = '#fffaf0';
  c.fill();
  c.strokeStyle = room_INK;
  c.lineWidth = 0.22;
  c.stroke();
  room_rr(c, fx2 - 0.85, sy - 2.35, 1.7, 2.4, 0.65);
  c.stroke();

  // tiny terracotta pot with leafy plant on right of shelf
  const px = sx + sw * 0.3;
  // leafy puffs behind pot rim
  const leaves = [[-0.85, -2.55, 0.85, 0.55, -0.5], [0.75, -2.6, 0.85, 0.55, 0.45], [0, -3.1, 0.75, 0.65, 0], [1.1, -1.7, 0.6, 0.45, 0.7]];
  for (let i = 0; i < leaves.length; i++) {
    const lf = leaves[i];
    room_ell(c, px + lf[0], sy + lf[1], lf[2], lf[3], lf[4]);
    c.fillStyle = i % 2 ? '#4caf50' : '#66bb6a';
    c.fill();
    c.strokeStyle = room_INK;
    c.lineWidth = 0.2;
    c.stroke();
  }
  // pot body
  c.beginPath();
  c.moveTo(px - 1.05, sy - 1.9);
  c.lineTo(px + 1.05, sy - 1.9);
  c.lineTo(px + 0.78, sy + 0.05);
  c.lineTo(px - 0.78, sy + 0.05);
  c.closePath();
  c.fillStyle = '#e07a47';
  c.fill();
  c.strokeStyle = room_INK;
  c.lineWidth = 0.22;
  c.stroke();
  room_rr(c, px - 1.2, sy - 2.25, 2.4, 0.55, 0.25);
  c.fillStyle = '#eb8d5c';
  c.fill();
  c.stroke();

  // shelf plank itself
  room_rr(c, sx - sw / 2, sy, sw, 1.05, 0.42);
  c.fillStyle = '#c88746';
  c.fill();
  // top highlight on plank
  room_rr(c, sx - sw / 2 + 0.2, sy + 0.1, sw - 0.4, 0.32, 0.16);
  c.fillStyle = '#e5aa68';
  c.fill();
  room_rr(c, sx - sw / 2, sy, sw, 1.05, 0.42);
  c.strokeStyle = room_INK;
  c.lineWidth = 0.26;
  c.stroke();

  // tiny trailing vine leaf hanging off right edge of shelf
  c.strokeStyle = '#3d8b40';
  c.lineWidth = 0.22;
  c.beginPath();
  c.moveTo(px + 0.9, sy - 1.2);
  c.quadraticCurveTo(px + 1.9, sy + 0.2, px + 1.35, sy + 2.2);
  c.stroke();
  room_ell(c, px + 1.6, sy + 1.2, 0.48, 0.28, 0.5);
  c.fillStyle = '#66bb6a';
  c.fill();
  room_ell(c, px + 1.3, sy + 2.25, 0.45, 0.28, -0.4);
  c.fillStyle = '#4caf50';
  c.fill();

  // 3. In landscape, add a small round cozy wall clock frame (hands drawn live in drawRoom!)
  if (!isPort) {
    const cx = 82.0, cy = 7.6, cr = 2.25;
    room_circ(c, cx + 0.2, cy + 0.28, cr);
    c.fillStyle = 'rgba(74,52,38,.12)';
    c.fill();
    room_circ(c, cx, cy, cr);
    c.fillStyle = '#2fb5a5';
    c.fill();
    c.strokeStyle = room_INK;
    c.lineWidth = 0.26;
    c.stroke();
    room_circ(c, cx, cy, cr - 0.45);
    c.fillStyle = '#fffaf0';
    c.fill();
    c.fillStyle = room_INK;
    for (let i = 0; i < 4; i++) {
      const a = i * PI / 2;
      room_circ(c, cx + Math.cos(a) * 1.35, cy + Math.sin(a) * 1.35, 0.18);
      c.fill();
    }
  }

  c.restore();
}

function room_paintStatic(c) {
  const { W, H, wallY } = L;

  // --- WALL ---
  const wg = c.createLinearGradient(0, 0, 0, wallY);
  wg.addColorStop(0, '#ffecd5');
  wg.addColorStop(0.65, '#ffe3bf');
  wg.addColorStop(1, '#fbd5a7');
  c.fillStyle = wg;
  c.fillRect(0, 0, W, wallY);

  // delicate warm wallpaper diamond + dot motif (batched into 2 fast paths)
  c.save();
  c.fillStyle = 'rgba(235,175,112,.38)';
  c.beginPath();
  for (let y = 3.2, r = 0; y < wallY - 6.5; y += 5.4, r++) {
    for (let x = (r % 2 ? 4.4 : 1.4); x < W; x += 6.0) {
      c.moveTo(x, y - 0.55);
      c.lineTo(x + 0.45, y);
      c.lineTo(x, y + 0.55);
      c.lineTo(x - 0.45, y);
      c.closePath();
    }
  }
  c.fill();
  c.fillStyle = 'rgba(255,250,240,.55)';
  c.beginPath();
  for (let y = 3.2, r = 0; y < wallY - 6.5; y += 5.4, r++) {
    for (let x = (r % 2 ? 4.4 : 1.4); x < W; x += 6.0) {
      c.moveTo(x + 3.26, y + 2.7);
      c.arc(x + 3.0, y + 2.7, 0.26, 0, TAU);
    }
  }
  c.fill();
  c.restore();

  // subtle top crown trim
  c.fillStyle = '#fff3e2';
  c.fillRect(0, 0, W, 1.0);
  c.fillStyle = 'rgba(180,120,65,.22)';
  c.fillRect(0, 1.0, W, 0.35);

  // cozy lower wall wainscot / beadboard band (batched lines)
  const wainY = wallY - 7.4;
  c.fillStyle = '#f8d3a4';
  c.fillRect(0, wainY, W, wallY - wainY);
  c.strokeStyle = 'rgba(196,136,78,.28)';
  c.lineWidth = 0.2;
  c.beginPath();
  for (let x = 2.5; x < W; x += 4.2) { c.moveTo(x, wainY + 0.5); c.lineTo(x, wallY - 1.2); }
  c.stroke();
  // chair rail molding
  c.fillStyle = '#fff1dd';
  c.fillRect(0, wainY - 0.35, W, 0.72);
  c.fillStyle = 'rgba(145,92,42,.32)';
  c.fillRect(0, wainY + 0.35, W, 0.35);

  // --- WOOD FLOOR ---
  const fg = c.createLinearGradient(0, wallY, 0, H);
  fg.addColorStop(0, '#dba265');
  fg.addColorStop(0.18, '#e2ad72');
  fg.addColorStop(0.85, '#e2ad72');
  fg.addColorStop(1, '#d39a5c');
  c.fillStyle = fg;
  c.fillRect(0, wallY, W, H - wallY);

  // individual warm wood planks with subtle tone variation & batched grain/seams
  const plankH = 4.6;
  const plankW = 16.5;
  const tones = ['rgba(255,240,210,.10)', 'rgba(160,96,40,.06)', 'rgba(255,232,195,.05)', 'rgba(140,80,30,.08)'];
  for (let y = wallY, r = 0; y < H; y += plankH, r++) {
    const offset = (r % 2) * (plankW * 0.5) + (r % 3) * 2.4;
    for (let x = -plankW + (offset % plankW), col = 0; x < W; x += plankW, col++) {
      const h = room_hash(r + 1, col + 3);
      c.fillStyle = tones[Math.floor(h * tones.length)];
      c.fillRect(x, y, plankW, plankH);
    }
    // top light bevel per plank row
    c.fillStyle = 'rgba(255,248,230,.17)';
    c.fillRect(0, y + 0.12, W, 0.24);
  }

  // batched organic wood grain streaks & knots
  c.strokeStyle = 'rgba(155,95,42,.15)';
  c.lineWidth = 0.16;
  c.beginPath();
  for (let y = wallY, r = 0; y < H; y += plankH, r++) {
    const offset = (r % 2) * (plankW * 0.5) + (r % 3) * 2.4;
    for (let x = -plankW + (offset % plankW), col = 0; x < W; x += plankW, col++) {
      const h = room_hash(r + 1, col + 3);
      const gy = y + 1.4 + h * 1.9;
      c.moveTo(x + 1.2, gy);
      c.quadraticCurveTo(x + plankW * 0.5, gy + (h - 0.5) * 0.9, x + plankW - 1.2, gy + 0.15);
      if (h > 0.78) {
        const kx = x + plankW * (0.3 + (h - 0.78) * 2), ky = y + plankH * 0.58;
        c.moveTo(kx + 0.72, ky);
        c.ellipse(kx, ky, 0.72, 0.25, 0.08, 0, TAU);
      }
    }
  }
  c.stroke();

  // batched plank seams
  c.strokeStyle = 'rgba(135,82,36,.36)';
  c.lineWidth = 0.18;
  c.beginPath();
  for (let y = wallY, r = 0; y < H; y += plankH, r++) {
    const offset = (r % 2) * (plankW * 0.5) + (r % 3) * 2.4;
    for (let x = -plankW + (offset % plankW); x < W; x += plankW) {
      c.moveTo(x, y); c.lineTo(x, y + plankH);
    }
    c.moveTo(0, y + plankH); c.lineTo(W, y + plankH);
  }
  c.stroke();

  // soft ambient shadow cast by wall onto floor
  const fs = c.createLinearGradient(0, wallY, 0, wallY + 3.2);
  fs.addColorStop(0, 'rgba(60,30,10,.20)');
  fs.addColorStop(1, 'rgba(60,30,10,0)');
  c.fillStyle = fs;
  c.fillRect(0, wallY, W, 3.2);

  // chunky warm wood baseboard
  c.fillStyle = '#9c622d';
  c.fillRect(0, wallY - 1.35, W, 1.65);
  c.fillStyle = '#c4864b';
  c.fillRect(0, wallY - 1.35, W, 0.42);
  c.fillStyle = room_INK;
  c.fillRect(0, wallY - 1.5, W, 0.24);
  c.fillRect(0, wallY + 0.22, W, 0.24);

  // --- WALL DECOR (non-tappable) ---
  room_paintWallDecor(c);

  // --- EMILIA'S BRAIDED RUG & TOYS ---
  const kh = L.kHome;
  const rx = W < 80 ? 11.4 : 12.2, ry = 4.7;
  c.save();
  c.lineJoin = 'round';
  c.lineCap = 'round';
  // rug soft shadow
  room_ell(c, kh.x + 0.3, kh.y + 0.9, rx + 0.35, ry + 0.25);
  c.fillStyle = room_SHAD;
  c.fill();
  // braided rings
  const rings = [
    [1.0, '#ec5fa0'],
    [0.83, '#f68ec0'],
    [0.64, '#fde68a'],
    [0.45, '#fbcfe8'],
    [0.24, '#fff5e6'],
  ];
  for (let i = 0; i < rings.length; i++) {
    room_ell(c, kh.x, kh.y + 0.5, rx * rings[i][0], ry * rings[i][0]);
    c.fillStyle = rings[i][1];
    c.fill();
    if (i === 0) {
      c.strokeStyle = 'rgba(130,35,75,.35)';
      c.lineWidth = 0.28;
      c.stroke();
    }
  }
  // cozy stitched accent ring
  c.save();
  c.setLineDash([0.8, 0.7]);
  room_ell(c, kh.x, kh.y + 0.5, rx * 0.74, ry * 0.74);
  c.strokeStyle = 'rgba(255,250,240,.65)';
  c.lineWidth = 0.2;
  c.stroke();
  c.restore();

  // wooden toy blocks with cel-shading & cute embossed toy icons
  const blocks = [
    { x: kh.x - 9.2, y: kh.y - 1.6, col: '#6bbcf0', sh: '#4a98cf', hi: '#a7dcfb', icon: 'circ' },
    { x: kh.x - 7.3, y: kh.y + 0.3, col: '#fde047', sh: '#eab308', hi: '#fef08a', icon: 'tri' },
    { x: kh.x - 8.5, y: kh.y - 3.6, col: '#f97316', sh: '#d95b0e', hi: '#fdba74', icon: 'dia' },
  ];
  for (const bl of blocks) {
    room_ell(c, bl.x + 1.15, bl.y + 2.35, 1.25, 0.38);
    c.fillStyle = room_SHAD;
    c.fill();
    room_rr(c, bl.x, bl.y, 2.25, 2.25, 0.42);
    c.fillStyle = bl.col;
    c.fill();
    // right-bottom shade
    room_rr(c, bl.x + 0.3, bl.y + 1.55, 1.9, 0.65, 0.25);
    c.fillStyle = bl.sh;
    c.fill();
    // top-left highlight
    room_rr(c, bl.x + 0.22, bl.y + 0.2, 1.1, 0.42, 0.2);
    c.fillStyle = bl.hi;
    c.fill();
    // tiny embossed toy icon on block face
    const icx = bl.x + 1.12, icy = bl.y + 1.08;
    c.fillStyle = 'rgba(255,250,240,.78)';
    if (bl.icon === 'circ') {
      room_circ(c, icx, icy, 0.44);
      c.fill();
    } else if (bl.icon === 'tri') {
      c.beginPath();
      c.moveTo(icx, icy - 0.46);
      c.lineTo(icx + 0.48, icy + 0.36);
      c.lineTo(icx - 0.48, icy + 0.36);
      c.closePath();
      c.fill();
    } else {
      c.beginPath();
      c.moveTo(icx, icy - 0.48);
      c.lineTo(icx + 0.46, icy);
      c.lineTo(icx, icy + 0.48);
      c.lineTo(icx - 0.46, icy);
      c.closePath();
      c.fill();
    }
    room_rr(c, bl.x, bl.y, 2.25, 2.25, 0.42);
    c.strokeStyle = room_INK;
    c.lineWidth = 0.24;
    c.stroke();
  }
  // cute pink crayon lying on rug edge
  c.save();
  c.translate(kh.x + 7.2, kh.y + 2.2);
  c.rotate(-0.35);
  room_rr(c, -1.2, -0.32, 2.1, 0.64, 0.2);
  c.fillStyle = '#ec5fa0';
  c.fill();
  c.fillStyle = '#fffaf0';
  c.fillRect(-0.4, -0.3, 0.75, 0.6);
  c.beginPath();
  c.moveTo(0.9, -0.3);
  c.lineTo(1.5, 0);
  c.lineTo(0.9, 0.3);
  c.closePath();
  c.fillStyle = '#ec5fa0';
  c.fill();
  c.strokeStyle = room_INK;
  c.lineWidth = 0.2;
  c.stroke();
  room_rr(c, -1.2, -0.32, 2.1, 0.64, 0.2);
  c.stroke();
  c.restore();
  c.restore();

  // --- DAVI'S PUZZLE FOAM PLAY MAT & TOYS ---
  const m = L.bHome;
  const mw = W < 80 ? 20.6 : 22.0, mh = 9.0;
  const mx = m.x - mw / 2, my = m.y - 4.0;
  const cols = ['#fde047', '#6bbcf0', '#6ee7b7', '#fda4af'];
  c.save();
  c.lineJoin = 'round';
  c.lineCap = 'round';

  // mat shadow
  room_rr(c, mx + 0.3, my + 0.55, mw, mh, 1.8);
  c.fillStyle = room_SHAD;
  c.fill();

  // clipped puzzle tiles
  c.save();
  room_rr(c, mx, my, mw, mh, 1.7);
  c.clip();
  const hw = mw / 2, hh = mh / 2;
  for (let i = 0; i < 4; i++) {
    const tx = mx + (i % 2) * hw, ty = my + (i >> 1) * hh;
    c.fillStyle = cols[i];
    c.fillRect(tx, ty, hw, hh);
    // soft top-left bevel sheen
    c.fillStyle = 'rgba(255,255,255,.22)';
    c.fillRect(tx, ty, hw, 0.55);
    // soft bottom bevel
    c.fillStyle = 'rgba(60,30,10,.08)';
    c.fillRect(tx, ty + hh - 0.45, hw, 0.45);
  }
  // subtle tile seam lines drawn BEFORE puzzle tabs so seams never slice through tabs
  c.strokeStyle = 'rgba(74,52,38,.20)';
  c.lineWidth = 0.18;
  room_line(c, mx + hw, my, mx + hw, my + mh);
  room_line(c, mx, my + hh, mx + mw, my + hh);
  // interlocking puzzle tabs
  const tabs = [
    [mx + hw + 0.55, my + hh * 0.5, cols[0], -PI * 0.55, PI * 0.55],
    [mx + hw - 0.55, my + hh * 1.5, cols[3], PI * 0.45, PI * 1.55],
    [mx + hw * 0.5, my + hh - 0.55, cols[2], PI * 0.95, PI * 2.05],
    [mx + hw * 1.5, my + hh + 0.55, cols[1], -PI * 0.05, PI * 1.05],
  ];
  for (const tb of tabs) {
    room_circ(c, tb[0], tb[1], 0.82);
    c.fillStyle = tb[2];
    c.fill();
    c.beginPath();
    c.arc(tb[0], tb[1], 0.82, tb[3], tb[4]);
    c.strokeStyle = 'rgba(74,52,38,.20)';
    c.lineWidth = 0.18;
    c.stroke();
  }
  c.restore();

  // outer mat contour
  room_rr(c, mx, my, mw, mh, 1.7);
  c.strokeStyle = 'rgba(74,52,38,.36)';
  c.lineWidth = 0.28;
  c.stroke();

  // striped soft toddler beach ball
  const ballX = m.x + mw * 0.34, ballY = m.y + 1.55, br = 1.65;
  room_ell(c, ballX + 0.15, ballY + br - 0.1, br * 0.95, 0.45);
  c.fillStyle = room_SHAD;
  c.fill();
  c.save();
  room_circ(c, ballX, ballY, br);
  c.fillStyle = '#fffaf0';
  c.fill();
  c.clip();
  // colorful vibrant beach-ball panels (orange, sunny yellow, teal)
  room_ell(c, ballX - 1.1, ballY - 0.1, br * 0.65, br * 1.12, -0.22);
  c.fillStyle = '#f97316';
  c.fill();
  room_ell(c, ballX + 1.05, ballY + 0.1, br * 0.68, br * 1.12, 0.22);
  c.fillStyle = '#2fb5a5';
  c.fill();
  room_ell(c, ballX + 0.02, ballY + 0.08, br * 0.48, br * 1.15, 0.08);
  c.fillStyle = '#fde047';
  c.fill();
  // subtle panel seams
  c.strokeStyle = 'rgba(74,52,38,.28)';
  c.lineWidth = 0.18;
  room_ell(c, ballX + 0.02, ballY + 0.08, br * 0.48, br * 1.15, 0.08);
  c.stroke();
  // cute top center cap button
  room_circ(c, ballX - 0.12, ballY - 0.45, 0.34);
  c.fillStyle = '#fffaf0';
  c.fill();
  c.strokeStyle = 'rgba(74,52,38,.35)';
  c.lineWidth = 0.16;
  c.stroke();
  // crisp cel-shaded bottom-right crescent
  c.strokeStyle = 'rgba(74,52,38,.22)';
  c.lineWidth = 0.65;
  c.beginPath();
  c.arc(ballX, ballY, br - 0.15, -0.1, PI * 0.82);
  c.stroke();
  // glossy top-left dot
  room_ell(c, ballX - 0.62, ballY - 0.72, 0.48, 0.26, -0.5);
  c.fillStyle = 'rgba(255,255,255,.78)';
  c.fill();
  c.restore();
  room_circ(c, ballX, ballY, br);
  c.strokeStyle = room_INK;
  c.lineWidth = 0.26;
  c.stroke();

  // cute wooden stacking rings on left edge of play mat
  const stX = m.x - mw * 0.36, stY = m.y + 2.3;
  room_ell(c, stX, stY + 0.35, 1.5, 0.42);
  c.fillStyle = room_SHAD;
  c.fill();
  const sCols = ['#ec5fa0', '#f97316', '#fde047', '#2fb5a5'];
  for (let i = 0; i < 4; i++) {
    const rw = 1.45 - i * 0.22;
    room_ell(c, stX, stY - i * 0.58, rw, 0.42);
    c.fillStyle = sCols[i];
    c.fill();
    c.strokeStyle = room_INK;
    c.lineWidth = 0.2;
    c.stroke();
  }
  room_circ(c, stX, stY - 2.35, 0.45);
  c.fillStyle = '#6bbcf0';
  c.fill();
  c.strokeStyle = room_INK;
  c.lineWidth = 0.2;
  c.stroke();

  c.restore();
}

function room_ensureStatic() {
  if (typeof document === 'undefined' || typeof document.createElement !== 'function') return false;
  const key = L.W + 'x' + L.H + '@' + Math.round(KS * 100);
  if (room_cache.key === key && room_cache.cv) return true;
  const cvOff = room_cache.cv || document.createElement('canvas');
  if (!cvOff || typeof cvOff.getContext !== 'function') return false;
  const octx = cvOff.getContext('2d');
  if (!octx) return false;
  cvOff.width = Math.max(1, Math.round(L.W * KS));
  cvOff.height = Math.max(1, Math.round(L.H * KS));
  octx.setTransform(KS, 0, 0, KS, 0, 0);
  room_paintStatic(octx);
  room_cache.cv = cvOff;
  room_cache.ctx = octx;
  room_cache.key = key;
  return true;
}

// ---------- drawing: room ----------
function drawRoom() {
  const { W, H, wallY } = L;
  const f = G.idle ? 0.2 : G.t / DAYLEN;

  // bleed fill behind cache so screen-shake never exposes edges
  ctx.fillStyle = '#ffe3bf';
  ctx.fillRect(-3, -3, W + 6, wallY + 4);
  ctx.fillStyle = '#e2ad72';
  ctx.fillRect(-3, wallY, W + 6, H - wallY + 6);

  if (room_ensureStatic()) {
    ctx.drawImage(room_cache.cv, 0, 0, W, H);
  } else {
    room_paintStatic(ctx);
  }

  // --- WINDOW: the sky is the clock ---
  const w = L.win;
  let a = 0, b = 0, k = 0;
  if (f >= 0.75) { a = 1; b = 2; k = Math.min(1, (f - 0.75) / 0.2); }
  else if (f >= 0.45) { b = 1; k = (f - 0.45) / 0.3; }

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // soft drop shadow behind window frame
  rr(w.x - 0.45, w.y + 0.4, w.w + 1.15, w.h + 1.15, 1.0);
  fill('rgba(74,52,38,.14)');

  // clipped window glass interior
  ctx.save();
  rr(w.x, w.y, w.w, w.h, 0.7);
  ctx.clip();

  const skyTop = mix(SKY[a][0], SKY[b][0], k);
  const skyBot = mix(SKY[a][1], SKY[b][1], k);
  const g = ctx.createLinearGradient(0, w.y, 0, w.y + w.h);
  g.addColorStop(0, skyTop);
  g.addColorStop(1, skyBot);
  ctx.fillStyle = g;
  ctx.fillRect(w.x, w.y, w.w, w.h);

  // sun / moon + stars
  if (f > 0.76) {
    const nightA = Math.min(1, (f - 0.76) * 5);
    ctx.fillStyle = 'rgba(255,252,230,' + nightA + ')';
    for (let i = 0; i < 8; i++) {
      const sx = w.x + ((i * 37 + 13) % 10) / 10 * (w.w - 1.4) + 0.7;
      const sy = w.y + ((i * 53 + 7) % 10) / 10 * (w.h * 0.62) + 0.7;
      const sr = 0.2 + 0.1 * Math.sin(now * 3.4 + i * 1.7);
      circ(sx, sy, sr);
      ctx.fill();
    }
    const mx = w.x + w.w * 0.7, my = w.y + w.h * clamp(1.42 - f * 1.15, 0.25, 0.85);
    // soft moon glow rings (no radialGradient for headless bot-test compatibility)
    circ(mx, my, 2.5); fill('rgba(255,248,214,' + (0.14 * nightA) + ')');
    circ(mx, my, 1.9); fill('rgba(255,248,214,' + (0.20 * nightA) + ')');
    circ(mx, my, 1.45); fill('#fff8d6');
    circ(mx + 0.62, my - 0.35, 1.25); fill(skyTop);
  } else {
    const sunX = w.x + w.w * (0.28 + f * 0.22);
    const sunY = w.y + w.h * (0.24 + f * 0.92);
    const warm = f > 0.45;
    circ(sunX, sunY, 3.0); fill(warm ? 'rgba(255,180,90,.22)' : 'rgba(255,235,130,.22)');
    circ(sunX, sunY, 2.3); fill(warm ? 'rgba(255,180,90,.30)' : 'rgba(255,235,130,.32)');
    circ(sunX, sunY, 1.75); fill(warm ? '#ffb347' : '#fde047');
    circ(sunX - 0.45, sunY - 0.45, 0.55); fill('rgba(255,255,240,.55)');
  }

  // drifting fluffy clouds
  const cloudCol = f > 0.78 ? 'rgba(130,145,195,.36)' : f > 0.48 ? 'rgba(255,222,190,.82)' : 'rgba(255,255,255,.86)';
  ctx.fillStyle = cloudCol;
  for (let i = 0; i < 2; i++) {
    const cx = w.x + ((now * 0.42 + i * 7.5) % (w.w + 8)) - 4;
    const cy = w.y + 2.4 + i * 2.8;
    ell(cx, cy, 2.1, 0.78); ctx.fill();
    circ(cx - 0.9, cy - 0.35, 0.85); ctx.fill();
    circ(cx + 0.55, cy - 0.5, 1.05); ctx.fill();
  }

  // distant cozy rolling hills & tiny neighbor house roofline at bottom of window
  const hillCol = f > 0.76 ? '#1f2952' : f > 0.48 ? '#9c6878' : '#8fd182';
  const hillCol2 = f > 0.76 ? '#161f42' : f > 0.48 ? '#7c4d66' : '#6cb968';
  ell(w.x + w.w * 0.25, w.y + w.h + 0.5, w.w * 0.55, 2.7); fill(hillCol);
  ell(w.x + w.w * 0.8, w.y + w.h + 0.7, w.w * 0.55, 2.5); fill(hillCol2);
  // tiny distant house silhouette with warm glowing windows at dusk/night
  const hx = w.x + w.w * 0.68, hy = w.y + w.h - 1.9;
  ctx.fillStyle = f > 0.75 ? '#1b2244' : f > 0.48 ? '#874c5b' : '#e8a87c';
  ctx.fillRect(hx, hy, 2.3, 1.9);
  ctx.beginPath(); ctx.moveTo(hx - 0.35, hy); ctx.lineTo(hx + 1.15, hy - 1.1); ctx.lineTo(hx + 2.65, hy); ctx.closePath();
  fill(f > 0.75 ? '#2b2442' : '#d65a47');
  if (f > 0.58) {
    ctx.fillStyle = '#fde047';
    ctx.fillRect(hx + 0.4, hy + 0.45, 0.55, 0.55);
    ctx.fillRect(hx + 1.35, hy + 0.45, 0.55, 0.55);
  }

  // subtle diagonal glass shine
  ctx.fillStyle = 'rgba(255,255,255,.16)';
  ctx.beginPath();
  ctx.moveTo(w.x + 1.2, w.y); ctx.lineTo(w.x + 3.4, w.y);
  ctx.lineTo(w.x, w.y + 4.4); ctx.lineTo(w.x, w.y + 2.2);
  ctx.closePath(); ctx.fill();

  // charming side curtains tucked neatly inside upper corners
  const curW = w.w * 0.22;
  for (const side of [0, 1]) {
    ctx.beginPath();
    if (side === 0) {
      ctx.moveTo(w.x, w.y);
      ctx.lineTo(w.x + curW, w.y);
      ctx.quadraticCurveTo(w.x + curW * 0.7, w.y + w.h * 0.38, w.x, w.y + w.h * 0.56);
    } else {
      ctx.moveTo(w.x + w.w, w.y);
      ctx.lineTo(w.x + w.w - curW, w.y);
      ctx.quadraticCurveTo(w.x + w.w - curW * 0.7, w.y + w.h * 0.38, w.x + w.w, w.y + w.h * 0.56);
    }
    ctx.closePath();
    fill('#2fb5a5');
    stroke(room_INK, 0.22);
  }
  ctx.restore(); // end glass clip

  // window mullions + chunky warm-white frame
  ctx.strokeStyle = '#fff9f0';
  ctx.lineWidth = 0.65;
  line(w.x + w.w / 2, w.y, w.x + w.w / 2, w.y + w.h);
  line(w.x, w.y + w.h / 2, w.x + w.w, w.y + w.h / 2);
  ctx.strokeStyle = 'rgba(74,52,38,.25)';
  ctx.lineWidth = 0.16;
  line(w.x + w.w / 2 + 0.3, w.y + 0.3, w.x + w.w / 2 + 0.3, w.y + w.h - 0.3);
  line(w.x + 0.3, w.y + w.h / 2 + 0.3, w.x + w.w - 0.3, w.y + w.h / 2 + 0.3);

  rr(w.x, w.y, w.w, w.h, 0.75);
  stroke('#fff9f0', 1.15);
  rr(w.x - 0.55, w.y - 0.55, w.w + 1.1, w.h + 1.1, 1.0);
  stroke(room_INK, 0.3);

  // chunky window sill
  rr(w.x - 1.15, w.y + w.h + 0.05, w.w + 2.3, 1.35, 0.55);
  fill('#fff9f0');
  // bottom shade on sill
  rr(w.x - 1.0, w.y + w.h + 0.85, w.w + 2.0, 0.45, 0.25);
  fill('#e5d6c3');
  rr(w.x - 1.15, w.y + w.h + 0.05, w.w + 2.3, 1.35, 0.55);
  stroke(room_INK, 0.28);

  // tiny cute potted cactus on right end of window sill
  const cx = w.x + w.w - 1.1, cy = w.y + w.h + 0.05;
  rr(cx - 0.55, cy - 2.15, 1.1, 1.35, 0.5); fill('#66bb6a'); stroke(room_INK, 0.2);
  circ(cx, cy - 2.25, 0.28); fill('#ec5fa0');
  ctx.beginPath(); ctx.moveTo(cx - 0.75, cy - 1.05); ctx.lineTo(cx + 0.75, cy - 1.05); ctx.lineTo(cx + 0.55, cy); ctx.lineTo(cx - 0.55, cy); ctx.closePath();
  fill('#e07a47'); stroke(room_INK, 0.2);

  // --- SOFT SUNBEAM THROUGH WINDOW (day & golden sunset) ---
  if (f < 0.78) {
    const beamA = f < 0.45 ? 0.10 : lerp(0.14, 0, (f - 0.45) / 0.33);
    const beamCol = f > 0.42 ? 'rgba(255,195,120,' + beamA + ')' : 'rgba(255,250,220,' + beamA + ')';
    ctx.fillStyle = beamCol;
    ctx.beginPath();
    ctx.moveTo(w.x + 0.5, w.y + w.h + 1.4);
    ctx.lineTo(w.x + w.w - 0.5, w.y + w.h + 1.4);
    ctx.lineTo(w.x + w.w + 7.5, wallY + 7.5);
    ctx.lineTo(w.x + 2.5, wallY + 7.5);
    ctx.closePath();
    ctx.fill();
  }

  // --- HANGING CEILING PENDANT LAMP + WARM EVENING GLOW ---
  const lampX = W < 80 ? 34.4 : 49.4;
  const lampY = W < 80 ? 4.8 : 5.6;
  const glow = clamp((f - 0.38) / 0.36, 0, 1);

  if (glow > 0.02) {
    // warm golden light cone brightening as evening arrives
    const lg = ctx.createLinearGradient(lampX, lampY, lampX, wallY + 18);
    lg.addColorStop(0, 'rgba(255,234,142,' + (0.42 * glow).toFixed(3) + ')');
    lg.addColorStop(0.55, 'rgba(255,214,115,' + (0.18 * glow).toFixed(3) + ')');
    lg.addColorStop(1, 'rgba(255,214,115,0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.moveTo(lampX - 2.6, lampY + 0.3);
    ctx.lineTo(lampX + 2.6, lampY + 0.3);
    ctx.lineTo(lampX + 20, wallY + 18);
    ctx.lineTo(lampX - 20, wallY + 18);
    ctx.closePath();
    ctx.fill();
    // cozy soft bulb glow rings
    circ(lampX, lampY + 0.55, 2.8);
    fill('rgba(255,244,175,' + (0.24 * glow).toFixed(3) + ')');
    circ(lampX, lampY + 0.55, 1.85);
    fill('rgba(255,250,205,' + (0.34 * glow).toFixed(3) + ')');
  }

  // ceiling mount & cord
  rr(lampX - 1.1, -0.3, 2.2, 1.0, 0.4); fill('#4a3426');
  ctx.strokeStyle = room_INK; ctx.lineWidth = 0.28;
  line(lampX, 0.6, lampX, lampY - 2.2);

  // glowing bulb peeking below dome
  circ(lampX, lampY + 0.35, 0.85);
  fill(glow > 0.05 ? '#fff7b0' : '#f3ead8');
  stroke(room_INK, 0.2);

  // rounded cozy pendant dome shade
  ctx.beginPath();
  ctx.moveTo(lampX - 3.0, lampY + 0.2);
  ctx.quadraticCurveTo(lampX - 2.8, lampY - 2.35, lampX, lampY - 2.4);
  ctx.quadraticCurveTo(lampX + 2.8, lampY - 2.35, lampX + 3.0, lampY + 0.2);
  ctx.closePath();
  fill('#fde047');
  // bottom-right shade on dome
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(217,119,6,.25)';
  ctx.fillRect(lampX + 0.4, lampY - 2.5, 3.0, 3.0);
  // top-left highlight
  ell(lampX - 1.1, lampY - 1.2, 0.9, 0.45, -0.45);
  fill('rgba(255,255,255,.55)');
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(lampX - 3.0, lampY + 0.2);
  ctx.quadraticCurveTo(lampX - 2.8, lampY - 2.35, lampX, lampY - 2.4);
  ctx.quadraticCurveTo(lampX + 2.8, lampY - 2.35, lampX + 3.0, lampY + 0.2);
  ctx.closePath();
  stroke(room_INK, 0.28);

  // cap knob at top of dome
  rr(lampX - 0.55, lampY - 2.8, 1.1, 0.65, 0.25); fill('#f97316'); stroke(room_INK, 0.22);

  // live wall clock hands in landscape (tracks 16:00 -> 19:00 matching HUD clock!)
  if (W >= 80) {
    const cx = 82.0, cy = 7.6;
    const mins = clamp(f * 180, 0, 180);
    const hrA = -PI / 2 + ((4 + mins / 60) / 12) * TAU;
    const minA = -PI / 2 + ((mins % 60) / 60) * TAU;
    ctx.strokeStyle = room_INK;
    ctx.lineWidth = 0.28;
    line(cx, cy, cx + Math.cos(hrA) * 0.92, cy + Math.sin(hrA) * 0.92);
    ctx.lineWidth = 0.21;
    line(cx, cy, cx + Math.cos(minA) * 1.32, cy + Math.sin(minA) * 1.32);
    circ(cx, cy, 0.24);
    fill('#f97316');
  }

  ctx.restore();
}

function drawPuddle(p) {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  if (p.kind === 'juice') {
    const r = p.r;
    const h = room_hash(Math.round(p.x * 10), Math.round(p.y * 10));
    const drawSplash = (ox, oy, sc) => {
      ell(p.x + ox, p.y + oy, r * 0.98 * sc, r * 0.36 * sc);
      ctx.fill();
      ell(p.x + ox + r * 0.54 * sc, p.y + oy + r * 0.14 * sc, r * 0.48 * sc, r * 0.18 * sc, 0.1);
      ctx.fill();
      ell(p.x + ox - r * 0.56 * sc, p.y + oy - r * 0.11 * sc, r * 0.42 * sc, r * 0.16 * sc, -0.14);
      ctx.fill();
      ell(p.x + ox + r * 0.15 * sc, p.y + oy - r * 0.17 * sc, r * 0.38 * sc, r * 0.14 * sc);
      ctx.fill();
    };
    // darker wet meniscus rim
    ctx.fillStyle = 'rgba(217,86,18,.48)';
    drawSplash(0.06, 0.14, 1.04);
    // translucent vibrant orange juice body (floor grain subtly visible through!)
    ctx.fillStyle = 'rgba(249,115,22,.74)';
    drawSplash(0, 0, 1.0);
    // bright sunlit juice highlight wash
    ell(p.x - r * 0.18, p.y - r * 0.05, r * 0.52, r * 0.17);
    fill('rgba(253,186,116,.45)');

    // crisp satellite splash droplets around the puddle
    const drops = [
      [r * (1.06 + h * 0.15), -r * 0.18, r * 0.17, r * 0.08],
      [-r * 1.02, r * 0.19, r * 0.15, r * 0.07],
      [r * 0.72, -r * 0.30, r * 0.11, r * 0.06],
      [-r * 0.38, r * 0.34, r * 0.13, r * 0.06],
    ];
    for (const d of drops) {
      ell(p.x + d[0], p.y + d[1], d[2], d[3]);
      fill('rgba(249,115,22,.82)');
    }

    // sharp curved liquid specular gleams
    ctx.strokeStyle = 'rgba(255,255,255,.78)';
    ctx.lineWidth = 0.24;
    ctx.beginPath();
    ctx.ellipse(p.x - r * 0.22, p.y - r * 0.04, r * 0.56, r * 0.19, 0, PI * 1.08, PI * 1.48);
    ctx.stroke();
    ctx.lineWidth = 0.18;
    ctx.beginPath();
    ctx.ellipse(p.x + r * 0.52, p.y + r * 0.13, r * 0.28, r * 0.09, 0.1, PI * 1.05, PI * 1.55);
    ctx.stroke();
  } else {
    // soapy foam puddle: translucent wet base + fluffy iridescent bubble cluster
    ell(p.x, p.y + 0.1, p.r * 1.05, p.r * 0.44);
    fill('rgba(186,230,253,.45)');
    for (let i = 0; i < 9; i++) {
      const a = i * 0.78 + (p.x % 3);
      const q = i === 0 ? 0 : p.r * (0.28 + 0.56 * ((i * 7) % 5) / 5);
      const bx = p.x + Math.cos(a) * q;
      const by = p.y + Math.sin(a) * q * 0.42 - 0.55;
      const br = (i === 0 ? 1.45 : 0.95 + 0.35 * ((i * 3) % 3) / 2) + 0.18 * Math.sin(now * 3.2 + i * 1.4);
      circ(bx, by, br);
      fill('rgba(255,255,255,.94)');
      // soft sky-blue lower shade inside bubble
      ctx.save();
      circ(bx, by, br);
      ctx.clip();
      circ(bx + br * 0.25, by + br * 0.35, br * 0.9);
      fill('rgba(107,188,240,.28)');
      ctx.restore();
      circ(bx, by, br);
      stroke('rgba(107,188,240,.85)', 0.18);
      // crisp white bubble gleam
      circ(bx - br * 0.34, by - br * 0.34, br * 0.24);
      fill('#ffffff');
    }
  }
  ctx.restore();
}

// ---------- drawing: furniture ----------
function shadow(x, y, rx) {
  ell(x + 0.15, y + 0.18, rx * 1.08, 1.25);
  fill(room_SHAD_SOFT);
  ell(x, y + 0.05, rx * 0.92, 0.95);
  fill(room_SHAD);
}

function drawFridge(s) {
  const x = s.x, y = s.y;
  shadow(x, y, 6.2);
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // little dark rubber feet
  rr(x - 4.5, y - 0.8, 1.8, 0.9, 0.35); fill('#5c4433'); stroke(room_INK, 0.24);
  rr(x + 2.7, y - 0.8, 1.8, 0.9, 0.35); fill('#5c4433'); stroke(room_INK, 0.24);

  // rounded retro-modern white body with cool grey shade & top-left highlight
  rr(x - 5.25, y - 22, 10.5, 21.6, 1.7);
  fill('#f8fafc');
  ctx.save();
  ctx.clip();
  // cool grey right & bottom cel-shade
  ctx.fillStyle = '#d8e2ec';
  ctx.fillRect(x + 1.8, y - 22, 3.8, 22);
  ctx.fillRect(x - 5.5, y - 2.3, 11.0, 2.3);
  // deeper cool grey bevel on far right edge
  ctx.fillStyle = '#c2cfdd';
  ctx.fillRect(x + 3.8, y - 22, 1.6, 22);
  // soft glossy top-left highlight strip
  rr(x - 4.4, y - 21.2, 1.8, 19.2, 0.9);
  fill('rgba(255,255,255,.92)');
  // subtle top bevel
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - 5.5, y - 22, 11, 0.9);
  ctx.restore();

  // freezer / fridge door seam
  ctx.strokeStyle = room_INK;
  ctx.lineWidth = 0.28;
  line(x - 5.1, y - 15.0, x + 5.1, y - 15.0);
  ctx.strokeStyle = 'rgba(255,255,255,.85)';
  ctx.lineWidth = 0.22;
  line(x - 4.8, y - 14.68, x + 4.8, y - 14.68);

  // main outline
  rr(x - 5.25, y - 22, 10.5, 21.6, 1.7);
  stroke(room_INK, 0.32);

  // chunky handles with highlight
  for (const [hy, hh] of [[y - 20.1, 3.7], [y - 13.4, 5.8]]) {
    rr(x + 3.15, hy + 0.2, 0.95, hh, 0.45); fill('rgba(74,52,38,.18)');
    rr(x + 2.95, hy, 0.95, hh, 0.45); fill('#94a3b8');
    rr(x + 3.1, hy + 0.35, 0.3, hh - 0.7, 0.15); fill('#e2e8f0');
    rr(x + 2.95, hy, 0.95, hh, 0.45); stroke(room_INK, 0.24);
  }

  // cute child's drawing pinned to fridge door
  ctx.save();
  ctx.translate(x - 1.85, y - 10.2);
  ctx.rotate(-0.07);
  rr(-1.95, -2.3, 3.9, 4.6, 0.28); fill('rgba(74,52,38,.14)');
  rr(-2.05, -2.4, 3.9, 4.6, 0.28); fill('#fffdf7'); stroke('rgba(74,52,38,.3)', 0.18);
  // tiny house & sun doodle inside drawing
  circ(-1.05, -1.35, 0.45); fill('#fde047');
  ctx.fillStyle = '#f9a8d4'; ctx.fillRect(-0.5, -0.35, 1.6, 1.45);
  ctx.beginPath(); ctx.moveTo(-0.8, -0.35); ctx.lineTo(0.3, -1.3); ctx.lineTo(1.4, -0.35); ctx.closePath(); fill('#ec5fa0');
  ctx.fillStyle = '#66bb6a'; ctx.fillRect(-1.7, 1.1, 3.2, 0.75);
  // red round magnet holding drawing
  circ(-0.1, -2.2, 0.56); fill('#ef4444'); stroke(room_INK, 0.2);
  circ(-0.28, -2.38, 0.16); fill('rgba(255,255,255,.75)');
  ctx.restore();

  // sunny yellow sticky note + teal magnet + freezer magnets
  ctx.save();
  ctx.translate(x - 1.5, y - 4.4);
  ctx.rotate(0.08);
  rr(-1.3, -1.2, 2.6, 2.3, 0.2); fill('#fde047'); stroke('rgba(74,52,38,.28)', 0.18);
  ctx.strokeStyle = 'rgba(74,52,38,.35)'; ctx.lineWidth = 0.18;
  line(-0.85, -0.25, 0.85, -0.25); line(-0.85, 0.35, 0.55, 0.35);
  circ(0, -1.05, 0.48); fill('#2fb5a5'); stroke(room_INK, 0.2);
  ctx.restore();

  // freezer star magnet & blue dot magnet
  star(x - 2.3, y - 18.2, 0.78, 0.2); fill('#fde047'); stroke(room_INK, 0.18);
  circ(x + 0.55, y - 18.4, 0.52); fill('#6bbcf0'); stroke(room_INK, 0.2);

  // --- COFFEE MUG ON TOP ---
  const ready = G.coffee <= 0;
  const my = y - 23.75 - (ready ? Math.abs(Math.sin(now * 4)) * 0.85 : 0);

  if (ready) {
    // warm welcoming halo behind ready coffee
    circ(x, my, 3.1 + Math.sin(now * 5) * 0.25);
    fill('rgba(253,224,71,.22)');
  }

  ctx.save();
  ctx.globalAlpha = ready ? 1 : 0.4;
  // mug shadow on fridge roof
  ell(x - 0.1, y - 22.05, 1.7, 0.35); fill('rgba(74,52,38,.18)');

  // mug handle
  ctx.beginPath();
  ctx.arc(x + 1.45, my + 0.05, 0.92, -1.25, 1.25);
  stroke(room_INK, 0.62);
  ctx.beginPath();
  ctx.arc(x + 1.45, my + 0.05, 0.92, -1.2, 1.2);
  stroke('#f97316', 0.3);

  // mug cup body
  rr(x - 1.7, my - 1.45, 3.1, 3.0, 0.65);
  fill('#fffaf0');
  ctx.save();
  ctx.clip();
  // orange cheerful band + right shade
  ctx.fillStyle = '#f97316';
  ctx.fillRect(x - 1.8, my - 0.15, 3.3, 1.15);
  ctx.fillStyle = 'rgba(74,52,38,.16)';
  ctx.fillRect(x + 0.5, my - 1.6, 1.1, 3.3);
  // highlight
  rr(x - 1.3, my - 1.0, 0.42, 2.0, 0.2);
  fill('rgba(255,255,255,.55)');
  ctx.restore();
  rr(x - 1.7, my - 1.45, 3.1, 3.0, 0.65);
  stroke(room_INK, 0.28);

  // rich coffee inside rim
  ell(x - 0.15, my - 1.15, 1.25, 0.36);
  fill('#6b3a16');

  // curling steam wisps when ready
  if (ready) {
    ctx.strokeStyle = 'rgba(255,255,255,.92)';
    ctx.lineWidth = 0.34;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      for (let j = 0; j <= 6; j++) {
        ctx.lineTo(x - 0.15 + i * 0.72 + Math.sin(now * 5.2 + j * 0.85 + i * 1.4) * 0.35, my - 1.9 - j * 0.42);
      }
      ctx.stroke();
    }
  }
  ctx.restore();

  // cooldown ring when coffee is brewing (high contrast on both wall and wood floor)
  if (!ready) {
    const pct = clamp(1 - G.coffee / 30, 0, 1);
    circ(x, my, 2.55);
    fill('rgba(43,45,66,.22)');
    circ(x, my, 2.45);
    stroke('rgba(74,52,38,.58)', 0.62);
    ctx.beginPath();
    ctx.arc(x, my, 2.45, -PI / 2, -PI / 2 + TAU * pct);
    stroke('#fde047', 0.56);
    ctx.beginPath();
    ctx.arc(x, my, 2.45, -PI / 2, -PI / 2 + TAU * pct);
    stroke('#f97316', 0.24);
  }
  ctx.restore();
}

function drawHamper(s) {
  const x = s.x, y = s.y, n = Math.min(G.pile, 10), b = G.pileB;
  const warn = G.pile >= 8;
  const warnFlash = warn && Math.sin(now * 10) > 0;
  shadow(x, y, 6.6);

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // --- PILE OF CRUMPLED LAUNDRY (colorful layered mound!) ---
  const slots = [
    [-2.7, 0.0, 2.5, 1.35, -0.18],
    [ 2.5, 0.1, 2.5, 1.35,  0.16],
    [ 0.0, 0.5, 2.7, 1.45,  0.04],
    [-2.2, 1.2, 2.35, 1.35, -0.22],
    [ 2.1, 1.3, 2.35, 1.35,  0.2],
    [-0.1, 1.9, 2.55, 1.4,  -0.06],
    [-1.7, 2.7, 2.2, 1.3,   -0.16],
    [ 1.6, 2.8, 2.2, 1.3,    0.18],
    [ 0.0, 3.6, 2.35, 1.32,  0.05],
    [ 0.2, 4.4, 2.15, 1.25, -0.12],
  ];
  for (let i = 0; i < n; i++) {
    const sl = slots[i];
    const px = x + sl[0];
    const py = y - 10.25 - sl[1] - (i === n - 1 ? b * 1.35 : i >= n - 2 ? b * 0.65 : 0);
    const col = room_PILE_COLS[i % room_PILE_COLS.length];
    const rx = sl[2], ry = sl[3], rot = sl[4];
    const bump = (i % 2 ? 1 : -1) * 0.16;

    const clothPath = () => {
      ctx.beginPath();
      ctx.moveTo(-rx * 0.96, ry * 0.12);
      ctx.bezierCurveTo(-rx * 1.04, -ry * 0.72, -rx * 0.42, -ry * (1.06 + bump), 0, -ry * (0.94 - bump * 0.5));
      ctx.bezierCurveTo(rx * 0.46, -ry * (1.08 - bump), rx * 1.04, -ry * 0.68, rx * 0.98, ry * 0.16);
      ctx.bezierCurveTo(rx * 0.94, ry * 0.96, rx * 0.36, ry * 1.04, 0, ry * 0.96);
      ctx.bezierCurveTo(-rx * 0.42, ry * 1.04, -rx * 0.94, ry * 0.92, -rx * 0.96, ry * 0.12);
      ctx.closePath();
    };

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rot);
    clothPath();
    fill(col);
    ctx.save();
    ctx.clip();
    // cel highlight top-left & shade bottom-right
    ell(-rx * 0.3, -ry * 0.42, rx * 0.74, ry * 0.46);
    fill('rgba(255,252,240,.34)');
    ell(rx * 0.22, ry * 0.58, rx * 0.98, ry * 0.62);
    fill('rgba(60,28,12,.22)');
    // fabric stripes or polka dot on alternating items for cozy laundry variety
    if (i % 3 === 1) {
      ctx.fillStyle = 'rgba(255,255,255,.36)';
      ctx.fillRect(-rx, -0.24, rx * 2, 0.44);
    } else if (i % 3 === 2) {
      ctx.fillStyle = 'rgba(255,255,255,.32)';
      circ(-rx * 0.35, -0.1, 0.26); ctx.fill();
      circ(rx * 0.32, 0.12, 0.24); ctx.fill();
    }
    ctx.restore();
    // soft rumpled fabric crease lines
    ctx.strokeStyle = 'rgba(74,52,38,.36)';
    ctx.lineWidth = 0.19;
    ctx.beginPath();
    ctx.moveTo(-rx * 0.48, -ry * 0.12);
    ctx.quadraticCurveTo(0, ry * 0.36, rx * 0.46, -ry * 0.08);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-rx * 0.22, -ry * 0.55);
    ctx.quadraticCurveTo(rx * 0.08, -ry * 0.28, rx * 0.28, -ry * 0.48);
    ctx.stroke();
    clothPath();
    stroke(room_INK, 0.26);
    ctx.restore();
  }

  // --- WOVEN WICKER BASKET BODY ---
  const bPath = () => {
    ctx.beginPath();
    ctx.moveTo(x - 5.5, y - 9.1);
    ctx.lineTo(x + 5.5, y - 9.1);
    ctx.lineTo(x + 4.35, y - 0.6);
    ctx.quadraticCurveTo(x + 4.25, y, x + 3.55, y);
    ctx.lineTo(x - 3.55, y);
    ctx.quadraticCurveTo(x - 4.25, y, x - 4.35, y - 0.6);
    ctx.closePath();
  };

  bPath();
  fill(warnFlash ? '#ec6a56' : '#d89a55');

  ctx.save();
  ctx.clip();
  // top-left warm highlight & right/bottom rattan shade
  ctx.fillStyle = warnFlash ? 'rgba(255,220,200,.25)' : '#edc082';
  ctx.fillRect(x - 5.6, y - 9.2, 3.0, 9.5);
  ctx.fillStyle = warnFlash ? 'rgba(150,25,20,.28)' : 'rgba(135,75,24,.28)';
  ctx.fillRect(x + 1.8, y - 9.2, 4.0, 9.5);
  ctx.fillRect(x - 5.6, y - 1.5, 11.2, 1.6);

  // horizontal wicker bands & alternating weave
  ctx.strokeStyle = warnFlash ? 'rgba(120,28,20,.45)' : 'rgba(125,70,25,.48)';
  ctx.lineWidth = 0.24;
  for (let i = 1; i < 4; i++) {
    const wy = y - 9.1 + i * 2.25;
    line(x - 5.8, wy, x + 5.8, wy);
    // warm weave highlight right under each band
    ctx.strokeStyle = 'rgba(255,242,215,.26)';
    ctx.lineWidth = 0.16;
    line(x - 5.6, wy + 0.28, x + 5.6, wy + 0.28);
    ctx.strokeStyle = warnFlash ? 'rgba(120,28,20,.45)' : 'rgba(125,70,25,.48)';
    ctx.lineWidth = 0.24;
  }
  for (let i = -2; i <= 2; i++) {
    line(x + i * 2.1, y - 9.1, x + i * 1.68, y);
  }
  // cozy dark shadow right under basket rim
  ctx.fillStyle = 'rgba(74,52,38,.22)';
  ctx.fillRect(x - 5.8, y - 9.1, 11.6, 0.85);
  ctx.restore();

  bPath();
  stroke(room_INK, 0.32);

  // cute oval side handle cutouts
  for (const sd of [-1, 1]) {
    rr(x + sd * 3.15 - 0.85, y - 7.35, 1.7, 0.72, 0.35);
    fill('#6b4220');
    stroke(room_INK, 0.2);
  }

  // chunky braided top rim
  rr(x - 6.1, y - 10.2, 12.2, 1.85, 0.9);
  fill(warnFlash ? '#d65341' : '#c07e3b');
  ctx.save();
  ctx.clip();
  ctx.fillStyle = warnFlash ? 'rgba(255,220,200,.25)' : '#e3a862';
  ctx.fillRect(x - 6.1, y - 10.2, 12.2, 0.65);
  ctx.strokeStyle = 'rgba(74,52,38,.3)';
  ctx.lineWidth = 0.22;
  for (let rx = x - 5.2; rx <= x + 5.2; rx += 1.55) {
    line(rx, y - 10.2, rx + 0.65, y - 8.35);
  }
  ctx.restore();
  rr(x - 6.1, y - 10.2, 12.2, 1.85, 0.9);
  stroke(room_INK, 0.32);

  // cute sleeve & sock peeking over the rim when pile grows!
  if (n >= 3) {
    ctx.save();
    ctx.translate(x - 3.9, y - 9.45);
    ctx.rotate(0.28);
    rr(-0.7, -0.4, 1.45, 2.15, 0.55);
    fill('#6bbcf0');
    stroke(room_INK, 0.24);
    ctx.restore();
  }
  if (n >= 5) {
    ctx.save();
    ctx.translate(x + 2.4, y - 9.35);
    ctx.rotate(-0.32);
    rr(-0.55, -0.35, 1.15, 1.75, 0.45);
    fill('#fde047');
    ctx.fillStyle = '#fffaf0';
    ctx.fillRect(-0.45, 0.75, 0.95, 0.38);
    rr(-0.55, -0.35, 1.15, 1.75, 0.45);
    stroke(room_INK, 0.22);
    ctx.restore();
  }

  // --- STINK LINES (>= 7) ---
  if (G.pile >= 7) {
    const topY = y - 11.4 - slots[n - 1][1] - 1.1;
    ctx.strokeStyle = 'rgba(116,184,22,.88)';
    ctx.lineWidth = 0.38;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      for (let j = 0; j <= 6; j++) {
        ctx.lineTo(x + i * 2.8 + Math.sin(now * 4.2 + j * 0.9 + i * 1.5) * 0.55, topY - j * 0.58);
      }
      ctx.stroke();
    }
  }

  // --- NUMBER BADGE (> 0) ---
  if (G.pile > 0) {
    const bx = x + 5.5, by = y - 10.55;
    const sc = warn ? 1 + Math.abs(Math.sin(now * 8)) * 0.08 : 1;
    circ(bx, by, 1.85 * sc);
    fill(warn ? '#ef4444' : '#3d2c22');
    stroke('#fffaf0', 0.38);
    circ(bx, by, 2.02 * sc);
    stroke(room_INK, 0.24);
    txt(String(G.pile), bx, by + 0.05, 2.05 * sc, '#ffffff');
  }
  ctx.restore();
}

function drawMachine(s) {
  const wash = M.state === 'washing' && !M.paused;
  const spin = wash && M.left < 3;
  const x = s.x + (wash ? Math.sin(now * (spin ? 58 : 32)) * (spin ? 0.36 : 0.11) : 0);
  const y = s.y - (spin ? Math.abs(Math.sin(now * 14)) * 0.58 : 0);

  shadow(s.x, s.y, 8.6);
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // cartoon spin vibration arcs on sides during final spin
  if (spin) {
    ctx.strokeStyle = 'rgba(74,52,38,.45)';
    ctx.lineWidth = 0.28;
    for (const sd of [-1, 1]) {
      for (let i = 0; i < 2; i++) {
        ctx.beginPath();
        ctx.arc(x + sd * (7.9 + i * 0.7), y - 9.5, 2.5 + i * 0.8, sd > 0 ? -0.6 : PI - 0.6, sd > 0 ? 0.6 : PI + 0.6);
        ctx.stroke();
      }
    }
  }

  // sturdy rubber feet
  rr(x - 6.4, y - 0.85, 2.2, 1.0, 0.4); fill('#64748b'); stroke(room_INK, 0.24);
  rr(x + 4.2, y - 0.85, 2.2, 1.0, 0.4); fill('#64748b'); stroke(room_INK, 0.24);

  // chunky rounded white appliance body
  rr(x - 7.5, y - 17.5, 15, 17.1, 1.6);
  fill('#f8fafc');

  ctx.save();
  ctx.clip();
  // cool grey right & bottom cel-shade
  ctx.fillStyle = '#dce5ef';
  ctx.fillRect(x + 4.2, y - 17.5, 3.6, 17.5);
  ctx.fillRect(x - 7.6, y - 2.4, 15.4, 2.4);
  ctx.fillStyle = '#c5d2e0';
  ctx.fillRect(x + 6.0, y - 17.5, 1.6, 17.5);
  // top-left soft highlight
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - 7.6, y - 17.5, 15.2, 0.9);
  rr(x - 6.8, y - 16.8, 1.6, 15.2, 0.7);
  fill('rgba(255,255,255,.85)');
  // subtle tinted control panel band
  ctx.fillStyle = 'rgba(203,213,225,.28)';
  ctx.fillRect(x - 7.6, y - 17.5, 15.2, 4.0);
  ctx.restore();

  // control panel divider seam
  ctx.strokeStyle = 'rgba(74,52,38,.32)';
  ctx.lineWidth = 0.25;
  line(x - 7.3, y - 13.55, x + 7.3, y - 13.55);
  ctx.strokeStyle = 'rgba(255,255,255,.8)';
  ctx.lineWidth = 0.2;
  line(x - 7.1, y - 13.28, x + 7.1, y - 13.28);

  // main machine outline
  rr(x - 7.5, y - 17.5, 15, 17.1, 1.6);
  stroke(room_INK, 0.32);

  // --- CONTROL PANEL: LED, status light, program knob ---
  const alert = M.state === 'done' || M.state === 'musty' || (M.state === 'washing' && M.paused);
  const blink = Math.sin(now * 9) > 0;

  // LED display bezel
  rr(x - 6.45, y - 16.65, 6.75, 2.45, 0.55);
  fill('#102333');
  // subtle top gloss inside display
  rr(x - 6.15, y - 16.45, 6.15, 0.55, 0.25);
  fill('rgba(255,255,255,.10)');
  rr(x - 6.45, y - 16.65, 6.75, 2.45, 0.55);
  stroke(M.paused && blink ? '#ef4444' : room_INK, 0.26);

  const led = M.state === 'empty' ? '--:--'
    : M.state === 'done' ? 'ENDE'
    : M.state === 'musty' ? 'IGITT'
    : M.paused ? 'PAUSE'
    : '0:' + String(Math.ceil(M.left)).padStart(2, '0');
  const ledCol = M.state === 'musty' || M.paused
    ? (blink ? '#fecaca' : '#ef4444')
    : M.state === 'done'
    ? (blink ? '#bbf7d0' : '#4ade80')
    : '#5eead4';
  txt(led, x - 3.08, y - 15.4, 1.52, ledCol, { mono: true });

  // status indicator LED + tiny cycle buttons
  const ledX = x + 1.55, ledY = y - 15.45;
  if (wash || (alert && blink)) {
    circ(ledX, ledY, 0.9);
    fill(wash ? 'rgba(34,197,94,.28)' : 'rgba(239,68,68,.30)');
  }
  circ(ledX, ledY, 0.52);
  fill(wash ? '#22c55e' : alert ? (blink ? '#ef4444' : '#7f1d1d') : '#94a3b8');
  stroke(room_INK, 0.2);
  circ(ledX - 0.16, ledY - 0.16, 0.15); fill('rgba(255,255,255,.7)');

  // program dial knob with tick marks
  const kx = x + 4.75, ky = y - 15.45;
  for (let i = 0; i < 6; i++) {
    const a = -PI * 0.8 + i * (PI * 1.6 / 5);
    circ(kx + Math.cos(a) * 1.62, ky + Math.sin(a) * 1.62, 0.15);
    fill('rgba(74,52,38,.45)');
  }
  circ(kx + 0.12, ky + 0.16, 1.2); fill('rgba(74,52,38,.18)');
  circ(kx, ky, 1.2); fill('#cbd5e1');
  circ(kx - 0.25, ky - 0.25, 0.65); fill('#f1f5f9');
  circ(kx, ky, 1.2); stroke(room_INK, 0.25);
  const ka = wash ? now * 2.2 : M.state === 'done' ? -PI / 2 : -0.6;
  ctx.strokeStyle = '#2fb5a5'; ctx.lineWidth = 0.38;
  line(kx, ky, kx + Math.cos(ka) * 0.85, ky + Math.sin(ka) * 0.85);

  // --- PORTHOLE DOOR ---
  const cx = x, cy = y - 6.9;

  // green celebration pulse when done (behind door ring)
  if (M.state === 'done') {
    const pulse = Math.abs(Math.sin(now * 5));
    circ(cx, cy, 5.9 + pulse * 1.0);
    stroke('rgba(74,222,128,' + (0.85 - pulse * 0.35) + ')', 0.65);
    circ(cx, cy, 6.2 + pulse * 0.5);
    fill('rgba(74,222,128,.12)');
  }

  // chunky outer door ring
  circ(cx + 0.18, cy + 0.25, 5.65); fill('rgba(74,52,38,.16)');
  circ(cx, cy, 5.6); fill('#e2e8f0');
  ctx.save();
  circ(cx, cy, 5.6); ctx.clip();
  // cool shade bottom-right & shine top-left
  ctx.fillStyle = '#bfcddc';
  ctx.beginPath(); ctx.arc(cx + 1.4, cy + 1.4, 5.6, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(cx - 1.5, cy - 1.5, 4.6, 0, TAU); ctx.fill();
  ctx.restore();
  circ(cx, cy, 5.6); stroke(room_INK, 0.32);

  // hinge on left & latch handle on right
  rr(cx - 5.9, cy - 1.1, 0.8, 2.2, 0.35); fill('#94a3b8'); stroke(room_INK, 0.22);
  rr(cx + 4.45, cy - 1.25, 1.05, 2.5, 0.45); fill('#94a3b8'); stroke(room_INK, 0.22);

  // inner rubber gasket
  circ(cx, cy, 4.55); fill('#64748b'); stroke(room_INK, 0.24);

  // clipped drum interior
  ctx.save();
  circ(cx, cy, 4.25);
  ctx.clip();

  ctx.fillStyle = M.state === 'musty' ? '#405a17' : '#14314e';
  ctx.fillRect(cx - 5, cy - 5, 10, 10);

  // rotating stainless drum ribs & subtle back ring
  ctx.strokeStyle = M.state === 'musty' ? 'rgba(132,170,60,.25)' : 'rgba(148,197,235,.22)';
  ctx.lineWidth = 0.45;
  circ(cx, cy, 2.35); ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const ba = M.ang + i * TAU / 3;
    line(cx + Math.cos(ba) * 2.5, cy + Math.sin(ba) * 2.5, cx + Math.cos(ba) * 4.3, cy + Math.sin(ba) * 4.3);
  }

  if (M.load) {
    // back sloshing water layer
    if (M.state === 'washing') {
      ctx.beginPath();
      ctx.moveTo(cx - 5, cy + 5);
      for (let i = 0; i <= 10; i++) {
        ctx.lineTo(cx - 5 + i, cy + 0.1 + Math.sin(now * (wash ? 6 : 1) + i * 0.8 + 1.5) * (wash ? 0.65 : 0.15));
      }
      ctx.lineTo(cx + 5, cy + 5);
      ctx.closePath();
      fill('rgba(56,189,248,.65)');
    }

    // tumbling colorful laundry pieces inside drum
    const still = M.state !== 'washing';
    for (let i = 0; i < 3; i++) {
      const a = M.ang + i * TAU / 3;
      const r = still ? 0 : 2.15;
      const bx = still ? cx + (i - 1) * 2.15 : cx + Math.cos(a) * r;
      const by = still ? cy + 2.55 - (i === 1 ? 0.65 : 0) : cy + Math.sin(a) * r;
      const col = i === 1 ? '#fffaf0' : M.state === 'musty' ? '#9ea845' : (i === 2 ? room_shade(M.load.c, 22) : M.load.c);
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(a);
      ell(0, 0, 1.95, 1.42);
      fill(col);
      ell(-0.45, -0.42, 0.95, 0.45);
      fill('rgba(255,255,255,.32)');
      ell(0.25, 0.55, 1.25, 0.45);
      fill('rgba(60,28,12,.16)');
      ell(0, 0, 1.95, 1.42);
      stroke('rgba(74,52,38,.45)', 0.22);
      ctx.restore();
    }

    // front sloshing soapy water wave + crisp white foam crest
    if (M.state === 'washing') {
      ctx.beginPath();
      ctx.moveTo(cx - 5, cy + 5);
      for (let i = 0; i <= 10; i++) {
        ctx.lineTo(cx - 5 + i, cy + 0.55 + Math.sin(now * (wash ? 7.5 : 1.1) + i * 0.9) * (wash ? 0.72 : 0.15));
      }
      ctx.lineTo(cx + 5, cy + 5);
      ctx.closePath();
      fill('rgba(125,211,252,.78)');

      // white foam crest along wave top
      ctx.beginPath();
      for (let i = 0; i <= 10; i++) {
        const wx = cx - 5 + i, wy = cy + 0.55 + Math.sin(now * (wash ? 7.5 : 1.1) + i * 0.9) * (wash ? 0.72 : 0.15);
        if (i === 0) ctx.moveTo(wx, wy); else ctx.lineTo(wx, wy);
      }
      stroke('rgba(255,255,255,.88)', 0.42);

      // white soapy bubbles swirling inside
      if (wash) {
        for (let i = 0; i < 7; i++) {
          const sx = cx + Math.cos(M.ang * 0.75 + i * 1.05) * (1.8 + (i % 3) * 0.75);
          const sy = cy + Math.sin(M.ang * 0.95 + i * 1.65) * (1.8 + ((i + 1) % 3) * 0.65);
          circ(sx, sy, 0.42 + 0.22 * (i % 3));
          fill('rgba(255,255,255,.88)');
        }
      }
    }
  }
  // subtle dark upper inner rim shadow for recessed porthole depth
  ctx.beginPath();
  ctx.arc(cx, cy + 0.35, 4.3, PI * 1.05, PI * 1.95);
  stroke('rgba(10,22,40,.38)', 0.6);
  ctx.restore(); // end drum clip

  // curved glass specular shine
  ctx.beginPath();
  ctx.arc(cx, cy, 3.25, PI * 1.08, PI * 1.46);
  stroke('rgba(255,255,255,.68)', 0.68);
  circ(cx - 2.35, cy + 1.45, 0.32); fill('rgba(255,255,255,.45)');

  // clear pause badge overlay on porthole when Davi hit pause
  if (M.state === 'washing' && M.paused) {
    const ps = 1 + Math.sin(now * 8) * 0.06;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(ps, ps);
    circ(0, 0, 2.45);
    fill('rgba(239,68,68,.88)');
    stroke('#fffaf0', 0.34);
    circ(0, 0, 2.62);
    stroke(room_INK, 0.24);
    rr(-1.05, -1.15, 0.72, 2.3, 0.3); fill('#fffaf0');
    rr(0.33, -1.15, 0.72, 2.3, 0.3); fill('#fffaf0');
    ctx.restore();
  }

  // cheerful sparkles around porthole when wash is done
  if (M.state === 'done') {
    star(cx - 5.2, cy - 3.6, 0.78 + 0.18 * Math.sin(now * 6), now * 2.2);
    fill('#fde047'); stroke(room_INK, 0.16);
    star(cx + 5.1, cy + 3.4, 0.62 + 0.16 * Math.sin(now * 6 + 2), -now * 2.0);
    fill('#86efac'); stroke(room_INK, 0.16);
  }

  // musty green stink wisps + drifting green puffs
  if (M.state === 'musty') {
    ctx.strokeStyle = 'rgba(116,184,22,.9)';
    ctx.lineWidth = 0.42;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      for (let j = 0; j <= 6; j++) {
        ctx.lineTo(x + i * 3.5 + Math.sin(now * 4 + j * 0.9 + i * 1.4) * 0.7, y - 18.4 - j * 0.72);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 3; i++) {
      const p = (now * 0.65 + i * 0.33) % 1;
      const px = x + (i - 1) * 3.8 + Math.sin(now * 3.5 + i * 2) * 0.8;
      const py = y - 18.5 - p * 4.5;
      circ(px, py, (0.55 + (i % 2) * 0.2) * (1 - p * 0.4));
      fill('rgba(132,204,22,' + (0.65 * (1 - p)).toFixed(2) + ')');
    }
  }
  ctx.restore();
}

function drawRack(s) {
  const x = s.x, y = s.y;
  shadow(x, y, 9.6);

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // helper for chunky outlined metal tubes
  const tube = (x1, y1, x2, y2, w) => {
    ctx.strokeStyle = room_INK; ctx.lineWidth = w + 0.42; line(x1, y1, x2, y2);
    ctx.strokeStyle = '#dce5ef'; ctx.lineWidth = w; line(x1, y1, x2, y2);
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = w * 0.35; line(x1 - 0.08, y1 - 0.08, x2 - 0.08, y2 - 0.08);
  };

  // A-frame back legs
  tube(x - 4.6, y - 0.3, x - 6.6, y - 16.0, 0.52);
  tube(x + 4.6, y - 0.3, x + 6.6, y - 16.0, 0.52);

  // lower stabilizer bar (clean negative space above for drying indicators)
  tube(x - 7.3, y - 5.6, x + 7.3, y - 5.6, 0.42);

  // A-frame front legs
  tube(x - 8.5, y - 0.3, x - 6.6, y - 16.0, 0.56);
  tube(x + 8.5, y - 0.3, x + 6.6, y - 16.0, 0.56);

  // teal rubber anti-slip foot caps
  for (const fx of [x - 8.5, x - 4.6, x + 4.6, x + 8.5]) {
    rr(fx - 0.55, y - 0.7, 1.1, 0.85, 0.35);
    fill('#2fb5a5');
    stroke(room_INK, 0.22);
  }

  // top clothesline bar
  tube(x - 8.8, y - 16.0, x + 8.8, y - 16.0, 0.52);

  // chunky teal plastic corner joints & end caps
  for (const jx of [x - 6.6, x + 6.6]) {
    circ(jx, y - 16.0, 0.72); fill('#2fb5a5'); stroke(room_INK, 0.24);
    circ(jx - 0.18, y - 16.2, 0.2); fill('rgba(255,255,255,.55)');
  }
  for (const ex of [x - 8.8, x + 8.8]) {
    circ(ex, y - 16.0, 0.46); fill('#f97316'); stroke(room_INK, 0.22);
  }

  // --- 3 HANGING SLOTS ---
  G.rack.forEach((it, i) => {
    const cx = x + (i - 1) * 5.6;

    // hanging garment
    if (it) {
      const sway = Math.sin(now * 2.2 + i * 1.7) * 0.075 + (it.sw > 0 ? Math.sin(now * 18) * 0.36 * it.sw : 0);
      const topY = y - 15.8 + (it.dry ? -Math.abs(Math.sin(now * 5 + i)) * 0.35 : 0);
      // darken wet shirt naturally by shifting color slightly toward deeper cool tone
      const shirtCol = it.dry ? it.c : room_shade(it.c, -Math.round(32 * (it.left / DRY)));
      shirt(cx, topY, 5.2, shirtCol, sway);

      if (!it.dry) {
        // glistening wet sheen + darkened damp hem + tiny droplet beading at bottom hem
        ctx.save();
        ctx.translate(cx, topY);
        ctx.rotate(sway);
        // subtle cool wet shine on left chest
        ctx.fillStyle = 'rgba(186,230,253,.48)';
        ell(-0.62, 2.25, 0.42, 0.95, -0.1); ctx.fill();
        circ(0.45, 3.35, 0.24); ctx.fill();
        // hanging drop beading at bottom hem (cleanly above progress bar)
        const dropP = (now * 1.6 + i * 0.7) % 1;
        const dy = 5.1 + dropP * 0.55;
        ctx.beginPath();
        ctx.moveTo(0.85, dy - 0.38);
        ctx.quadraticCurveTo(1.2, dy + 0.1, 0.85, dy + 0.3);
        ctx.quadraticCurveTo(0.5, dy + 0.1, 0.85, dy - 0.38);
        ctx.closePath();
        fill('rgba(56,189,248,' + (1 - dropP * 0.45).toFixed(2) + ')');
        ctx.restore();

        // high-contrast drying progress bar cleanly below shirt hem
        const pct = clamp(1 - it.left / DRY, 0, 1);
        const by = y - 8.85;
        // soft cream halo behind bar so it pops against wood & metal
        rr(cx - 2.55, by - 0.15, 5.1, 1.45, 0.72);
        fill('#fffaf0');
        // dark warm-brown trough
        rr(cx - 2.38, by, 4.76, 1.15, 0.58);
        fill('#3d2c22');
        if (pct > 0.02) {
          const fw = Math.max(0.75, 4.46 * pct);
          rr(cx - 2.23, by + 0.15, fw, 0.85, 0.42);
          fill(pct > 0.75 ? '#2dd4bf' : '#38bdf8');
          rr(cx - 2.08, by + 0.23, Math.max(0.35, fw - 0.3), 0.28, 0.14);
          fill('rgba(255,255,255,.55)');
        }
        rr(cx - 2.38, by, 4.76, 1.15, 0.58);
        stroke(room_INK, 0.24);
      } else {
        // cheerful dry sparkle on shirt + crisp green check badge cleanly below hem (never overlaps joints/neighbor shirts)
        star(cx - 1.55, topY + 3.2, 0.58 + 0.15 * Math.sin(now * 6 + i), now * 2 + i);
        fill('#fde047'); stroke(room_INK, 0.14);
        star(cx + 1.45, topY + 1.8, 0.38 + 0.1 * Math.sin(now * 6 + i + 1.8), -now * 1.8);
        fill('#fffbeb');

        const bx = cx, by = y - 8.3;
        const sc = 1 + Math.sin(now * 5.5 + i) * 0.05;
        circ(bx, by + 0.18, 1.38 * sc);
        fill('rgba(74,52,38,.20)');
        circ(bx, by, 1.28 * sc);
        fill('#22c55e');
        stroke('#fffaf0', 0.36);
        circ(bx, by, 1.46 * sc);
        stroke(room_INK, 0.24);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 0.38;
        ctx.beginPath();
        ctx.moveTo(bx - 0.55 * sc, by + 0.02);
        ctx.lineTo(bx - 0.12 * sc, by + 0.46 * sc);
        ctx.lineTo(bx + 0.62 * sc, by - 0.5 * sc);
        ctx.stroke();
      }
    }

    // cute wooden clothespin clipped on top bar (drawn over shirt collar)
    rr(cx - 0.42, y - 17.0, 0.84, 1.85, 0.28);
    fill(it ? '#f59e0b' : '#cbd5e1');
    stroke(room_INK, 0.22);
    ctx.strokeStyle = 'rgba(74,52,38,.45)';
    ctx.lineWidth = 0.18;
    line(cx - 0.35, y - 16.0, cx + 0.35, y - 16.0);
  });

  ctx.restore();
}

function drawWardrobe(s) {
  const x = s.x, y = s.y, o = Math.min(1, G.wardOpen * 1.6);
  shadow(x, y, 7.2);

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // chunky wooden bun feet
  rr(x - 5.3, y - 1.0, 2.0, 1.1, 0.45); fill('#7a4a1a'); stroke(room_INK, 0.26);
  rr(x + 3.3, y - 1.0, 2.0, 1.1, 0.45); fill('#7a4a1a'); stroke(room_INK, 0.26);

  // outer cabinet carcass
  rr(x - 6.0, y - 23.0, 12.0, 22.3, 1.0);
  fill('#9c6228');
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#7d4c1c';
  ctx.fillRect(x + 4.4, y - 23, 1.8, 22.5);
  ctx.fillStyle = '#bd7e3c';
  ctx.fillRect(x - 6.0, y - 23, 1.2, 22.5);
  ctx.restore();
  rr(x - 6.0, y - 23.0, 12.0, 22.3, 1.0);
  stroke(room_INK, 0.32);

  // cozy warm interior + shelves
  rr(x - 5.15, y - 22.0, 10.3, 20.3, 0.5);
  fill('#563315');
  // top inner cabinet shadow
  ctx.fillStyle = 'rgba(35,18,6,.35)';
  ctx.fillRect(x - 5.15, y - 22.0, 10.3, 1.2);

  for (let i = 1; i < 4; i++) {
    const sy = y - 22.0 + i * 5.05;
    ctx.fillStyle = '#9c6228';
    ctx.fillRect(x - 5.15, sy - 0.25, 10.3, 0.55);
    ctx.fillStyle = '#c98b47';
    ctx.fillRect(x - 5.15, sy - 0.25, 10.3, 0.2);
  }

  // neatly folded laundry stacks matching G.loads (up to 12; center column fills first so stacks show as soon as doors open!)
  const colOrder = [1, 0, 2];
  for (let i = 0; i < Math.min(G.loads, 12); i++) {
    const sh = 3 - (i % 4), col = colOrder[Math.floor(i / 4) % 3];
    const sx = x - 4.65 + col * 3.25;
    const sy = y - 22.0 + sh * 5.05 + 3.15;
    const c1 = COLORS[(i * 3 + G.n) % COLORS.length];
    const c2 = COLORS[(i * 3 + G.n + 2) % COLORS.length];
    // bottom folded layer
    rr(sx, sy + 0.72, 2.85, 0.82, 0.28); fill(c2); stroke(room_INK, 0.16);
    // top folded layer with highlight
    rr(sx + 0.08, sy, 2.7, 0.78, 0.28); fill(c1);
    rr(sx + 0.25, sy + 0.1, 1.6, 0.22, 0.1); fill('rgba(255,255,255,.35)');
    rr(sx + 0.08, sy, 2.7, 0.78, 0.28); stroke(room_INK, 0.16);
  }

  // double wooden doors opening smoothly with G.wardOpen
  const dw = 5.12 * (1 - o * 0.78);
  const drawDoor = (dx, isRight) => {
    const dg = ctx.createLinearGradient(dx, 0, dx + dw, 0);
    if (!isRight) {
      dg.addColorStop(0, '#c27f32');
      dg.addColorStop(0.35, '#df9e49');
      dg.addColorStop(1, '#c88636');
    } else {
      dg.addColorStop(0, '#d89642');
      dg.addColorStop(0.65, '#c48032');
      dg.addColorStop(1, '#ab6c25');
    }
    rr(dx, y - 22.0, dw, 20.3, 0.45);
    fill(dg);

    // recessed decorative shaker door panel (when wide enough)
    if (dw > 2.2) {
      const pad = 0.72;
      rr(dx + pad, y - 21.1, dw - pad * 2, 18.5, 0.35);
      fill('rgba(255,244,215,.14)');
      stroke('rgba(115,64,20,.42)', 0.22);
      // top-left inner panel highlight & subtle vertical wood grain
      ctx.strokeStyle = 'rgba(255,244,215,.35)';
      ctx.lineWidth = 0.18;
      line(dx + pad + 0.2, y - 20.9, dx + dw - pad - 0.2, y - 20.9);
      ctx.strokeStyle = 'rgba(120,66,22,.14)';
      ctx.lineWidth = 0.16;
      line(dx + dw * 0.42, y - 20.2, dx + dw * 0.42, y - 3.6);
      line(dx + dw * 0.68, y - 19.0, dx + dw * 0.68, y - 4.4);
    }

    rr(dx, y - 22.0, dw, 20.3, 0.45);
    stroke(room_INK, 0.28);

    // chunky brass knob
    const kx = isRight ? dx + Math.min(0.95, dw * 0.45) : dx + dw - Math.min(0.95, dw * 0.45);
    circ(kx + 0.1, y - 11.4, 0.56); fill('rgba(74,52,38,.25)');
    circ(kx, y - 11.5, 0.56); fill('#fde047'); stroke(room_INK, 0.22);
    circ(kx - 0.16, y - 11.68, 0.16); fill('#ffffff');
  };
  drawDoor(x - 5.15, false);
  drawDoor(x + 5.15 - dw, true);

  // chunky crown molding top
  rr(x - 6.75, y - 24.2, 13.5, 1.85, 0.72);
  fill('#8b5520');
  rr(x - 6.45, y - 24.0, 12.9, 0.55, 0.3);
  fill('#bc7c3c');
  rr(x - 6.75, y - 24.2, 13.5, 1.85, 0.72);
  stroke(room_INK, 0.32);

  // --- LOADS / GOAL LABEL PILL ---
  const lab = G.loads + '/' + G.cfg.goal;
  const pw = txtW(lab, 2.2) + 2.8;
  const ok = G.loads >= G.cfg.goal;
  rr(x - pw / 2 + 0.15, y - 27.95, pw, 3.3, 1.65);
  fill('rgba(74,52,38,.18)');
  rr(x - pw / 2, y - 28.2, pw, 3.3, 1.65);
  fill(ok ? '#22c55e' : '#fffaf0');
  if (ok) {
    rr(x - pw / 2 + 0.5, y - 27.95, pw - 1.0, 0.85, 0.45);
    fill('rgba(255,255,255,.28)');
  }
  rr(x - pw / 2, y - 28.2, pw, 3.3, 1.65);
  stroke(ok ? '#15803d' : room_INK, 0.26);
  txt(lab, x, y - 26.5, 2.2, ok ? '#ffffff' : room_INK);
  if (ok) {
    star(x + pw / 2 - 0.1, y - 27.9, 0.72 + 0.14 * Math.sin(now * 6), now * 2.4);
    fill('#fde047'); stroke(room_INK, 0.18);
  }

  ctx.restore();
}
