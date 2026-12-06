'use strict';
// Speech bubbles, particles, flying items, hint arrow, banner, coffee boost bar.
// Art only. Game state is read-only here: never change G, P, K, B, M or call game logic
// (except setting k.bub for hit-testing speech bubbles).

const fx_INK = '#4a3426';
const fx_CREAM = '#fffaf0';
const fx_bubState = {};
let fx_lastBanner = null;
let fx_bannerT0 = 0;

function fx_easeOutBack(t){
  const c1 = 1.70158, c3 = c1 + 1, u = clamp(t, 0, 1) - 1;
  return 1 + c3 * u * u * u + c1 * u * u;
}

// Unified rounded speech bubble + smooth curved tail pointing to (tx, ty)
function fx_bubblePath(x, y, w, h, r, tx, ty){
  r = Math.min(r, w / 2, h / 2);
  const tc = clamp(tx, x + r + 1.4, x + w - r - 1.4);
  const ttx = clamp(tx, x + 1.2, x + w - 1.2);
  const hw = 1.05;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.lineTo(tc + hw, y + h);
  ctx.quadraticCurveTo(tc + hw * 0.35, y + h + 0.95, ttx, ty);
  ctx.quadraticCurveTo(tc - hw * 0.55, y + h + 0.75, tc - hw, y + h);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function fx_pillProgress(x, y, w, h, frac, col, hiCol){
  const r = h / 2;
  // Track trough
  rr(x, y, w, h, r);
  fill('#eadbc4');
  // Filled bar
  const fw = Math.max(0, (w - 0.16) * clamp(frac, 0, 1));
  if(fw > 0.3){
    const fr = Math.min(r, fw / 2);
    rr(x + 0.08, y + 0.08, fw, h - 0.16, fr);
    fill(col);
    // Top-left glossy jelly highlight
    if(fw > 0.8){
      rr(x + 0.32, y + 0.18, Math.max(0.3, fw - 0.56), (h - 0.16) * 0.36, r * 0.5);
      fill(hiCol || 'rgba(255,255,255,0.45)');
    }
  }
  rr(x, y, w, h, r);
  stroke(fx_INK, 0.2);
}

// ---------- drawing: bubbles, fx, overlay ----------
function bubble(k, icon, text, opt){
  opt = opt || {};
  const urgent = !!opt.urgent;
  const isEvil = opt.bg === '#fde047';
  const isHelp = opt.bg === '#bbf7d0';
  const hasBar = opt.bar != null;

  // Responsive text sizing so long German phrases fit comfortably on 60u portrait screens
  let fs = 2.1;
  let tw = txtW(text, fs);
  const padL = 5.4, padR = 1.7;
  const maxW = L.W - 2.4;
  if(tw + padL + padR > maxW){
    fs = Math.max(1.55, fs * (maxW - padL - padR) / Math.max(1, tw));
    tw = txtW(text, fs);
  }
  const w = Math.min(maxW, Math.max(10.5, tw + padL + padR));
  const h = hasBar ? 6.8 : 5.3;
  const tailH = 1.65;

  const top = k.y - (k === B ? (B.state === 'crawl' ? 11.4 : 10.4) : 13.0);
  let x = clamp(k.x - w / 2, 1.2, L.W - w - 1.2);
  let y = clamp(top - h - tailH, 1.2, L.H - h - tailH - 1.5);

  // Prevent overlap with the other kid's bubble if both are visible
  const other = k === K ? B : K;
  if(other && other.bub){
    const ob = other.bub;
    if(x < ob.x + ob.w + 0.6 && x + w + 0.6 > ob.x && y < ob.y + ob.h + 0.4 && y + h + tailH > ob.y){
      const above = ob.y - h - tailH - 0.6;
      if(above >= 1.2) y = above;
    }
  }

  // Track entrance pop without mutating game state
  const bid = k.who || 'X';
  const bkey = icon + '|' + text;
  let st = fx_bubState[bid];
  if(!st || st.key !== bkey || now < st.t0){
    const pre = (hasBar && opt.bar < 0.95) ? 0.3 : 0;
    st = fx_bubState[bid] = {key: bkey, t0: now - pre};
  }
  const el = Math.max(0, now - st.t0);
  const enter = el < 0.24 ? 0.65 + 0.35 * fx_easeOutBack(el / 0.24) : 1;

  // Palette per state
  const bg = opt.bg ? (isHelp ? '#dcfce7' : opt.bg) : (urgent ? '#fff1f2' : fx_CREAM);
  const lip = isEvil ? '#eab308' : isHelp ? '#86efac' : (urgent ? '#fecdd3' : '#f2dfc4');
  const badgeBg = isEvil ? '#fef9c3' : isHelp ? '#bbf7d0' : (urgent ? '#fee2e2' : '#ffe8c7');
  const accentBorder = urgent ? '#ef4444' : isHelp ? '#22c55e' : isEvil ? '#d97706' : null;

  // Expressive motion
  const bob = isEvil ? Math.sin(now * 10) * 0.22 : isHelp ? Math.sin(now * 6) * 0.25 : 0;
  const pulse = urgent ? 1 + Math.sin(now * 20) * 0.032 : 1;
  const sc = enter * pulse;
  const rot = urgent ? Math.sin(now * 26) * 0.028 : (isEvil ? Math.sin(now * 11) * 0.02 : 0);

  const cx = x + w / 2, cy = y + h / 2;
  const tx = clamp(k.x, x + 2.0, x + w - 2.0);
  const ty = y + h + tailH;

  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.scale(sc, sc);
  if(rot) ctx.rotate(rot);
  ctx.translate(-cx, -cy);

  // Soft warm cartoon drop shadow
  ctx.save();
  ctx.translate(0.18, 0.58);
  fx_bubblePath(x, y, w, h, 1.85, tx, ty);
  fill('rgba(74,52,38,0.24)');
  ctx.restore();

  // Main bubble body + seamless tail
  fx_bubblePath(x, y, w, h, 1.85, tx, ty);
  fill(bg);

  // Clipped inner shading (bottom lip + top-left glossy highlight)
  ctx.save();
  fx_bubblePath(x, y, w, h, 1.85, tx, ty);
  ctx.clip();
  ctx.fillStyle = lip;
  ctx.fillRect(x, y + h - 0.62, w, 2.5);
  rr(x + 0.5, y + 0.28, w - 1.0, 0.9, 0.45);
  fill('rgba(255,255,255,0.62)');
  ctx.restore();

  // Optional inner colored ring for urgent / helper / mischief
  if(accentBorder){
    fx_bubblePath(x + 0.26, y + 0.26, w - 0.52, h - 0.52, 1.6, tx, ty - 0.32);
    stroke(accentBorder, urgent ? 0.42 : 0.3);
  }

  // Crisp warm dark-brown cartoon outline
  ctx.lineJoin = 'round';
  fx_bubblePath(x, y, w, h, 1.85, tx, ty);
  stroke(fx_INK, 0.4);

  // Left icon medallion
  const rowY = hasBar ? y + 2.45 : y + h * 0.5;
  const ix = x + 2.75;
  circ(ix, rowY, 1.78);
  fill(badgeBg);
  stroke(urgent ? '#ef4444' : 'rgba(74,52,38,0.28)', 0.22);
  // tiny top-left sheen on medallion
  ell(ix - 0.55, rowY - 0.72, 0.55, 0.28, -0.5);
  fill('rgba(255,255,255,0.7)');
  txt(icon, ix, rowY + 0.1, 2.45);

  // Request text (centered inside text area so short labels stay balanced)
  txt(text, x + padL + (w - padL - padR) / 2, rowY + 0.08, fs, fx_INK);

  // Patience / offer progress bar
  if(hasBar){
    const frac = clamp(opt.bar, 0, 1);
    const barCol = isHelp ? '#22c55e' : (frac < 0.3 ? '#ef4444' : frac < 0.58 ? '#f59e0b' : '#22c55e');
    const hiCol = urgent && Math.sin(now * 16) > 0 ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.45)';
    fx_pillProgress(x + 1.2, y + h - 1.72, w - 2.4, 1.05, frac, barCol, hiCol);
  }

  // Expressive corner comic accents
  if(urgent){
    const ex = Math.min(x + w - 0.4, L.W - 2.0), ey = Math.max(y - 0.2, 1.8);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 0.38;
    ctx.lineCap = 'round';
    const wag = Math.sin(now * 22) * 0.18;
    line(ex + 0.1, ey - 0.2, ex + 0.95, ey - 1.15 + wag);
    line(ex + 0.7, ey + 0.35, ex + 1.65, ey - 0.1 + wag);
    line(ex - 0.45, ey - 0.45, ex - 0.15, ey - 1.45 - wag);
  }else if(isHelp){
    const sx = x + w - 0.6, sy = y + 0.1;
    const sr = 0.85 + Math.sin(now * 8) * 0.18;
    star(sx, sy, sr, now * 1.8);
    fill('#fde047');
    stroke(fx_INK, 0.2);
  }

  ctx.restore();
  k.bub = {x, y: y + bob, w, h: h + tailH};
}

function drawBubbles(){
  K.bub = B.bub = null;
  for(const k of [K, B]){
    if(k.req){
      const f = k.req.left / k.req.total;
      bubble(k, k.req.e, k.req.t, {bar: f, urgent: f < 0.3});
    }else if(k === B && B.state === 'crawl'){
      bubble(B, '😈', EVIL[B.target], {bg: '#fde047'});
    }else if(k === K && K.offer){
      bubble(K, '💪', 'Ich helf dir!', {bg: '#bbf7d0', bar: K.offer.left / 8});
    }
  }
}

function drawParts(){
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  for(let i = 0; i < G.parts.length; i++){
    const p = G.parts[i];
    const k = clamp(p.age / p.life, 0, 1);
    const al = k < 0.72 ? 1 : 1 - (k - 0.72) / 0.28;
    const t = p.type;

    if(t === 'heart'){
      const pop = k < 0.18 ? fx_easeOutBack(k / 0.18) : 1;
      const s = p.size * (0.72 + k * 0.42) * pop;
      const wx = p.x + Math.sin(p.age * 6.5 + p.size * 7) * 0.35;
      ctx.globalAlpha = al;
      heart(wx, p.y, s);
      fill(((p.size * 100) | 0) % 2 ? '#ec5fa0' : '#fb7185');
      stroke(fx_INK, 0.16);
      circ(wx - s * 0.32, p.y - s * 0.35, s * 0.17);
      fill('rgba(255,255,255,0.78)');
    }else if(t === 'star'){
      const pop = k < 0.16 ? 0.5 + (k / 0.16) * 0.65 : 1.15 - (k - 0.16) * 0.7;
      const r = Math.max(0.15, p.size * pop);
      ctx.globalAlpha = al;
      star(p.x, p.y, r, p.rot);
      fill('#fde047');
      stroke('#b45309', 0.16);
      circ(p.x, p.y, r * 0.22);
      fill('#fffbeb');
    }else if(t === 'conf'){
      const flip = Math.cos(p.age * 11 + p.rot * 2);
      const shape = ((p.size * 100) | 0) % 3;
      ctx.globalAlpha = al;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, Math.abs(flip) < 0.18 ? 0.18 : flip);
      ctx.fillStyle = p.c || '#fde047';
      if(shape === 0){
        rr(-p.size * 0.55, -p.size * 0.28, p.size * 1.1, p.size * 0.56, p.size * 0.16);
        ctx.fill();
      }else if(shape === 1){
        circ(0, 0, p.size * 0.38);
        ctx.fill();
      }else{
        ctx.beginPath();
        ctx.moveTo(0, -p.size * 0.45);
        ctx.lineTo(p.size * 0.5, p.size * 0.38);
        ctx.lineTo(-p.size * 0.5, p.size * 0.38);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = 'rgba(74,52,38,0.32)';
      ctx.lineWidth = 0.12;
      ctx.stroke();
      ctx.restore();
    }else if(t === 'bubble'){
      const wx = p.x + Math.sin(p.age * 5.5 + p.size * 9) * 0.25;
      if(k > 0.9){
        const pk = (k - 0.9) / 0.1;
        ctx.globalAlpha = (1 - pk) * 0.75;
        circ(wx, p.y, p.size * (1 + pk * 0.5));
        stroke('#6bbcf0', 0.18);
      }else{
        const s = p.size * (k < 0.15 ? 0.5 + k / 0.15 * 0.5 : 1 + k * 0.15);
        ctx.globalAlpha = al;
        circ(wx, p.y, s);
        fill('rgba(165,224,255,0.44)');
        stroke('#fff', 0.18);
        // crisp sky-blue lower rim so bubbles pop on cream wallpaper
        ctx.beginPath();
        ctx.arc(wx, p.y, s * 0.9, 0.18 * PI, 0.86 * PI);
        stroke('rgba(56,163,230,0.88)', 0.16);
        // crisp top-left shine + tiny pink iridescent dot
        circ(wx - s * 0.34, p.y - s * 0.34, s * 0.24);
        fill('#fff');
        circ(wx + s * 0.32, p.y + s * 0.28, s * 0.13);
        fill('rgba(236,95,160,0.58)');
      }
    }else if(t === 'drop'){
      const s = p.size * (1 - k * 0.2);
      const ang = (p.vx || p.vy) ? Math.atan2(p.vy, p.vx) - PI / 2 : 0;
      ctx.globalAlpha = al;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(0, -s * 1.45);
      ctx.quadraticCurveTo(s * 1.05, s * 0.1, 0, s * 0.95);
      ctx.quadraticCurveTo(-s * 1.05, s * 0.1, 0, -s * 1.45);
      ctx.closePath();
      fill('#6bbcf0');
      stroke('#0369a1', 0.13);
      circ(-s * 0.24, s * 0.12, s * 0.24);
      fill('rgba(255,255,255,0.82)');
      ctx.restore();
    }else if(t === 'dust'){
      const s = p.size * (0.45 + k * 0.85);
      ctx.globalAlpha = al * 0.45;
      circ(p.x, p.y, s);
      fill('#f4dec0');
      circ(p.x + s * 0.55, p.y + s * 0.15, s * 0.68);
      fill('#ead0ad');
    }else if(t === 'ring'){
      const ek = 1 - (1 - k) * (1 - k);
      const rad = 0.8 + ek * 4.2;
      ctx.globalAlpha = (1 - k) * 0.32;
      circ(p.x, p.y, rad + 0.2);
      stroke(fx_INK, 0.32);
      ctx.globalAlpha = (1 - k) * 0.9;
      circ(p.x, p.y, rad);
      stroke('#fffaf0', 0.34);
      // Inner sunny accent ring
      if(k < 0.72){
        ctx.globalAlpha = (1 - k / 0.72) * 0.72;
        circ(p.x, p.y, 0.5 + ek * 2.5);
        stroke('#fde047', 0.26);
      }
      // 4 crisp little tap sparks
      ctx.globalAlpha = (1 - k) * 0.88;
      ctx.strokeStyle = '#fffaf0';
      ctx.lineWidth = 0.26;
      for(let j = 0; j < 4; j++){
        const a = j * PI / 2 + PI / 4;
        const r1 = rad + 0.35, r2 = rad + 1.1 * (1 - k * 0.4);
        line(p.x + Math.cos(a) * r1, p.y + Math.sin(a) * r1, p.x + Math.cos(a) * r2, p.y + Math.sin(a) * r2);
      }
    }else if(t === 'text'){
      const fs = 2.35;
      const w = txtW(p.text, fs);
      const tx = clamp(p.x, w / 2 + 1.6, L.W - w / 2 - 1.6);
      const ty = clamp(p.y, 2.6, L.H - 2.0);
      const sc = k < 0.18 ? fx_easeOutBack(k / 0.18) : 1;
      // Solid warm drop shadow fades faster to avoid ghosting at end of life
      if(al > 0.28){
        ctx.globalAlpha = al * al * 0.85;
        txt(p.text, tx, ty + 0.36, fs, fx_INK, {stroke: fx_INK, sc});
      }
      ctx.globalAlpha = al;
      txt(p.text, tx, ty, fs, p.c || fx_CREAM, {stroke: fx_INK, sc});
    }
  }
  ctx.globalAlpha = 1;
}

function fx_drawCup(x, y, r, col){
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(r);
  // Straw
  ctx.strokeStyle = '#ec5fa0';
  ctx.lineWidth = 0.36;
  ctx.lineCap = 'round';
  line(0.15, -1.5, 0.65, -2.55);
  // Cup body (tapered cartoon tumbler)
  ctx.beginPath();
  ctx.moveTo(-1.15, -1.35);
  ctx.lineTo(1.15, -1.35);
  ctx.lineTo(0.85, 1.45);
  ctx.quadraticCurveTo(0, 1.68, -0.85, 1.45);
  ctx.closePath();
  fill(fx_CREAM);
  // Juice level inside
  ctx.save();
  ctx.clip();
  ctx.fillStyle = col || '#fb923c';
  ctx.fillRect(-1.3, -0.25, 2.6, 2.0);
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fillRect(-0.85, -1.2, 0.36, 2.5);
  ctx.restore();
  // Re-stroke cup body
  ctx.beginPath();
  ctx.moveTo(-1.15, -1.35);
  ctx.lineTo(1.15, -1.35);
  ctx.lineTo(0.85, 1.45);
  ctx.quadraticCurveTo(0, 1.68, -0.85, 1.45);
  ctx.closePath();
  stroke(fx_INK, 0.28);
  // Rim lid
  rr(-1.3, -1.65, 2.6, 0.5, 0.25);
  fill('#fde047');
  stroke(fx_INK, 0.24);
  ctx.restore();
}

function drawFlyers(){
  for(let i = 0; i < G.flyers.length; i++){
    const f = G.flyers[i];
    const k = clamp(f.t / f.dur, 0, 1);
    const gx = lerp(f.x0, f.x1, k);
    const gy = lerp(f.y0, f.y1, k);
    const arc = Math.sin(k * PI) * 9.5;
    const x = gx, y = gy - arc;
    const r = f.rot + k * 9;

    // Ground shadow scales inversely with arc height
    const shScale = Math.max(0.35, 1 - arc / 15);
    ell(gx, gy + 0.6, 2.0 * shScale, 0.58 * shScale);
    fill('rgba(74,52,38,' + (0.22 * shScale).toFixed(3) + ')');

    // Soft motion trail dots along the arc
    for(let tr = 1; tr <= 3; tr++){
      const tk = k - tr * 0.055;
      if(tk <= 0) continue;
      const tx = lerp(f.x0, f.x1, tk);
      const ty = lerp(f.y0, f.y1, tk) - Math.sin(tk * PI) * 9.5;
      ctx.globalAlpha = (4 - tr) * 0.15;
      circ(tx, ty, 0.65 - tr * 0.14);
      fill(f.kind === 'cup' ? '#fb923c' : fx_CREAM);
    }
    ctx.globalAlpha = 1;

    // Slight energetic pop near apex
    const sc = 1 + Math.sin(k * PI) * 0.12;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sc, sc);
    ctx.translate(-x, -y);
    if(f.kind === 'shirt'){
      shirt(x, y - 2, 4.6, f.c, r);
    }else if(f.kind === 'sock'){
      sockShape(x, y, r, f.c);
    }else{
      fx_drawCup(x, y, r, f.c);
    }
    ctx.restore();
  }
}

function drawHint(){
  if(G.n !== 1 || G.idle || G.over || P.task) return;
  const h = nextHint();
  if(!h) return;

  const wave = Math.abs(Math.sin(now * 4.6));
  const squash = wave < 0.15 ? 1 + (0.15 - wave) * 0.6 : 1;
  const bounce = wave * 1.65;
  let baseY = stTop(h) - 2.2 - (h === 'wardrobe' ? 5 : h === 'fridge' ? 4 : 0);
  // On tall stations near the top of landscape (wardrobe/fridge), point at their front below the top badge/mug
  if(baseY < 10.2) baseY = stTop(h) + 11.2;
  const x = clamp(L.st[h].x, 7.5, L.W - 7.5);
  const y = Math.max(9.0, baseY - bounce);

  // Pulsing target spotlight ring beneath the tip
  const rp = (now * 1.5) % 1;
  ctx.globalAlpha = (1 - rp) * 0.72;
  ell(x, baseY + 0.8, 1.5 + rp * 2.5, 0.52 + rp * 0.78);
  stroke('#f97316', 0.38);
  ctx.globalAlpha = 1;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(squash, 2 - squash);

  // Chunky cartoon downward arrow (drop shadow + sunny yellow body + warm brown outline)
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0.45);
  ctx.lineTo(2.45, -2.55);
  ctx.lineTo(1.1, -2.55);
  ctx.lineTo(1.1, -4.35);
  ctx.lineTo(-1.1, -4.35);
  ctx.lineTo(-1.1, -2.55);
  ctx.lineTo(-2.45, -2.55);
  ctx.closePath();
  fill('rgba(74,52,38,0.28)');

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(2.45, -3.0);
  ctx.lineTo(1.1, -3.0);
  ctx.lineTo(1.1, -4.8);
  ctx.lineTo(-1.1, -4.8);
  ctx.lineTo(-1.1, -3.0);
  ctx.lineTo(-2.45, -3.0);
  ctx.closePath();
  fill('#fde047');
  stroke(fx_INK, 0.42);

  // Top-left gloss on arrow stem
  rr(-0.62, -4.45, 0.45, 1.8, 0.2);
  fill('rgba(255,255,255,0.68)');

  // Chunky primary-orange pill badge ("Tippen!")
  const label = 'Tippen!';
  const pw = txtW(label, 2.05) + 3.0;
  const ph = 3.2;
  const py = -8.45;
  rr(-pw / 2, py + 0.45, pw, ph, ph / 2);
  fill(fx_INK);
  rr(-pw / 2, py, pw, ph, ph / 2);
  fill('#f97316');
  // Gloss highlight
  rr(-pw / 2 + 0.55, py + 0.25, pw - 1.1, ph * 0.34, ph * 0.2);
  fill('rgba(255,255,255,0.34)');
  rr(-pw / 2, py, pw, ph, ph / 2);
  stroke(fx_INK, 0.36);
  txt(label, 0, py + ph / 2 + 0.08, 2.05, fx_CREAM, {stroke: '#9a3412'});

  ctx.restore();
}

// Screen-space overlay drawn last: wave/goal banner and the coffee boost bar
function drawOverlay(){
  if(G.banner){
    const b = G.banner;
    const isGoal = b.c === '#86efac';
    if(b !== fx_lastBanner || now < fx_bannerT0){
      fx_lastBanner = b;
      const totalGuess = isGoal ? 2.0 : 2.2;
      fx_bannerT0 = now - Math.max(0, totalGuess - b.t);
    }
    const el = Math.max(0, now - fx_bannerT0);
    const enterK = clamp(el / 0.26, 0, 1);
    const exitK = b.t < 0.24 ? clamp(b.t / 0.24, 0, 1) : 1;
    const sc = (enterK < 1 ? fx_easeOutBack(enterK) : 1 + Math.sin(now * 12) * 0.024) * (0.88 + 0.12 * exitK);
    const bandSy = Math.min(1, 0.2 + enterK * 0.8) * (0.4 + 0.6 * exitK);

    let size = Math.min(6.4, (L.W - 10) / Math.max(8, b.text.length * 0.58));
    let tw = txtW(b.text, size);
    const maxTw = L.W - 12;
    if(tw > maxTw){
      size = size * maxTw / Math.max(1, tw);
      tw = txtW(b.text, size);
    }
    const bandH = size * 2.15;
    const cy = L.H * 0.29;
    const bandY = cy - bandH / 2;

    ctx.save();
    ctx.globalAlpha = Math.min(1, 0.35 + el * 6) * exitK;

    // Full-width angled cartoon ribbon banner (never clips on sides)
    ctx.translate(L.W / 2, cy);
    ctx.rotate(isGoal ? -0.016 : -0.022);
    ctx.scale(1, bandSy);
    ctx.translate(-L.W / 2, -cy);

    // Solid bottom lip shadow
    ctx.fillStyle = 'rgba(43,45,66,0.48)';
    ctx.fillRect(-10, bandY + 0.9, L.W + 20, bandH);

    // Main ribbon fill
    const bgGrad = ctx.createLinearGradient(0, bandY, 0, bandY + bandH);
    if(isGoal){
      bgGrad.addColorStop(0, 'rgba(31,111,102,0.95)');
      bgGrad.addColorStop(0.55, 'rgba(43,45,66,0.95)');
      bgGrad.addColorStop(1, 'rgba(30,32,51,0.95)');
    }else{
      bgGrad.addColorStop(0, 'rgba(72,34,54,0.95)');
      bgGrad.addColorStop(0.5, 'rgba(43,45,66,0.95)');
      bgGrad.addColorStop(1, 'rgba(28,30,48,0.95)');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(-10, bandY, L.W + 20, bandH);

    // Scrolling subtle diagonal energy stripes inside ribbon
    ctx.save();
    ctx.beginPath();
    ctx.rect(-10, bandY, L.W + 20, bandH);
    ctx.clip();
    ctx.fillStyle = isGoal ? 'rgba(134,239,172,0.11)' : 'rgba(253,224,71,0.09)';
    const step = 7.5;
    const off = (now * (isGoal ? 10 : 22)) % step;
    for(let sx = -16 + off; sx < L.W + 16; sx += step){
      ctx.beginPath();
      ctx.moveTo(sx, bandY);
      ctx.lineTo(sx + 2.8, bandY);
      ctx.lineTo(sx - 1.2, bandY + bandH);
      ctx.lineTo(sx - 4.0, bandY + bandH);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Top & bottom chunky colored trim rails + warm brown borders
    const railCol = isGoal ? '#22c55e' : '#ef4444';
    const railHi = isGoal ? '#fde047' : '#f97316';
    ctx.fillStyle = railCol;
    ctx.fillRect(-10, bandY, L.W + 20, 0.85);
    ctx.fillRect(-10, bandY + bandH - 0.85, L.W + 20, 0.85);
    ctx.fillStyle = railHi;
    ctx.fillRect(-10, bandY + 0.85, L.W + 20, 0.3);
    ctx.fillRect(-10, bandY + bandH - 1.15, L.W + 20, 0.3);

    ctx.fillStyle = fx_INK;
    ctx.fillRect(-10, bandY - 0.36, L.W + 20, 0.4);
    ctx.fillRect(-10, bandY + bandH - 0.04, L.W + 20, 0.44);

    // Flanking animated stars
    const sideDist = Math.min(L.W * 0.435, tw / 2 + size * 0.68);
    for(const sd of [-1, 1]){
      const sx = L.W / 2 + sd * sideDist;
      const sy = cy - 0.15;
      const sr = size * (0.28 + Math.sin(now * 10 + sd) * 0.04) * Math.min(1.15, sc);
      star(sx, sy, sr, now * (isGoal ? 2.5 : 4.5) * sd);
      fill(isGoal ? '#fde047' : '#f97316');
      stroke(fx_INK, 0.3);
      circ(sx, sy, sr * 0.24);
      fill(fx_CREAM);
    }

    // Punchy layered headline text
    const rot = Math.sin(now * 9) * 0.014;
    txt(b.text, L.W / 2, cy + 0.52, size, fx_INK, {stroke: fx_INK, sc, rot});
    txt(b.text, L.W / 2, cy, size, b.c || '#fde047', {stroke: fx_INK, sc, rot});

    ctx.restore();
  }

  // Coffee Turbo Boost Bar
  if(G.boost > 0 && !G.idle){
    const frac = clamp(G.boost / 10, 0, 1);
    const w = clamp(L.W * 0.44, 24, 38);
    const h = 2.55;
    const x = L.W / 2 - w / 2 + 1.1;
    const y = L.H - 4.25;
    const r = h / 2;

    // Outer drop shadow
    rr(x - 0.2, y + 0.48, w + 0.4, h, r);
    fill('rgba(43,45,66,0.42)');

    // Chunky navy/brown housing
    rr(x - 0.25, y - 0.25, w + 0.5, h + 0.5, r + 0.25);
    fill(fx_CREAM);
    stroke(fx_INK, 0.36);

    // Inner dark trough
    rr(x + 0.15, y + 0.15, w - 0.3, h - 0.3, r - 0.15);
    fill('#3a271c');

    // Filled turbo bar with animated candy stripes
    const fw = Math.max(0, (w - 0.3) * frac);
    if(fw > 0.5){
      const fg = ctx.createLinearGradient(x, 0, x + w, 0);
      fg.addColorStop(0, '#f97316');
      fg.addColorStop(0.55, '#fbbf24');
      fg.addColorStop(1, '#fde047');

      ctx.save();
      rr(x + 0.15, y + 0.15, fw, h - 0.3, Math.min(r - 0.15, fw / 2));
      ctx.clip();
      fill(fg);

      // Moving diagonal turbo stripes
      ctx.fillStyle = 'rgba(255,255,255,0.28)';
      const stp = 3.2;
      const off = (now * 14) % stp;
      for(let sx = x - 4 + off; sx < x + fw + 4; sx += stp){
        ctx.beginPath();
        ctx.moveTo(sx, y);
        ctx.lineTo(sx + 1.3, y);
        ctx.lineTo(sx - 0.4, y + h);
        ctx.lineTo(sx - 1.7, y + h);
        ctx.closePath();
        ctx.fill();
      }

      // Glossy top shine
      rr(x + 0.4, y + 0.28, Math.max(0.2, fw - 0.6), (h - 0.3) * 0.34, r * 0.4);
      fill('rgba(255,255,255,0.48)');
      ctx.restore();
    }

    // Label inside bar
    txt('TURBO', x + w * 0.52, y + h * 0.52, 1.55, fx_CREAM, {stroke: fx_INK});

    // Sparkle on the leading tip of the boost bar
    if(fw > 1.5){
      const sx = x + 0.15 + fw;
      const sy = y + h * 0.5;
      star(sx, sy, 0.85 + Math.sin(now * 16) * 0.2, now * 5);
      fill('#fffbeb');
      stroke('#f97316', 0.16);
    }

    // Left circular coffee medallion
    const mx = x - 0.6, my = y + h * 0.5;
    const mp = 1 + Math.sin(now * 12) * 0.05;
    ctx.save();
    ctx.translate(mx, my);
    ctx.scale(mp, mp);
    circ(0, 0.3, 2.05);
    fill('rgba(43,45,66,0.35)');
    circ(0, 0, 2.05);
    fill('#fde047');
    stroke(fx_INK, 0.38);
    // Cute coffee cup inside medallion
    rr(-1.05, -0.75, 1.8, 1.65, 0.45);
    fill(fx_CREAM);
    stroke(fx_INK, 0.25);
    ctx.beginPath();
    ctx.arc(0.75, 0.05, 0.48, -1.2, 1.2);
    stroke(fx_INK, 0.28);
    rr(-0.78, -0.55, 1.26, 0.42, 0.16);
    fill('#7c4a1e');
    // Tiny animated steam curl
    ctx.strokeStyle = '#fffaf0';
    ctx.lineWidth = 0.24;
    ctx.lineCap = 'round';
    const sw = Math.sin(now * 9) * 0.2;
    ctx.beginPath();
    ctx.moveTo(-0.35, -1.0);
    ctx.quadraticCurveTo(-0.35 + sw, -1.4, -0.2, -1.65);
    ctx.moveTo(0.25, -1.0);
    ctx.quadraticCurveTo(0.25 - sw, -1.4, 0.4, -1.65);
    ctx.stroke();
    ctx.restore();
  }
}
