/* ── SKI TRACK CURSOR EFFECT ────────────────────────────────
   Two smooth ski tracks behind the cursor that fade after 2s,
   with snow particles spraying backwards. Intensity scales
   with velocity. Mouse (desktop) + touch-drag (mobile).
──────────────────────────────────────────────────────────── */

(function () {
  const canvas = document.createElement('canvas');
  canvas.id = 'skiCanvas';
  canvas.style.cssText =
    'position:fixed;top:0;left:0;width:100%;height:100%;' +
    'z-index:0;pointer-events:none;';
  document.body.prepend(canvas);

  const ctx = canvas.getContext('2d');
  let W, H, dpr;

  function resize() {
    dpr = window.devicePixelRatio || 1;
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  /* ── STATE ──────────────────────────────────────────────── */
  let mx = -100, my = -100;
  let isDown = false;
  let isDesktop = !('ontouchstart' in window);
  let hasStarted = false;

  // Smoothed cursor position (lerps toward actual cursor)
  let sx = -100, sy = -100;
  let psx = -100, psy = -100; // previous smoothed position
  const SMOOTH = 0.35; // lower = smoother/laggier, higher = snappier

  // Track segments: stored as { lx, ly, rx, ry, time }
  const segmentsL = []; // left ski
  const segmentsR = []; // right ski
  const TRACK_LIFETIME = 2000; // ms before full fade

  // Wobble phase
  let wobblePhaseL = 0;
  let wobblePhaseR = Math.PI;

  // Particles
  const particles = [];
  const MAX_PARTICLES = 500;

  /* ── SETTINGS ──────────────────────────────────────────── */
  const TRACK_GAP       = 6;
  const TRACK_WIDTH_MIN = 1.5;
  const TRACK_WIDTH_MAX = 3;
  const TRACK_ALPHA_MIN = 0.03;
  const TRACK_ALPHA_MAX = 0.07;

  /* ── INPUT HANDLERS ────────────────────────────────────── */
  if (isDesktop) {
    document.addEventListener('mousemove', (e) => {
      mx = e.clientX;
      my = e.clientY;
      if (!hasStarted) {
        sx = mx; sy = my; psx = mx; psy = my;
        hasStarted = true;
      }
    });
  }

  document.addEventListener('touchstart', (e) => {
    isDown = true;
    const t = e.touches[0];
    mx = t.clientX; my = t.clientY;
    sx = mx; sy = my; psx = mx; psy = my;
    hasStarted = true;
  }, { passive: true });

  document.addEventListener('touchmove', (e) => {
    if (!isDown) return;
    const t = e.touches[0];
    mx = t.clientX; my = t.clientY;
  }, { passive: true });

  document.addEventListener('touchend', () => {
    isDown = false;
  }, { passive: true });

  /* ── HELPERS ───────────────────────────────────────────── */
  function rand(a, b) { return Math.random() * (b - a) + a; }
  function lerp(a, b, t) { return a + (b - a) * t; }

  function spawnParticles(x, y, spd, angle) {
    const backAngle = angle + Math.PI;
    // More particles at speed, up to 14
    const count = Math.floor(Math.min(spd * 0.5, 14));

    for (let i = 0; i < count; i++) {
      if (particles.length >= MAX_PARTICLES) break;

      // Wide cone behind cursor (~90°)
      const spreadAngle = backAngle + rand(-0.8, 0.8);
      const force = rand(0.8, 3) * Math.min(spd * 0.15, 3.5);

      // Random grey: 180–255 (white to medium grey)
      const grey = Math.floor(rand(180, 255));

      const life = rand(25, 55);
      particles.push({
        x: x + rand(-4, 4),
        y: y + rand(-4, 4),
        vx: Math.cos(spreadAngle) * force + rand(-0.4, 0.4),
        vy: Math.sin(spreadAngle) * force + rand(-0.3, 0.3) - rand(0.2, 0.6),
        size: rand(1, 4) * Math.min(spd * 0.08, 1.2),
        life: life,
        maxLife: life,
        alpha: rand(0.4, 0.85),
        r: grey, g: grey, b: grey,
      });
    }
  }

  /* ── RENDER LOOP ───────────────────────────────────────── */
  let lastTime = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = lastTime ? (now - lastTime) / 16.67 : 1;
    lastTime = now;

    // ── Clear canvas each frame (segments are redrawn from storage) ──
    ctx.clearRect(0, 0, W, H);

    // ── Prune expired segments ──
    while (segmentsL.length && now - segmentsL[0].time > TRACK_LIFETIME) segmentsL.shift();
    while (segmentsR.length && now - segmentsR[0].time > TRACK_LIFETIME) segmentsR.shift();

    // ── Smooth cursor position ──
    const active = (isDesktop || isDown) && hasStarted;
    if (active) {
      psx = sx;
      psy = sy;
      sx = lerp(sx, mx, SMOOTH);
      sy = lerp(sy, my, SMOOTH);

      const dx = sx - psx;
      const dy = sy - psy;
      const speed = Math.sqrt(dx * dx + dy * dy);

      if (speed > 0.3) {
        const angle = Math.atan2(dy, dx);
        const perpX = -Math.sin(angle);
        const perpY = Math.cos(angle);

        // Wobble
        const wobbleAmt = Math.min(speed * 0.08, 1.8);
        wobblePhaseL += 0.12 * dt;
        wobblePhaseR += 0.15 * dt;
        const wL = Math.sin(wobblePhaseL) * wobbleAmt;
        const wR = Math.sin(wobblePhaseR) * wobbleAmt;

        const gap = TRACK_GAP + speed * 0.04;
        const tw = lerp(TRACK_WIDTH_MIN, TRACK_WIDTH_MAX, Math.min(speed / 25, 1));
        const alpha = lerp(TRACK_ALPHA_MIN, TRACK_ALPHA_MAX, Math.min(speed / 20, 1));

        // Store segment points
        segmentsL.push({
          x: sx + perpX * (-gap + wL),
          y: sy + perpY * (-gap + wL),
          time: now, width: tw, alpha: alpha
        });
        segmentsR.push({
          x: sx + perpX * (gap + wR),
          y: sy + perpY * (gap + wR),
          time: now, width: tw, alpha: alpha
        });

        // Spawn particles
        spawnParticles(sx, sy, speed, angle);
      }
    }

    // ── Draw track segments as smooth curves ──
    drawTrack(segmentsL, now);
    drawTrack(segmentsR, now);

    // ── Update & draw particles ──
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.95;
      p.vy *= 0.95;
      p.life -= dt;

      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }

      const progress = p.life / p.maxLife;
      const a = p.alpha * progress;
      const s = p.size * (0.4 + 0.6 * progress);

      ctx.fillStyle = `rgba(${p.r},${p.g},${p.b},${a})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawTrack(segs, now) {
    if (segs.length < 2) return;

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (let i = 1; i < segs.length; i++) {
      const s0 = segs[i - 1];
      const s1 = segs[i];

      // Fade: 1 at birth → 0 at TRACK_LIFETIME
      const age = now - s1.time;
      const fade = 1 - age / TRACK_LIFETIME;
      if (fade <= 0) continue;

      const alpha = s1.alpha * fade;
      ctx.strokeStyle = `rgba(0,0,0,${alpha})`;
      ctx.lineWidth = s1.width;

      // Use quadratic bezier through midpoints for smoothness
      if (i >= 2) {
        const s_prev = segs[i - 2];
        const cpx = s0.x;
        const cpy = s0.y;
        const endx = (s0.x + s1.x) / 2;
        const endy = (s0.y + s1.y) / 2;
        const startx = (s_prev.x + s0.x) / 2;
        const starty = (s_prev.y + s0.y) / 2;

        ctx.beginPath();
        ctx.moveTo(startx, starty);
        ctx.quadraticCurveTo(cpx, cpy, endx, endy);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(s0.x, s0.y);
        ctx.lineTo(s1.x, s1.y);
        ctx.stroke();
      }
    }
  }

  requestAnimationFrame(frame);
})();
