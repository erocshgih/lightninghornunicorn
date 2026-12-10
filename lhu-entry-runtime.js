/* LHU shared entry runtime: WebGL capability, background, mirror controls, language and page wiring. */

(function () {
  var ok = false;
  try {
    var c = document.createElement('canvas');
    ok = !!(c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl'));
  } catch (e) { ok = false; }
  window.LHU_NO_WEBGL = !ok;
  window.LHU_LOW_END = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
  window.LHU_MID_RANGE = !window.LHU_LOW_END &&
    ((navigator.hardwareConcurrency || 8) <= 8 || (navigator.deviceMemory || 8) <= 8);
  if (!ok) document.documentElement.classList.add('lhu-no-webgl');
  document.addEventListener('webglcontextlost', function () {
    document.documentElement.classList.add('lhu-webgl-lost');
  }, true);
})();

// bg2d canvas loop, matrix, traffic cone phases, 7 words, particles, theme init

(function pickLhuStageColor() {
  var stage = document.getElementById('lhu-index-experience');
  if (!stage) return;
  var palette = [
    '#070708', '#2a0f14', '#082426', '#1b1030',
    '#0d2013', '#2b1a08', '#121820', '#241020'
  ];
  window.LHU_STAGE_PALETTE = palette.slice();
  function apply(hex) {
    stage.style.setProperty('--lhu-stage-color', hex);
    window.LHU_STAGE_COLOR = hex;
  }
  apply(palette[Math.floor(Math.random() * palette.length)]);
  // Explicit override: LHU_SET_STAGE_COLOR('#082426') pins the colour.
  window.LHU_SET_STAGE_COLOR = function (hex) {
    if (palette.indexOf(hex) < 0) return false;
    apply(hex);
    return true;
  };
})();

(function initBackground() {
  const mcanvas = document.getElementById("matrix-bg");
  const mctx = mcanvas.getContext("2d", { alpha: false });
  const compactViewport = window.matchMedia("(max-width: 768px)").matches;
  const DOWNSCALE = compactViewport ? 0.42 : 0.50;
  const BACKGROUND_FPS = compactViewport ? 24 : 30;
  const BACKGROUND_FRAME_INTERVAL = 1000 / BACKGROUND_FPS;
  let lastBackgroundFrameTime = 0;
  let W, H, cx, cy;
  let currentBgIndex = 0;
  window.isTrafficConePhase = false;
  let stars = [], balls = [], conesArr = [];

  const LHU_WORDS = ["AETHER", "VEDRAN", "DNA 🧬", "BLITZ ⚡", "INTELLIGENCE", "ART", "SOUND", "PERSONA", "SCIENCE", "UNICORN", "ROBOT", "IMAGINATION", "AESTHETICS"];
  let currentWordIdx = 0, wordTimer = 0;

  const ballCanvases = [];
  const ballColors = [
    ['#fff', '#ff3b30', '#2e0302'],
    ['#fff', '#ffd60a', '#2e2100'],
    ['#fff', '#32ade6', '#021229']
  ];
  ballColors.forEach(c => {
    let cv = document.createElement('canvas'); cv.width = 64; cv.height = 64;
    let ctx = cv.getContext('2d');
    let g = ctx.createRadialGradient(24, 24, 4, 32, 32, 30);
    g.addColorStop(0, c[0]); g.addColorStop(0.3, c[1]); g.addColorStop(1, c[2]);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(32, 32, 30, 0, Math.PI * 2); ctx.fill();
    ballCanvases.push(cv);
  });

  const coneCanvas = document.createElement('canvas');
  coneCanvas.width = 64; coneCanvas.height = 64;
  const cctx = coneCanvas.getContext('2d');
  cctx.font = '50px sans-serif'; cctx.textAlign = 'center'; cctx.textBaseline = 'middle';
  cctx.fillText('🚧', 32, 32);

function initTheme() {
    W = mcanvas.width = Math.floor(innerWidth * DOWNSCALE);
    H = mcanvas.height = Math.floor(innerHeight * DOWNSCALE);
    cx = W / 2; cy = H / 2;

    // Seed particles only once. initTheme() also runs on resize and whenever
    // the studio toggles the backdrop; re-seeding here reshuffled every "7"
    // size on each call, which made the background visibly change.
    if (!stars.length) {
      for (let i = 0; i < 32; i++) {
        stars.push({ x: (Math.random() - 0.5) * W * 2, y: (Math.random() - 0.5) * H * 2, z: Math.random() * 1000 + 1, s: Math.random() * 2.5 + 1.5 });
      }
    }

    if (!balls.length) {
      const particleTypes = [
        { color: "#ff7c91", glow: "rgba(255,124,145,.24)" },
        { color: "#70cfff", glow: "rgba(112,207,255,.24)" },
        { color: "#d7d2c8", glow: "rgba(215,210,200,.2)" }
      ];
      for (let i = 0; i < 18; i++) {
        const particle = particleTypes[i % particleTypes.length];
        balls.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - 0.5) * 1.35, vy: (Math.random() - 0.5) * 1.35, s: Math.random() * 20 + 16, ...particle, phase: Math.random() * Math.PI * 2 });
      }
    }

    if (!conesArr.length) {
      for (let i = 0; i < 24; i++) {
        conesArr.push({ x: Math.random() * W, y: Math.random() * H, s: Math.random() * 28 + 28, speed: Math.random() * 3 + 2 });
      }
    }
  }

  window.setMatrixTheme = function(index) {
    const indexChanged = index !== currentBgIndex;
    currentBgIndex = index;
    // Re-seeding the starfield is only meaningful when the backdrop mode
    // actually changes. Re-running it on every settings open reshuffles the
    // "7" sizes and makes the background look different without a reason.
    if (indexChanged) initTheme();
  };

  let bgAnimationFrame = null;
  let bgActive = true;

function drawBg(now = performance.now()) {
    bgAnimationFrame = null;
    if (!bgActive || document.hidden || document.body.classList.contains('site-mode')) return;
    if (now - lastBackgroundFrameTime < BACKGROUND_FRAME_INTERVAL) {
      bgAnimationFrame = requestAnimationFrame(drawBg);
      return;
    }
    lastBackgroundFrameTime = now;

    var _fill = "#070708";
    if (document.documentElement.dataset.lhuPage === "3dheads" && window.__lhuIndexExperienceSuspended && currentBgIndex === 0) _fill = (window.LHU_STAGE_COLOR || "#070708");
    else if (document.documentElement.dataset.lhuPage === "3dheads" && currentBgIndex === 2) _fill = "#1a1a1a";
    mctx.fillStyle = _fill;
    mctx.fillRect(0, 0, W, H);

    if (window.isTrafficConePhase) {
      for (let c of conesArr) {
        c.y += c.speed;
        if (c.y > H + 50) { c.y = -50; c.x = Math.random() * W; }
        mctx.drawImage(coneCanvas, c.x, c.y, c.s, c.s);
      }
    } else if (currentBgIndex === 0) {
      mctx.fillStyle = "rgba(245, 244, 240, 0.7)";
      mctx.textAlign = "center";
      mctx.textBaseline = "middle";
      for (let p of stars) {
        p.z -= p.s;
        if (p.z <= 1) { p.x = (Math.random() - 0.5) * W * 2; p.y = (Math.random() - 0.5) * H * 2; p.z = 1000; continue; }
        let scale = 300 / p.z;
        let px = cx + p.x * scale;
        let py = cy + p.y * scale;
        if (px < -50 || px > W + 50 || py < -50 || py > H + 50) { p.z = 1000; continue; }
        let size = Math.max(2, 20 * scale);
        mctx.font = `600 ${size}px -apple-system, sans-serif`;
        mctx.fillText("7", px, py);
      }
    } else if (currentBgIndex === 1) {
      wordTimer++;
      if (wordTimer > 200) { currentWordIdx = (currentWordIdx + 1) % LHU_WORDS.length; wordTimer = 0; }
      const word = LHU_WORDS[currentWordIdx];
      const fontSize = Math.max(26, W / 11);
      mctx.font = `700 ${fontSize}px -apple-system, BlinkMacSystemFont, sans-serif`;
      mctx.textAlign = "center";
      mctx.textBaseline = "middle";
      let positions = [H * 0.22, H * 0.50, H * 0.78];
      let t = Date.now() * 0.0015;
      for (let i = 0; i < 3; i++) {
        let py = positions[i];
        let wobbleX = Math.sin(t * 2 + i) * 12;
        let glitch = Math.sin(t * 4 + i) * 4;
        mctx.globalAlpha = 0.55;
        mctx.fillStyle = "#32ade6";
        mctx.fillText(word, cx + wobbleX - glitch, py);
        mctx.fillStyle = "#ff3b30";
        mctx.fillText(word, cx + wobbleX + glitch, py);
        mctx.globalAlpha = 0.9;
        mctx.fillStyle = "#f5f4f0";
        mctx.fillText(word, cx + wobbleX, py);
      }
      mctx.globalAlpha = 1;
    } else if (currentBgIndex === 2) {
      const t = now * 0.00045;
      for (const p of balls) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < -24 || p.x > W + 24) p.vx *= -1;
        if (p.y < -24 || p.y > H + 24) p.vy *= -1;
        const pulse = 0.78 + Math.sin(t * 2.2 + p.phase) * 0.16;
        mctx.save();
        mctx.globalAlpha = pulse;
        mctx.shadowBlur = p.s * 0.75; mctx.shadowColor = p.glow;
        mctx.strokeStyle = p.color; mctx.lineWidth = 1.4;
        mctx.beginPath(); mctx.arc(p.x, p.y, p.s * 0.42, 0, Math.PI * 2); mctx.stroke();
        mctx.fillStyle = p.color;
        mctx.beginPath(); mctx.arc(p.x, p.y, p.s * 0.12, 0, Math.PI * 2); mctx.fill();
        mctx.restore();
      }
    }
    bgAnimationFrame = requestAnimationFrame(drawBg);
  }

  window.__lhuPauseMatrixBackground = function() {
    bgActive = false;
    if (bgAnimationFrame !== null) cancelAnimationFrame(bgAnimationFrame);
    bgAnimationFrame = null;
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (bgAnimationFrame !== null) cancelAnimationFrame(bgAnimationFrame);
      bgAnimationFrame = null;
    } else if (bgActive && !document.body.classList.contains('site-mode') && bgAnimationFrame === null) {
      drawBg();
    }
  });

  initTheme();
  drawBg();
  window.addEventListener("resize", () => { clearTimeout(window._resizeT); window._resizeT = setTimeout(initTheme, 200); });
})();


/* Shared LHU loading indicator: rotating ASCII spiral with progress-driven emerald fill. */
(function initLhuLoading() {
  const panel = document.getElementById('index-loading');
  const canvas = document.getElementById('index-hypno-ascii');
  if (!panel || !canvas) return;

  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;
  const source = document.createElement('canvas');
  const sourceSize = window.matchMedia('(max-width: 768px)').matches ? 176 : 208;
  source.width = source.height = sourceSize;
  const sourceCtx = source.getContext('2d', { willReadFrequently: true });
  const image = new Image();
  image.src = (window.LHU_BASE_PATH || '') + 'loadinganimation/hypnoload.svg';

  const label = panel.querySelector('.loading-text');
  const isGerman = (navigator.language || '').toLowerCase().startsWith('de');
  const BASE_LABEL = isGerman ? 'LÄDT' : 'LOADING';
  const frameInterval = 1000 / 24;
  let activeLoads = 0;
  let progress = 0;
  let progressKnown = false;
  let startedAt = 0;
  let lastFrameAt = 0;
  let raf = 0;

  const fract = value => value - Math.floor(value);
  function updateLabel() {
    if (!label) return;
    label.textContent = progressKnown ? `${BASE_LABEL} ${Math.round(progress * 100)}%` : BASE_LABEL;
  }
  function draw(now) {
    raf = 0;
    if (!activeLoads || document.hidden) return;
    if (now - lastFrameAt < frameInterval) {
      raf = requestAnimationFrame(draw);
      return;
    }
    lastFrameAt = now;
    if (image.complete && image.naturalWidth && sourceCtx) {
      const w = source.width, h = source.height;
      const elapsed = (now - startedAt) / 1000;
      sourceCtx.clearRect(0, 0, w, h);
      sourceCtx.save();
      sourceCtx.translate(w / 2, h / 2);
      sourceCtx.rotate(elapsed * 0.72);
      const scale = Math.min(w / image.naturalWidth, h / image.naturalHeight);
      const dw = image.naturalWidth * scale, dh = image.naturalHeight * scale;
      sourceCtx.drawImage(image, -dw / 2, -dh / 2, dw, dh);
      sourceCtx.restore();

      const pixels = sourceCtx.getImageData(0, 0, w, h).data;
      const cols = 46, rows = 46, cw = canvas.width / cols, ch = canvas.height / rows;
      const glyphs = ' .,:;irsXA253hMHGS#9B&@';
      const sweep = fract(elapsed * 0.12);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `${Math.max(5, Math.floor(ch * 0.92))}px monospace`;

      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const sx = Math.min(w - 1, Math.floor((x + 0.5) / cols * w));
          const sy = Math.min(h - 1, Math.floor((y + 0.5) / rows * h));
          const k = (sy * w + sx) * 4;
          const alpha = pixels[k + 3] / 255;
          if (alpha < 0.08) continue;
          const lum = (pixels[k] * 0.2126 + pixels[k + 1] * 0.7152 + pixels[k + 2] * 0.0722) / 255;
          const idx = Math.max(0, Math.min(glyphs.length - 1, Math.round(lum * (glyphs.length - 1))));
          const nx = ((x + 0.5) / cols) * 2 - 1;
          const ny = ((y + 0.5) / rows) * 2 - 1;
          const radius = Math.min(1, Math.hypot(nx, ny) / Math.SQRT2);
          const angle = (Math.atan2(ny, nx) + Math.PI) / (Math.PI * 2);
          const spiralOrder = fract(angle + radius * 2.15);
          const inProgress = progressKnown
            ? spiralOrder <= progress
            : fract(spiralOrder - sweep + 1) < 0.24;
          const brightness = Math.min(1, 0.28 + lum * 0.72);
          if (inProgress) {
            const green = Math.round(150 + brightness * 105);
            ctx.fillStyle = `rgba(${Math.round(10 + brightness * 22)},${green},${Math.round(54 + brightness * 96)},${(alpha * (0.58 + brightness * 0.42)).toFixed(3)})`;
          } else {
            ctx.fillStyle = `rgba(18,${Math.round(58 + brightness * 48)},${Math.round(30 + brightness * 28)},${(alpha * 0.58).toFixed(3)})`;
          }
          ctx.fillText(glyphs[idx], (x + 0.5) * cw, (y + 0.5) * ch);
        }
      }
    } else {
      // Asset fallback: visible green progress ring if the SVG is unavailable.
      const size = Math.min(canvas.width, canvas.height) * 0.34;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = '#22e66b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(canvas.width / 2, canvas.height / 2, size, -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * (progressKnown ? progress : fract((now - startedAt) / 2200)), false);
      ctx.stroke();
    }
    raf = requestAnimationFrame(draw);
  }
  function start() {
    activeLoads += 1;
    if (activeLoads === 1) {
      progress = 0;
      progressKnown = false;
      startedAt = performance.now();
      lastFrameAt = 0;
      panel.classList.add('show');
      panel.setAttribute('aria-hidden', 'false');
      panel.setAttribute('role', 'status');
      panel.setAttribute('aria-live', 'polite');
      updateLabel();
      if (!document.hidden) raf = requestAnimationFrame(draw);
    }
  }
  function report(event) {
    if (!activeLoads || !event || !event.lengthComputable || !(event.total > 0)) return;
    const value = Math.max(0, Math.min(1, event.loaded / event.total));
    progress = Math.max(progress, value);
    progressKnown = true;
    updateLabel();
  }
  function stop() {
    activeLoads = Math.max(0, activeLoads - 1);
    if (activeLoads) return;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    panel.classList.remove('show');
    panel.setAttribute('aria-hidden', 'true');
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    } else if (activeLoads && !raf) {
      lastFrameAt = 0;
      raf = requestAnimationFrame(draw);
    }
  });
  window.LHU_LOADING = { start, progress: report, stop };
})();

/* LHU intro button effects: shared renderer for both entry pages. */
(function () {
  'use strict';
  const buttons = Array.from(document.querySelectorAll('[data-mirror]'));
  const orbs = Array.from(document.querySelectorAll('.lhu-orb-btn[data-color]'));
  if (!buttons.length && !orbs.length) return;

  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false;
  // Keep the decorative material visibly alive on desktop. Reduced-motion
  // lowers the cadence gently instead of freezing the canvas after one frame.
  const frameInterval = reducedMotion
    ? 1000 / 24
    : 1000 / (window.LHU_LOW_END ? 30 : 45);
  const motionScale = reducedMotion ? 0.78 : 2.15;
  let lastDraw = 0;
  let sharedTime = 0;
  let hasDrawn = false;

  const rgb = (r, g, b) => (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b);
  const unpack = (packed, data, index) => {
    data[index] = (packed >> 16) & 255;
    data[index + 1] = (packed >> 8) & 255;
    data[index + 2] = packed & 255;
    data[index + 3] = 255;
  };
  function mirrorPalette(intensity, boost = 0, tone = '') {
    const v = Math.min(1.25, Math.max(0, intensity + boost));
    if (tone === 'white') {
      const lum = 8 + Math.pow(v, 1.5) * 205;
      return rgb(lum, lum, lum);
    }
    let r = 1, g = 18, b = 5;
    if (v > .82) {
      const p = Math.min(1, (v - .82) / .18);
      r = 76 + p * 52; g = 226 + p * 29; b = 104 + p * 82;
    } else if (v > .42) {
      const p = (v - .42) / .4;
      r = 4 + p * 20; g = 105 + p * 140; b = 18 + p * 72;
    } else if (v > .16) {
      const p = (v - .16) / .26;
      r = 1 + p * 4; g = 20 + p * 78; b = 4 + p * 24;
    }
    return rgb(r, g, b);
  }
  function liquidShader(nx, ny, t, burst, seed = 0, tone = '') {
    const ax = Math.abs(nx), ay = Math.abs(ny);
    const wx = ax + Math.sin(ay * 8 - t * 3.8 + seed) * .055;
    const wy = ay + Math.cos(ax * 11 - t * 3.8 + seed * 1.7) * .055;
    const d = wx * 2.4 + wy;
    const wave = Math.sin(d * 8.5 - t * 4.8 + seed * 2.1) * .5 + .5;
    const specular = Math.pow(wave, 3.2) * .35;
    const core = Math.max(0, 1 - d * 2.6) * (.35 + burst * .9);
    return mirrorPalette(wave * .92 + core, specular, tone);
  }
  function venetianShader(nx, ny, t, burst, px, width, tone = '') {
    const slatWidth = width / 31;
    const slatPos = px / slatWidth;
    const slat = Math.floor(slatPos);
    const reflected = (slat & 1) === 1;
    const fraction = slatPos - slat;
    const d = Math.abs(nx * 2.45) + Math.abs(ny);
    const wave = ((d * 1.9 - t * 1.3 + (reflected ? .5 : 0)) % 1 + 1) % 1;
    const highlight = Math.exp(-fraction * 6.5) * .18;
    const core = Math.max(0, 1 - d * 2.6) * (.35 + burst * .9);
    return mirrorPalette(wave * (reflected ? .88 : 1) + core, highlight, tone);
  }
  const orbPalette = {
    red(v) {
      v = Math.min(1.25, Math.max(0, v));
      if (v > .85) { const p = Math.min(1, (v - .85) / .2); return rgb(255, 55 + p * 185, 65 + p * 175); }
      if (v > .35) { const p = (v - .35) / .5; return rgb(135 + p * 120, 4 + p * 24, 12 + p * 28); }
      const p = v / .35; return rgb(14 + p * 121, 1 + p * 3, 3 + p * 9);
    },
    yellow(v) {
      v = Math.min(1.25, Math.max(0, v));
      if (v > .85) { const p = Math.min(1, (v - .85) / .2); return rgb(255, 220 + p * 35, 40 + p * 190); }
      if (v > .35) { const p = (v - .35) / .5; return rgb(140 + p * 115, 98 + p * 122, 0); }
      const p = v / .35; return rgb(16 + p * 124, 10 + p * 88, 0);
    },
    blue(v) {
      v = Math.min(1.25, Math.max(0, v));
      if (v > .85) { const p = Math.min(1, (v - .85) / .2); return rgb(55 + p * 180, 150 + p * 100, 255); }
      if (v > .35) { const p = (v - .35) / .5; return rgb(4 + p * 22, 45 + p * 95, 145 + p * 110); }
      const p = v / .35; return rgb(2 + p * 2, 6 + p * 39, 18 + p * 127);
    }
  };
  function bindHover(instance) {
    const { button } = instance;
    button.addEventListener('pointerenter', () => { instance.hovered = true; });
    button.addEventListener('pointerleave', () => { instance.hovered = false; });
    button.addEventListener('focus', () => { instance.hovered = true; });
    button.addEventListener('blur', () => { instance.hovered = false; });
    button.addEventListener('pointerdown', () => { instance.burst = 1; });
  }
  const mirrorInstances = buttons.map((button, index) => {
    const canvas = button.querySelector('canvas');
    const ctx = canvas?.getContext('2d', { alpha: false });
    const width = canvas?.width || 180, height = canvas?.height || 40;
    const instance = { button, ctx, width, height, image: ctx?.createImageData(width, height), kind: button.dataset.mirror, tone: button.dataset.mirrorTone || '', seed: index * 2.63, hovered: false, burst: 0, time: index * 1.1 };
    bindHover(instance);
    return instance;
  });
  const orbInstances = orbs.map(button => {
    const canvas = button.querySelector('canvas');
    const ctx = canvas?.getContext('2d', { alpha: false });
    const size = Math.min(canvas?.width || 72, canvas?.height || 72);
    const instance = { button, ctx, size, image: ctx?.createImageData(size, size), color: button.dataset.color, hovered: false, burst: 0 };
    bindHover(instance);
    return instance;
  });

  function drawMirror(instance) {
    if (!instance.ctx || !instance.image) return;
    const { width, height, image } = instance;
    const data = image.data;
    let ptr = 0;
    for (let y = 0; y < height; y++) {
      const ny = ((y + .5) / height) * 2 - 1;
      for (let x = 0; x < width; x++) {
        const nx = ((x + .5) / width) * 2 - 1;
        const color = instance.kind === 'venetian-mirror'
          ? venetianShader(nx, ny, instance.time, instance.burst, x, width, instance.tone)
          : liquidShader(nx, ny, instance.time, instance.burst, instance.seed, instance.tone);
        unpack(color, data, ptr);
        ptr += 4;
      }
    }
    instance.ctx.putImageData(image, 0, 0);
  }
  function drawOrb(instance, beat1, beat2, corePulse) {
    if (!instance.ctx || !instance.image || !orbPalette[instance.color]) return;
    const { size, image } = instance;
    const data = image.data;
    const palette = orbPalette[instance.color];
    let ptr = 0;
    for (let y = 0; y < size; y++) {
      const ny = ((y + .5) / size) * 2 - 1;
      for (let x = 0; x < size; x++) {
        const nx = ((x + .5) / size) * 2 - 1;
        const d = Math.hypot(nx, ny);
        const wave1 = Math.exp(-Math.pow((d - beat1 * 1.25) * 4.8, 2));
        const wave2 = Math.exp(-Math.pow((d - beat2 * 1.25) * 5.4, 2)) * .55;
        const core = Math.exp(-d * 3.8) * (.2 + corePulse * .42 + instance.burst * .7);
        const ring = instance.burst > .01 ? Math.exp(-Math.pow((d - (1 - instance.burst) * 1.25) * 8, 2)) * instance.burst * .55 : 0;
        unpack(palette(wave1 + wave2 + core + ring), data, ptr);
        ptr += 4;
      }
    }
    instance.ctx.putImageData(image, 0, 0);
  }

  function isVisible(instance) {
    const rect = instance.button.getBoundingClientRect?.();
    return !!rect && rect.width > 0 && rect.height > 0;
  }

  function render(now) {
    if (hasDrawn && now - lastDraw < frameInterval) return;
    const dt = lastDraw ? Math.min(.05, (now - lastDraw) / 1000) : 1 / 30;
    lastDraw = now;
    sharedTime += dt * (orbInstances.some(item => item.hovered) ? 1.15 : 0.85);
    for (const instance of mirrorInstances) {
      if (!isVisible(instance)) continue;
      instance.time += dt * (instance.hovered ? 1.35 : 1) * motionScale;
      instance.burst = Math.max(0, instance.burst - dt * 2.1);
      drawMirror(instance);
    }
    const beat1 = (sharedTime * 0.62) % 1;
    const beat2 = (beat1 - .22 + 1) % 1;
    const corePulse = Math.exp(-beat1 * 6.5) + Math.exp(-beat2 * 7.5) * .6;
    for (const instance of orbInstances) {
      if (!isVisible(instance)) continue;
      instance.burst = Math.max(0, instance.burst - dt * 1.4);
      drawOrb(instance, beat1, beat2, corePulse);
    }
    hasDrawn = true;
  }

  let animationFrame = null;
  function tick(now) {
    animationFrame = null;
    if (document.hidden) return;
    render(now);
    animationFrame = requestAnimationFrame(tick);
  }
  function start() {
    if (document.hidden || animationFrame !== null) return;
    lastDraw = 0;
    render(performance.now());
    animationFrame = requestAnimationFrame(tick);
  }
  function stop() {
    if (animationFrame !== null) cancelAnimationFrame(animationFrame);
    animationFrame = null;
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else start();
  });
  window.LHU_INTRO_BUTTON_EFFECTS = { render, start, stop };
  start();
})();

(function () {
  try {
    var l = (navigator.language || navigator.userLanguage || 'en').toLowerCase().startsWith('de') ? 'de' : 'en';
    document.querySelectorAll('[data-lang-' + l + ']').forEach(function (el) {
      el.innerHTML = el.getAttribute('data-lang-' + l);
    });
  } catch (e) {}
})();



/* Page-specific entry wiring. */
(function () {
  var page = document.documentElement.dataset.lhuPage;
  if (page === 'index') {
/* ENTRY WIRING v2 — index.html: leave the intro page. */
document.addEventListener('click', function (event) {
  var el = event.target.closest ? event.target : event.target.parentElement;
  if (!el) return;
  if (el.closest('#btn-skip-main, #navigate-to-main')) { event.stopPropagation(); event.preventDefault(); window.location.assign('about.html'); return; }
  if (el.closest('#btn-skip-heads')) { event.stopPropagation(); event.preventDefault(); window.location.assign('3dheads.html'); }
}, true);
/* The 2D matrix backdrop belongs to the hidden stage; stop its RAF here. */
window.addEventListener('load', function () { try { window.__lhuPauseMatrixBackground && window.__lhuPauseMatrixBackground(); } catch (e) {} });
/* Wait for BOTH gates before entering the 3D heads:
   1) LIGHTNING -> HORN -> UNICORN finished (original removes #lhu-intro)
   2) the chosen intro sample (lhu-red/yellow/blue.mp3) fired "ended". */
(function () {
  var fired = false;
  var introGone = false;
  var audioDone = false;
  var observer = null;
  var safetyTimer = null;
  var introAudio = document.getElementById('lhu-intro-audio');

  function continueToHeads() {
    if (fired || !introGone || !audioDone) return;
    fired = true;
    if (observer) observer.disconnect();
    if (safetyTimer) clearTimeout(safetyTimer);
    window.location.assign('3dheads.html');
  }
  function markIntroGone() {
    introGone = true;
    continueToHeads();
    /* Fallback: autoplay can be blocked by the browser, so "ended" may never
       fire. Never leave the visitor stuck on a finished intro. */
    if (!fired && safetyTimer === null) {
      safetyTimer = setTimeout(function () {
        if (fired) return;
        audioDone = true;
        continueToHeads();
      }, 15000);
    }
  }
  if (introAudio) {
    introAudio.addEventListener('ended', function () { audioDone = true; continueToHeads(); });
    introAudio.addEventListener('error', function () { audioDone = true; continueToHeads(); });
    if (!introAudio.getAttribute('src')) audioDone = true;
  } else {
    audioDone = true;
  }
  observer = new MutationObserver(function () {
    if (!document.getElementById('lhu-intro')) markIntroGone();
  });
  observer.observe(document.body, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', function () {
    if (!document.getElementById('lhu-intro')) markIntroGone();
  });
})();

  } else if (page === '3dheads') {
/* 3D Heads page navigation: the experience opens directly; MAIN PAGE returns to About. */
document.addEventListener('click', function (event) {
  var target = event.target && (event.target.closest ? event.target : event.target.parentElement);
  if (!target || !target.closest('#navigate-to-main')) return;
  event.preventDefault();
  event.stopPropagation();
  window.location.assign('about.html');
}, true);

  }
})();
