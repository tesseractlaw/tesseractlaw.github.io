/* =====================================================
   TESSERACT LAW: launch pad scene (article hero)
   Used on: posts/how-launch-slots-work.html
   Loop: a rocket rolls out to the pad at sunrise with a flat top.
   The customer marches up, contract in hand, and demands a pointy
   top. A crane swaps the nose, the customer is delighted and walks
   off the pad, the window opens, the rocket lifts off over the sea,
   and the next rocket on the manifest rolls in.
   ===================================================== */
(function launchScene() {
  const canvas = document.getElementById('launch-scene');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const LOOP = 28;                       // seconds per cycle
  const ROLL_END = 3, GAG_END = 9.6, COUNT_END = 14.6, IGNITE_END = 15.4, ASCENT_END = 22.2;
  // the customer's demand, then the verdict once the nose is swapped (rotates each loop)
  const DEMANDS = [
    [['Change request:', 'make the top POINTY!'], ['Perfect!', 'Now launch it.']],
    [['I am the customer.', 'The top must be POINTY!'], ['Much better.', 'Proceed.']],
    [['Read clause 4.2:', 'top shall be POINTY!'], ['Pointy.', 'Approved!']],
    [['Flat? No, no, no.', 'POINTY!'], ['Beautiful.', 'Launch!']]
  ];
  const MANIFEST = [
    ['SLOT 01', 'Earth observation', 'Sun-synchronous orbit'],
    ['SLOT 02', 'Rideshare, 38 payloads', 'Sun-synchronous orbit'],
    ['SLOT 03', 'Communications satellite', 'Geostationary transfer'],
    ['SLOT 04', 'Lunar lander', 'Trans-lunar injection']
  ];

  let W, H, S, mobile, horizon, padX, padY, R, stars = [], glints = [];
  let smoke = [], rocket = null, cycle = -1, last = 0, t0 = null, running = true, bg = null, puffImg = null, skipped = false;
  let scrollUntil = 0;
  addEventListener('scroll', () => { scrollUntil = performance.now() + 160; }, { passive: true });

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    mobile = W < 760;
    S = Math.max(0.7, Math.min(W / 1200, 1.35)) * (mobile ? 0.95 : 1.1);
    horizon = H * (mobile ? 0.44 : 0.6);
    padX = W * (mobile ? 0.76 : 0.78);
    padY = mobile ? H * 0.52 : H * 0.74;
    R = 150 * S;                         // rocket height
    stars = Array.from({ length: Math.round(W * H / 6000) }, () => ({ x: Math.random() * W, y: Math.random() * horizon * 0.55, r: Math.random() * 1.1 + .2, p: Math.random() * 6 }));
    glints = Array.from({ length: 34 }, () => ({ x: Math.random(), y: Math.random(), w: 6 + Math.random() * 26, p: Math.random() * 6 }));
    bg = buildBackground(dpr);
    puffImg = buildPuff();
  }

  // Sky gradient, sun and sea gradient never change: draw them once.
  function buildBackground(dpr) {
    const c = document.createElement('canvas');
    c.width = Math.ceil(W * dpr); c.height = Math.ceil(H * dpr);
    const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const sky = g.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, '#0e1d45'); sky.addColorStop(0.45, '#2c4384'); sky.addColorStop(0.78, '#c9839a'); sky.addColorStop(1, '#f6c48a');
    g.fillStyle = sky; g.fillRect(0, 0, W, horizon + 1);
    const sx = W * (mobile ? 0.2 : 0.3), sr = 46 * S;
    const glow = g.createRadialGradient(sx, horizon, 0, sx, horizon, sr * 4);
    glow.addColorStop(0, 'rgba(255,214,150,.55)'); glow.addColorStop(1, 'rgba(255,214,150,0)');
    g.fillStyle = glow; g.fillRect(sx - sr * 4, horizon - sr * 4, sr * 8, sr * 4);
    g.fillStyle = '#ffe2ae'; g.beginPath(); g.arc(sx, horizon + sr * 0.35, sr, Math.PI, 0); g.fill();
    const sea = g.createLinearGradient(0, horizon, 0, H);
    sea.addColorStop(0, '#5a6c9c'); sea.addColorStop(0.25, '#2a3b6b'); sea.addColorStop(1, '#0b1634');
    g.fillStyle = sea; g.fillRect(0, horizon, W, H - horizon);
    return c;
  }

  // One soft smoke puff, reused for every particle.
  function buildPuff() {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d');
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,236,222,1)'); r.addColorStop(1, 'rgba(255,236,222,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    return c;
  }

  const ease = u => u < 0 ? 0 : u > 1 ? 1 : 1 - Math.pow(1 - u, 3);
  const clamp01 = u => Math.max(0, Math.min(1, u));

  /* ---------- background ---------- */
  function drawSky(t) {
    ctx.drawImage(bg, 0, 0, W, H);
    ctx.fillStyle = '#fff';
    for (const s of stars) {
      ctx.globalAlpha = Math.max(0, (0.35 + 0.35 * Math.sin(t * 1.3 + s.p)) * (1 - s.y / (horizon * 0.55)));
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // a few thin clouds catching the light
    ctx.fillStyle = 'rgba(255,220,200,.12)';
    for (let i = 0; i < 4; i++) {
      const cx = ((i * 0.27 + t * 0.004) % 1.2 - 0.1) * W, cy = horizon * (0.5 + i * 0.09);
      ctx.beginPath(); ctx.ellipse(cx, cy, 140 * S, 6 * S, 0, 0, 7); ctx.fill();
    }
  }

  function drawSea(t) {
    const sx = W * (mobile ? 0.2 : 0.3);
    for (const gl of glints) {
      const y = horizon + 4 + gl.y * (H - horizon) * 0.6;
      const spread = (y - horizon) * 1.4 + 20;
      const x = sx + (gl.x - 0.5) * spread;
      ctx.globalAlpha = Math.max(0, 0.25 + 0.3 * Math.sin(t * 2 + gl.p));
      ctx.fillStyle = '#ffd9a0';
      ctx.fillRect(x - gl.w / 2, y, gl.w * (1 - (y - horizon) / H), 1.6);
    }
    ctx.globalAlpha = 1;
  }

  function drawHazardArea(open) {
    // downrange hazard area over the sea, shown while the window is open
    if (open <= 0) return;
    const cx = Math.min(W - 30 * S, padX + 210 * S), cy = horizon + 8 * S;
    ctx.save();
    ctx.globalAlpha = 0.6 * open;
    ctx.setLineDash([6, 6]); ctx.lineWidth = 1.2; ctx.strokeStyle = '#ffb27a';
    ctx.beginPath(); ctx.ellipse(cx, cy, 120 * S, 7 * S, 0, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
    if (!mobile) {
      ctx.fillStyle = '#ffd2a8'; ctx.textAlign = 'right';
      ctx.font = '10px "Space Mono", monospace';
      ctx.fillText('HAZARD AREA', W - 24, cy - 26 * S);
      ctx.fillStyle = 'rgba(255,210,168,.7)';
      ctx.fillText('SHIPS & AIRCRAFT KEPT OUT', W - 24, cy - 13 * S);
    }
    ctx.restore();
  }

  function drawLand() {
    // distant coastline, then the spit of land carrying the launch complex
    ctx.fillStyle = '#34406a';
    ctx.beginPath(); ctx.moveTo(W * 0.8, horizon + 1); ctx.quadraticCurveTo(W * 0.9, horizon - 5 * S, W, horizon - 3 * S); ctx.lineTo(W, horizon + 2); ctx.fill();
    ctx.fillStyle = '#1a2547';
    ctx.beginPath();
    ctx.moveTo(padX - 320 * S, H);
    ctx.quadraticCurveTo(padX - 210 * S, padY - 2 * S, padX - 90 * S, padY - 2 * S);
    ctx.lineTo(W, padY - 8 * S); ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
    // pad deck and flame trench
    ctx.fillStyle = '#3a466e'; ctx.fillRect(padX - 60 * S, padY - 6 * S, 120 * S, 8 * S);
    ctx.fillStyle = '#0d1430'; ctx.fillRect(padX - 16 * S, padY - 2 * S, 32 * S, 10 * S);
    // distant lightning towers
    ctx.strokeStyle = 'rgba(190,200,230,.35)'; ctx.lineWidth = 1;
    for (const dx of [-95, 95]) {
      ctx.beginPath(); ctx.moveTo(padX + dx * S, padY - 4 * S); ctx.lineTo(padX + dx * S, padY - R * 1.25); ctx.stroke();
    }
  }

  /* ---------- launch tower with swing arm ---------- */
  function drawTower(armOpen) {
    const tx = padX - 34 * S, top = padY - R * 1.12, w = 18 * S;
    ctx.strokeStyle = '#9aa6c8'; ctx.lineWidth = 1.4 * S;
    ctx.strokeRect(tx - w, top, w, padY - top);
    ctx.beginPath();
    for (let y = top; y < padY; y += 14 * S) { ctx.moveTo(tx - w, y); ctx.lineTo(tx, y + 14 * S); ctx.moveTo(tx, y); ctx.lineTo(tx - w, y + 14 * S); }
    ctx.stroke();
    ctx.fillStyle = '#c9d1ea'; ctx.fillRect(tx - w - 3 * S, top - 6 * S, w + 6 * S, 6 * S);
    ctx.fillStyle = '#ff5a4a'; ctx.beginPath(); ctx.arc(tx - w / 2, top - 9 * S, 2.2 * S, 0, 7); ctx.fill();
    // crew/service arm swings back toward the tower
    const ay = padY - R * 0.86, len = 26 * S;
    const ang = -armOpen * 1.35;
    ctx.save(); ctx.translate(tx, ay); ctx.rotate(ang);
    ctx.fillStyle = '#c9d1ea'; ctx.fillRect(0, -3 * S, len, 6 * S);
    ctx.restore();
  }

  /* ---------- rocket ---------- */
  // nose: { flat: lift or null, pointy: lift or null }; lift is how far the piece is raised
  function drawRocket(x, y, angle, flame, shake, nose = { pointy: 0 }) {
    const w = 15 * S;                    // body half width
    ctx.save();
    ctx.translate(x + (shake ? (Math.random() - .5) * 1.6 : 0), y);
    ctx.rotate(angle);
    if (flame > 0) {
      const fl = (48 + Math.random() * 16) * S * flame;
      const fg = ctx.createLinearGradient(0, 0, 0, fl);
      fg.addColorStop(0, 'rgba(255,250,220,1)'); fg.addColorStop(0.35, 'rgba(255,190,90,.95)'); fg.addColorStop(1, 'rgba(255,110,50,0)');
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.moveTo(-w * 0.7, 0); ctx.quadraticCurveTo(0, fl * 1.1, w * 0.7, 0); ctx.fill();
    }
    // engine bell
    ctx.fillStyle = '#3b4160';
    ctx.beginPath(); ctx.moveTo(-w * 0.55, 0); ctx.lineTo(w * 0.55, 0); ctx.lineTo(w * 0.35, -8 * S); ctx.lineTo(-w * 0.35, -8 * S); ctx.fill();
    // first stage
    const body = ctx.createLinearGradient(-w, 0, w, 0);
    body.addColorStop(0, '#c9ced9'); body.addColorStop(0.45, '#ffffff'); body.addColorStop(1, '#aeb5c6');
    ctx.fillStyle = body;
    ctx.fillRect(-w, -R * 0.62, w * 2, R * 0.62 - 8 * S);
    // interstage band and second stage
    ctx.fillStyle = '#d9a441'; ctx.fillRect(-w, -R * 0.66, w * 2, R * 0.04);
    ctx.fillStyle = body; ctx.fillRect(-w, -R * 0.86, w * 2, R * 0.2);
    // nose
    if (nose.flat != null) drawFlatTop(w, body, -nose.flat);
    if (nose.pointy != null) drawPointyTop(w, body, -nose.pointy);
    // markings
    ctx.fillStyle = '#0e1d45'; ctx.fillRect(-w, -R * 0.42, w * 2, 3 * S);
    ctx.fillStyle = '#4f8cff'; ctx.fillRect(-w * 0.25, -R * 0.36, w * 0.5, R * 0.16);
    // fins
    ctx.fillStyle = '#8f97ad';
    ctx.beginPath(); ctx.moveTo(-w, -8 * S); ctx.lineTo(-w * 1.7, 0); ctx.lineTo(-w, -30 * S); ctx.fill();
    ctx.beginPath(); ctx.moveTo(w, -8 * S); ctx.lineTo(w * 1.7, 0); ctx.lineTo(w, -30 * S); ctx.fill();
    ctx.restore();
  }

  function drawFlatTop(w, fill, dy) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(-w * 1.12, -R * 0.86 + dy);
    ctx.lineTo(-w * 1.12, -R * 0.93 + dy);
    ctx.lineTo(-w * 0.9, -R * 0.97 + dy);
    ctx.lineTo(w * 0.9, -R * 0.97 + dy);
    ctx.lineTo(w * 1.12, -R * 0.93 + dy);
    ctx.lineTo(w * 1.12, -R * 0.86 + dy); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8f97ad'; ctx.fillRect(-w * 0.9, -R * 0.975 + dy, w * 1.8, 2 * S);
  }

  function drawPointyTop(w, fill, dy) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(-w * 1.12, -R * 0.86 + dy);
    ctx.lineTo(-w * 1.12, -R * 0.9 + dy);
    ctx.quadraticCurveTo(-w * 0.9, -R * 1.02 + dy, 0, -R * 1.14 + dy);
    ctx.quadraticCurveTo(w * 0.9, -R * 1.02 + dy, w * 1.12, -R * 0.9 + dy);
    ctx.lineTo(w * 1.12, -R * 0.86 + dy); ctx.closePath(); ctx.fill();
  }

  /* ---------- the customer (an original character) ---------- */
  // pose: 'walk' | 'angry' | 'happy'
  function drawCustomer(x, y, pose, t, facing) {
    const k = S * (mobile ? 1.15 : 1.3);
    const hop = pose === 'happy' ? Math.abs(Math.sin(t * 9)) * 7 * k : pose === 'angry' ? Math.abs(Math.sin(t * 14)) * 1.5 * k : 0;
    const swing = pose === 'walk' ? Math.sin(t * 12) * 0.5 : 0;
    ctx.save(); ctx.translate(x, y - hop); ctx.scale(facing, 1);
    ctx.lineCap = 'round';
    // legs
    ctx.strokeStyle = '#1b2240'; ctx.lineWidth = 4 * k;
    ctx.beginPath(); ctx.moveTo(-3 * k, -16 * k); ctx.lineTo(-3 * k + Math.sin(swing) * 9 * k, 0);
    ctx.moveTo(3 * k, -16 * k); ctx.lineTo(3 * k - Math.sin(swing) * 9 * k, 0); ctx.stroke();
    // suit
    ctx.fillStyle = '#26305a';
    ctx.beginPath(); ctx.moveTo(-8 * k, -15 * k); ctx.lineTo(8 * k, -15 * k); ctx.lineTo(7 * k, -36 * k); ctx.lineTo(-7 * k, -36 * k); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(-3 * k, -36 * k); ctx.lineTo(3 * k, -36 * k); ctx.lineTo(0, -27 * k); ctx.fill();
    ctx.fillStyle = '#d9a441'; ctx.beginPath(); ctx.moveTo(-1.4 * k, -34 * k); ctx.lineTo(1.4 * k, -34 * k); ctx.lineTo(0, -24 * k); ctx.fill();
    // arms
    ctx.strokeStyle = '#26305a'; ctx.lineWidth = 3.6 * k;
    ctx.beginPath();
    if (pose === 'angry') {          // one arm jabbing at the rocket, contract in the other
      ctx.moveTo(-6 * k, -33 * k); ctx.lineTo(-16 * k, -46 * k);
      ctx.moveTo(6 * k, -33 * k); ctx.lineTo(10 * k, -22 * k);
    } else if (pose === 'happy') {   // both arms up
      ctx.moveTo(-6 * k, -33 * k); ctx.lineTo(-13 * k, -49 * k);
      ctx.moveTo(6 * k, -33 * k); ctx.lineTo(13 * k, -49 * k);
    } else {
      ctx.moveTo(-6 * k, -33 * k); ctx.lineTo(-7 * k - Math.sin(swing) * 6 * k, -20 * k);
      ctx.moveTo(6 * k, -33 * k); ctx.lineTo(10 * k, -22 * k);
    }
    ctx.stroke();
    // the contract (a rolled document) unless both hands are up
    if (pose !== 'happy') {
      ctx.fillStyle = '#f3ede0'; ctx.fillRect(8 * k, -25 * k, 7 * k, 9 * k);
      ctx.fillStyle = '#9aa0b2'; ctx.fillRect(9.5 * k, -22.5 * k, 4 * k, 1 * k); ctx.fillRect(9.5 * k, -20 * k, 4 * k, 1 * k);
    }
    // head
    ctx.fillStyle = '#e8b98f'; ctx.beginPath(); ctx.arc(0, -43 * k, 7.5 * k, 0, 7); ctx.fill();
    ctx.fillStyle = '#3a2a22'; ctx.beginPath(); ctx.arc(0, -45 * k, 7.6 * k, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
    // face
    ctx.strokeStyle = '#2a1f1a'; ctx.lineWidth = 1.3 * k;
    ctx.fillStyle = '#2a1f1a';
    ctx.beginPath(); ctx.arc(-2.8 * k, -43 * k, 0.9 * k, 0, 7); ctx.arc(2.8 * k, -43 * k, 0.9 * k, 0, 7); ctx.fill();
    ctx.beginPath();
    if (pose === 'angry') {
      ctx.moveTo(-5 * k, -47 * k); ctx.lineTo(-1 * k, -45.5 * k); ctx.moveTo(5 * k, -47 * k); ctx.lineTo(1 * k, -45.5 * k);   // frown brows
      ctx.moveTo(-2.5 * k, -38.6 * k); ctx.quadraticCurveTo(0, -40.4 * k, 2.5 * k, -38.6 * k);
    } else {
      ctx.moveTo(-3 * k, -40 * k); ctx.quadraticCurveTo(0, -37 * k, 3 * k, -40 * k);   // smile
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawBubble(x, y, lines, alpha) {
    if (alpha <= 0) return;
    ctx.save(); ctx.globalAlpha = alpha;
    const fs = mobile ? 11 : 13;
    ctx.font = `600 ${fs}px "Space Grotesk", sans-serif`;
    const w = Math.max(...lines.map(l => ctx.measureText(l).width)) + 22, h = lines.length * (fs + 5) + 14;
    let bx = Math.min(Math.max(x - w / 2, 8), W - w - 8), by = y - h - 12;
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = 'rgba(14,29,69,.25)'; ctx.lineWidth = 1;
    roundRect(bx, by, w, h, 10); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 6, by + h - 0.5); ctx.lineTo(x + 6, by + h - 0.5); ctx.lineTo(x + 1, by + h + 10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#0e1d45'; ctx.textAlign = 'left';
    lines.forEach((l, i) => ctx.fillText(l, bx + 11, by + 10 + fs + i * (fs + 5) - 2));
    ctx.restore();
  }

  function drawCable(x, endY) {
    ctx.strokeStyle = 'rgba(220,226,240,.85)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, endY); ctx.stroke();
    ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, endY + 3, 3.5, 0, Math.PI); ctx.stroke();
  }

  function drawTransporter(x) {
    ctx.fillStyle = '#4a5578'; ctx.fillRect(x - 46 * S, padY - 4 * S, 92 * S, 8 * S);
    ctx.fillStyle = '#20294a';
    for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.arc(x + i * 13 * S, padY + 6 * S, 4 * S, 0, 7); ctx.fill(); }
  }

  /* ---------- exhaust and steam ---------- */
  function puff(x, y, vx, vy, r, life) { smoke.push({ x, y, vx, vy, r, life, age: 0 }); }

  function updateSmoke(dt) {
    for (const p of smoke) {
      p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt;
      p.vx *= 1 - 0.8 * dt; p.vy *= 1 - 0.8 * dt; p.vx += 6 * S * dt;   // light onshore drift
      p.r += 5 * S * dt;
    }
    smoke = smoke.filter(p => p.age < p.life);
    if (smoke.length > 350) smoke.splice(0, smoke.length - 350);
  }

  function drawSmoke() {
    for (const p of smoke) {
      ctx.globalAlpha = (1 - p.age / p.life) * 0.42;
      ctx.drawImage(puffImg, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- the launch window panel ---------- */
  function drawPanel(c, mission) {
    const pw = mobile ? 186 : 250, ph = mobile ? 92 : 108;
    const x = mobile ? 16 : Math.max(24, padX - pw - 120 * S), y = mobile ? 84 : 104;
    ctx.save();
    ctx.fillStyle = 'rgba(6,13,31,.55)'; ctx.strokeStyle = 'rgba(217,164,65,.45)'; ctx.lineWidth = 1;
    roundRect(x, y, pw, ph, 10); ctx.fill(); ctx.stroke();
    const mono = n => `${n}px "Space Mono", monospace`;
    const pad = 14;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#d9a441'; ctx.font = mono(mobile ? 9.5 : 10.5);
    ctx.fillText(mobile ? mission[0] : mission[0] + ' · ' + mission[2].toUpperCase(), x + pad, y + 22);
    ctx.fillStyle = '#ffffff'; ctx.font = `600 ${mobile ? 13 : 15}px "Space Grotesk", sans-serif`;
    ctx.fillText(mission[1], x + pad, y + (mobile ? 42 : 46));

    let label, t;
    if (c < ROLL_END) { label = 'ROLLOUT TO PAD'; t = ''; }
    else if (c < GAG_END) { label = mobile ? 'HOLD' : 'HOLD · CUSTOMER CHANGE REQUEST'; t = ''; }
    else if (c < COUNT_END) { const s = Math.ceil(COUNT_END - c); label = 'WINDOW OPEN'; t = 'T−00:00:' + String(s).padStart(2, '0'); }
    else if (c < ASCENT_END) { const s = Math.floor(c - COUNT_END); label = 'LIFTOFF'; t = 'T+00:00:' + String(s).padStart(2, '0'); }
    else { label = mobile ? 'NEXT ON MANIFEST' : 'SLOT USED · NEXT ON MANIFEST'; t = ''; }
    ctx.font = mono(mobile ? 9.5 : 10.5);
    ctx.fillStyle = c >= ROLL_END && c < GAG_END ? '#ffb27a' : c >= GAG_END && c < ASCENT_END ? '#7fe0a6' : 'rgba(255,255,255,.65)';
    ctx.fillText(label, x + pad, y + (mobile ? 62 : 70));
    if (t) { ctx.textAlign = 'right'; ctx.fillStyle = '#fff'; ctx.fillText(t, x + pw - pad, y + (mobile ? 62 : 70)); ctx.textAlign = 'left'; }
    // window bar: fills while the window is open
    const bx = x + pad, by = y + ph - 18, bw = pw - pad * 2;
    ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(bx, by, bw, 4);
    const fill = clamp01((c - GAG_END) / (ASCENT_END - GAG_END));
    ctx.fillStyle = '#d9a441'; ctx.fillRect(bx, by, bw * fill, 4);
    ctx.fillStyle = '#4f8cff'; ctx.fillRect(bx + bw * ((COUNT_END - GAG_END) / (ASCENT_END - GAG_END)) - 1, by - 3, 2, 10);
    ctx.restore();
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  /* ---------- one frame ---------- */
  function scene(t, dt) {
    const n = Math.floor(t / LOOP), c = t - n * LOOP;
    if (n !== cycle) { cycle = n; rocket = null; }
    const mission = MANIFEST[((n % MANIFEST.length) + MANIFEST.length) % MANIFEST.length];
    const nextMission = MANIFEST[((n + 1) % MANIFEST.length + MANIFEST.length) % MANIFEST.length];

    ctx.clearRect(0, 0, W, H);
    drawSky(t); drawSea(t);
    drawHazardArea(c >= GAG_END && c < ASCENT_END ? clamp01((c - GAG_END) / 0.8) * clamp01((ASCENT_END - c) / 0.8) : 0);
    drawLand();

    const armOpen = clamp01((c - (GAG_END + 2.2)) / 1.2);
    drawTower(c < ROLL_END ? 0 : armOpen);

    const preX = W + 140 * S - (W - padX + 140 * S) * 0.35;   // where the pre-roll leaves off
    if (c < ROLL_END) {
      const x = padX + (preX - padX) * (1 - ease(c / ROLL_END));
      drawTransporter(x);
      drawRocket(x, padY - 4 * S, 0, 0, false, { flat: 0 });
    } else if (c < GAG_END) {
      drawGag(c, t, n);
    } else if (c < IGNITE_END) {
      if (c < GAG_END + 1.6) {                // the happy customer walks off the pad
        const u = (c - GAG_END) / 1.6;
        drawCustomer(standX() + (W + 40 * S - standX()) * u * u, padY - 6 * S, 'walk', t, 1);
      }
      const flame = c < COUNT_END ? 0 : clamp01((c - COUNT_END) / 0.5);
      if (flame > 0 && dt) {
        for (let i = 0; i < 2; i++) {
          const side = Math.random() < .5 ? -1 : 1;
          puff(padX + side * 10 * S, padY + 4 * S, side * (60 + Math.random() * 90) * S, -(10 + Math.random() * 30) * S, 8 * S, 2.5 + Math.random() * 1.5);
        }
      }
      updateSmoke(dt); drawSmoke();
      drawRocket(padX, padY - 6 * S, 0, flame, flame > 0);
    } else if (c < ASCENT_END) {
      if (!rocket) rocket = { x: padX, y: padY - 6 * S, v: 0, a: 0 };
      if (dt) {
        const u = c - IGNITE_END;
        rocket.v += (60 + u * 90) * S * dt;
        rocket.a = Math.min(0.6, Math.max(0, (u - 0.8) * 0.35));   // pitch downrange, over the sea
        rocket.x += Math.sin(rocket.a) * rocket.v * dt;
        rocket.y -= Math.cos(rocket.a) * rocket.v * dt;
        puff(rocket.x + (Math.random() - .5) * 6 * S, rocket.y + 6 * S, (Math.random() - .5) * 14 * S, 18 * S, 4 * S, 4.5 + Math.random() * 2);
        if (u < 1.2) puff(padX + (Math.random() - .5) * 40 * S, padY, (Math.random() - .5) * 120 * S, -20 * S, 9 * S, 3);
      }
      updateSmoke(dt); drawSmoke();
      drawRocket(rocket.x, rocket.y, rocket.a, 1, false);
    } else {
      updateSmoke(dt); drawSmoke();
      if (c > LOOP - 3.2) {                 // next rocket starts rolling in
        const u = (c - (LOOP - 3.2)) / 3.2;
        const x = W + 140 * S - (W + 140 * S - preX) * u;
        drawTransporter(x); drawRocket(x, padY - 4 * S, 0, 0, false, { flat: 0 });
      }
    }
    drawPanel(c, c >= ASCENT_END ? nextMission : mission);
  }

  const standX = () => Math.min(W - 26 * S, padX + (mobile ? 58 : 92) * S);

  // 3.0 walk in · 3.9 demand · 5.9 crane down · 6.7 flat top lifted away · 7.6 pointy top lowered · 8.5 delight
  function drawGag(c, t, n) {
    const [demand, verdict] = DEMANDS[((n % DEMANDS.length) + DEMANDS.length) % DEMANDS.length];
    const top = padY - 6 * S - R * 0.97;      // where the nose sits
    const g = c - ROLL_END;
    let flat = 0, pointy = null, cableY = null;
    if (g >= 2.9 && g < 3.7) cableY = top * ((g - 2.9) / 0.8);                     // hook comes down
    else if (g >= 3.7 && g < 4.6) { flat = (top + 40 * S) * ease((g - 3.7) / 0.9); cableY = top - flat; }   // flat top lifted off
    else if (g >= 4.6) {
      flat = null;
      const u = clamp01((g - 4.6) / 0.9);
      pointy = (top + 60 * S) * (1 - ease(u));
      cableY = g < 5.5 ? top - R * 0.17 - pointy : top * (1 - clamp01((g - 5.5) / 0.6)) - R * 0.17;   // then the hook goes back up
    }
    drawRocket(padX, padY - 6 * S, 0, 0, false, { flat, pointy });
    if (cableY != null && cableY > 0) drawCable(padX, cableY);

    const sx = standX(), feet = padY - 6 * S;
    let pose, bubble = null, ba = 0;
    if (g < 0.9) {
      const x = W + 40 * S - (W + 40 * S - sx) * ease(g / 0.9);
      drawCustomer(x, feet, 'walk', t, 1);
      return;
    }
    if (g < 5.5) { pose = 'angry'; bubble = demand; ba = clamp01((g - 0.9) / 0.25) * clamp01((3.4 - g) / 0.3); }
    else { pose = 'happy'; bubble = verdict; ba = clamp01((g - 5.5) / 0.25); }
    if (g >= 3.1 && g < 5.5) bubble = null;    // quiet while the crane works
    drawCustomer(sx, feet, pose, t, 1);
    if (bubble) drawBubble(sx - 6 * S, feet - (mobile ? 62 : 70) * S, bubble, ba);
  }

  function frame(now) {
    if (!running) return;
    const t = now / 1000;
    if (t0 === null) t0 = t;
    if (performance.now() < scrollUntil && (skipped = !skipped)) { requestAnimationFrame(frame); return; }   // half rate while scrolling
    const dt = Math.min(t - (last || t), 0.05); last = t;
    scene(t - t0, dt);
    requestAnimationFrame(frame);
  }

  resize();
  let lw = canvas.clientWidth, lh = canvas.clientHeight;
  addEventListener('resize', () => {
    if (canvas.clientWidth === lw && canvas.clientHeight === lh) return;   // mobile address bar
    lw = canvas.clientWidth; lh = canvas.clientHeight;
    resize(); smoke = []; rocket = null;
  });
  if (still) { scene(4.6, 0); return; }   // still frame: the customer demanding a pointy top

  let inView = true;
  new IntersectionObserver(([e]) => {
    inView = e.intersectionRatio > 0.3;
    const was = running; running = inView && !document.hidden;
    if (running && !was) { last = 0; requestAnimationFrame(frame); }
  }, { threshold: [0, 0.3] }).observe(canvas);
  document.addEventListener('visibilitychange', () => {
    const was = running; running = inView && !document.hidden;
    if (running && !was) { last = 0; requestAnimationFrame(frame); }
  });
  requestAnimationFrame(frame);
})();
