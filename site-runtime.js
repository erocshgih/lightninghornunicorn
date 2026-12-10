// LHU shared site runtime.
// The HTML script tag selects the original execution path with data-lhu-runtime.
// Common language labels and lightbox code live once; page-family logic stays isolated.
(() => {
  const runtimeKind = document.currentScript?.dataset.lhuRuntime;
  const uiLanguage = document.documentElement.lang === 'de' ? 'de' : 'en';
  const sharedText = uiLanguage === 'de' ? {
    theme: 'Farbmodus wechseln', audioOn: 'Audio stummschalten', audioOff: 'Audio aktivieren',
    categoryOpen: 'Kategorien öffnen', categoryClose: 'Kategorien schließen', categoryPanel: 'Kategorieauswahl',
    categories: 'Kategorien', content: 'Inhalt', imageView: 'Bildansicht', close: 'Bildansicht schließen',
    imageStage: 'Bildbereich. Mausrad zum Zoomen, ziehen zum Verschieben. Auf Touchgeräten mit zwei Fingern zoomen.',
    zoomOut: 'Zoom um 25 Prozentpunkte verringern', zoomIn: 'Zoom um 25 Prozentpunkte erhöhen',
    zoomValue: 'Zoom-Prozentwert von 0 bis 700 eingeben', zoomTitle: 'Zoom von 0 bis 700 Prozent',
    fitImage: 'Bild an Fenster anpassen', fitTitle: 'An Fenster anpassen (0%)',
    zoomHint: '0% = Fenstergröße · 100% = Originalgröße · 700% = 7× · Mausrad / Ziehen / Touch',
    imageZoom: 'Bild vergrößern',
  } : {
    theme: 'Change color theme', audioOn: 'Mute audio', audioOff: 'Unmute audio',
    categoryOpen: 'Open categories', categoryClose: 'Close categories', categoryPanel: 'Category selection',
    categories: 'Categories', content: 'Content', imageView: 'Image viewer', close: 'Close image viewer',
    imageStage: 'Image area. Use the mouse wheel to zoom and drag to pan. On touch devices, pinch with two fingers to zoom.',
    zoomOut: 'Decrease zoom by 25 percentage points', zoomIn: 'Increase zoom by 25 percentage points',
    zoomValue: 'Enter zoom percentage from 0 to 700', zoomTitle: 'Zoom from 0 to 700 percent',
    fitImage: 'Fit image to window', fitTitle: 'Fit to window (0%)',
    zoomHint: '0% = fit to window · 100% = natural size · 700% = 7× · Wheel / drag / touch',
    imageZoom: 'Enlarge image',
  };

  // Shared debug helpers used by the page-family modules (index / 3dheads).
  window.LHU_ERRORS = window.LHU_ERRORS || [];
  function logLhuError(kind, detail) {
    try { window.LHU_ERRORS.push({ kind, detail: String(detail), t: Date.now() }); } catch (e) {}
    console.error("[LHU]", kind, detail);
  }
  function attachContextLossHandler(renderer, label) {
    const canvas = renderer.domElement;
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      console.warn("[LHU] WebGL context lost:", label);
    }, false);
    canvas.addEventListener("webglcontextrestored", () => {
      console.info("[LHU] WebGL context restored:", label);
      try { renderer.setSize(canvas.clientWidth || innerWidth, canvas.clientHeight || innerHeight); } catch (err) {}
    }, false);
  }
  // Debug overlay: shown when ?debug=1 is in the URL. Displays WebGL caps + errors.
  function setupDebugOverlay() {
    try {
      if (!/[?&]debug=1/.test(location.search)) return;
      const box = document.createElement("div");
      box.id = "lhu-debug-overlay";
      box.style.cssText = "position:fixed;bottom:0;left:0;right:0;max-height:40vh;overflow:auto;background:rgba(0,0,0,.85);color:#0f0;font:11px/1.4 monospace;z-index:99999;padding:8px;white-space:pre-wrap;";
      document.body.appendChild(box);
      const refresh = () => {
        const caps = window.LHU_WEBGL || {};
        const errs = (window.LHU_ERRORS || []).map(e => e.kind + ": " + e.detail).join("\n");
        box.textContent = "WEBGL: " + JSON.stringify(caps, null, 0) + "\n\nERRORS:\n" + (errs || "(none)");
      };
      refresh();
      setInterval(refresh, 2000);
    } catch (e) {}
  }
  window.LHU_SHARED = { logLhuError, attachContextLossHandler, setupDebugOverlay };

  // Shared lightbox and image-zoom implementation (identical on both page families).
  /* 6. Shared Lightbox Viewer */
  let imageLightbox = null;
  let lightboxPreviousFocus = null;
  const LHU_ZOOM_MAX_PERCENT = 700;

function ensureImageLightbox() {
    if (imageLightbox) return imageLightbox;

    const overlay = document.createElement('div');
    overlay.className = 'lhu-lightbox';
    overlay.hidden = true;
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', sharedText.imageView);

    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'lhu-lightbox__close';
    close.setAttribute('aria-label', sharedText.close);
    close.title = sharedText.close;
    close.textContent = '×';

    const stage = document.createElement('div');
    stage.className = 'lhu-lightbox__stage';
    stage.tabIndex = 0;
    stage.setAttribute('aria-label', sharedText.imageStage);

    const image = document.createElement('img');
    image.className = 'lhu-lightbox__image';
    image.alt = '';
    image.draggable = false;
    image.decoding = 'async';
    stage.appendChild(image);

    const controls = document.createElement('div');
    controls.className = 'lhu-lightbox__controls';

    const minus = document.createElement('button');
    minus.type = 'button';
    minus.className = 'lhu-lightbox__zoom-button';
    minus.textContent = '−';
    minus.setAttribute('aria-label', sharedText.zoomOut);

    const percentInput = document.createElement('input');
    percentInput.type = 'number';
    percentInput.className = 'lhu-lightbox__zoom-input';
    percentInput.min = '0';
    percentInput.max = String(LHU_ZOOM_MAX_PERCENT);
    percentInput.value = '0';
    percentInput.setAttribute('aria-label', sharedText.zoomValue);

    const percentSuffix = document.createElement('span');
    percentSuffix.className = 'lhu-lightbox__zoom-suffix';
    percentSuffix.textContent = '%';

    const plus = document.createElement('button');
    plus.type = 'button';
    plus.className = 'lhu-lightbox__zoom-button';
    plus.textContent = '+';
    plus.setAttribute('aria-label', sharedText.zoomIn);

    const fit = document.createElement('button');
    fit.type = 'button';
    fit.className = 'lhu-lightbox__zoom-button lhu-lightbox__fit';
    fit.textContent = '↺';
    fit.setAttribute('aria-label', sharedText.fitImage);

    controls.append(minus, percentInput, percentSuffix, plus, fit);
    const hint = document.createElement('p');
    hint.className = 'lhu-lightbox__hint';
    hint.textContent = sharedText.zoomHint;

    overlay.append(close, stage, controls, hint);
    document.body.appendChild(overlay);

    let zoomPercent = 0, zoomScale = 1, fitScale = 1, panX = 0, panY = 0;
    const pointers = new Map();
    let dragStart = null, pinchStart = null;

    const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
    const stageCenter = () => ({ x: stage.clientWidth / 2, y: stage.clientHeight / 2 });

    function measureFitScale() {
      if (!image.naturalWidth || !image.naturalHeight || !stage.clientWidth || !stage.clientHeight) return 1;
      return Math.min(stage.clientWidth / image.naturalWidth, stage.clientHeight / image.naturalHeight, 1);
    }

    function scaleFromPercent(value) {
      const p = clamp(Number(value) || 0, 0, LHU_ZOOM_MAX_PERCENT);
      return p <= 100 ? fitScale + (1 - fitScale) * (p / 100) : p / 100;
    }

    function percentFromScale(scale) {
      if (scale <= 1) {
        if (fitScale >= 0.9999) return scale >= 0.9999 ? 100 : 0;
        return clamp(((scale - fitScale) / (1 - fitScale)) * 100, 0, 100);
      }
      return clamp(scale * 100, 100, LHU_ZOOM_MAX_PERCENT);
    }

    function clampPan() {
      if (!image.naturalWidth || !image.naturalHeight) { panX = 0; panY = 0; return; }
      const maxX = Math.max(0, (image.naturalWidth * zoomScale - stage.clientWidth) / 2);
      const maxY = Math.max(0, (image.naturalHeight * zoomScale - stage.clientHeight) / 2);
      panX = clamp(panX, -maxX, maxX);
      panY = clamp(panY, -maxY, maxY);
    }

    function render() {
      clampPan();
      image.style.width = image.naturalWidth ? `${image.naturalWidth}px` : 'auto';
      image.style.height = image.naturalHeight ? `${image.naturalHeight}px` : 'auto';
      image.style.transform = `translate3d(${panX}px, ${panY}px, 0) translate(-50%, -50%) scale(${zoomScale})`;
      percentInput.value = String(Math.round(zoomPercent));
      minus.disabled = zoomPercent <= 0;
      plus.disabled = zoomPercent >= LHU_ZOOM_MAX_PERCENT;
      stage.classList.toggle('is-pannable', zoomPercent > 0 && (image.naturalWidth * zoomScale > stage.clientWidth + 1 || image.naturalHeight * zoomScale > stage.clientHeight + 1));
    }

    function applyScale(nextScale, anchorClientX, anchorClientY) {
      const newScale = clamp(nextScale, fitScale, LHU_ZOOM_MAX_PERCENT / 100);
      if (!image.naturalWidth || !image.naturalHeight || Math.abs(newScale - zoomScale) < 0.0001) return;
      const rect = stage.getBoundingClientRect();
      const center = stageCenter();
      const anchorX = (anchorClientX == null ? rect.left + center.x : anchorClientX) - rect.left - center.x;
      const anchorY = (anchorClientY == null ? rect.top + center.y : anchorClientY) - rect.top - center.y;
      const ratio = newScale / zoomScale;
      panX = anchorX - (anchorX - panX) * ratio;
      panY = anchorY - (anchorY - panY) * ratio;
      zoomScale = newScale;
      zoomPercent = percentFromScale(newScale);
      render();
    }

    function setZoomPercent(value) {
      const parsed = Number(value);
      if (!Number.isFinite(parsed)) return;
      zoomPercent = clamp(parsed, 0, LHU_ZOOM_MAX_PERCENT);
      const targetScale = scaleFromPercent(zoomPercent);
      const ratio = targetScale / Math.max(0.0001, zoomScale);
      panX *= ratio;
      panY *= ratio;
      zoomScale = targetScale;
      if (zoomPercent === 0) { panX = 0; panY = 0; }
      render();
    }

    function fitToWindow() {
      fitScale = measureFitScale();
      zoomPercent = 0;
      zoomScale = fitScale;
      panX = 0;
      panY = 0;
      render();
    }

    close.addEventListener('click', closeLightbox);
    minus.addEventListener('click', () => setZoomPercent(zoomPercent - 25));
    plus.addEventListener('click', () => setZoomPercent(zoomPercent + 25));
    fit.addEventListener('click', fitToWindow);
    percentInput.addEventListener('change', () => setZoomPercent(percentInput.value === '' ? zoomPercent : Number(percentInput.value)));
    overlay.addEventListener('click', (e) => { if (e.target === overlay) closeLightbox(); });
    stage.addEventListener('wheel', (e) => {
      if (overlay.hidden || !image.naturalWidth) return;
      e.preventDefault();
      applyScale(zoomScale * (e.deltaY < 0 ? 1.12 : 1 / 1.12), e.clientX, e.clientY);
    }, { passive: false });

    stage.addEventListener('pointerdown', (e) => {
      if (overlay.hidden || e.target.closest('button')) return;
      stage.setPointerCapture?.(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 2) {
        const pts = [...pointers.values()];
        const rect = stage.getBoundingClientRect();
        const midX = (pts[0].x + pts[1].x) / 2;
        const midY = (pts[0].y + pts[1].y) / 2;
        pinchStart = {
          distance: Math.max(1, Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y)),
          scale: zoomScale, panX, panY, midX, midY,
          localX: midX - rect.left - stage.clientWidth / 2,
          localY: midY - rect.top - stage.clientHeight / 2
        };
        dragStart = null;
      } else if (pointers.size === 1 && stage.classList.contains('is-pannable')) {
        dragStart = { pointerId: e.pointerId, x: e.clientX, y: e.clientY, panX, panY };
      }
    });

    stage.addEventListener('pointermove', (e) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size >= 2 && pinchStart) {
        const pts = [...pointers.values()];
        const midX = (pts[0].x + pts[1].x) / 2;
        const midY = (pts[0].y + pts[1].y) / 2;
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        const nextScale = clamp(pinchStart.scale * dist / pinchStart.distance, fitScale, LHU_ZOOM_MAX_PERCENT / 100);
        const ratio = nextScale / pinchStart.scale;
        panX = pinchStart.localX - (pinchStart.localX - pinchStart.panX) * ratio + (midX - pinchStart.midX);
        panY = pinchStart.localY - (pinchStart.localY - pinchStart.panY) * ratio + (midY - pinchStart.midY);
        zoomScale = nextScale;
        zoomPercent = percentFromScale(nextScale);
        render();
      } else if (dragStart && dragStart.pointerId === e.pointerId && stage.classList.contains('is-pannable')) {
        panX = dragStart.panX + e.clientX - dragStart.x;
        panY = dragStart.panY + e.clientY - dragStart.y;
        render();
      }
    });

    const finishPointer = (e) => {
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinchStart = null;
      if (pointers.size === 0) dragStart = null;
    };
    stage.addEventListener('pointerup', finishPointer);
    stage.addEventListener('pointercancel', finishPointer);

    document.addEventListener('keydown', (e) => {
      if (!overlay.hidden && e.key === 'Escape') { e.preventDefault(); closeLightbox(); }
    });

    function closeLightbox() {
      overlay.hidden = true;
      image.removeAttribute('src');
      pointers.clear();
      dragStart = null;
      pinchStart = null;
      if (lightboxPreviousFocus && lightboxPreviousFocus.isConnected) lightboxPreviousFocus.focus();
      lightboxPreviousFocus = null;
    }

    image.addEventListener('load', () => { fitToWindow(); stage.focus({ preventScroll: true }); });

    imageLightbox = { overlay, stage, image, close, closeLightbox, setZoomPercent };
    return imageLightbox;
  }

  window.__lhuOpenImageLightbox = (src, alt = sharedText.imageView) => {
    if (!src) return;
    const box = ensureImageLightbox();
    lightboxPreviousFocus = document.activeElement;
    box.image.alt = alt;
    box.overlay.hidden = false;
    box.image.src = src;
    box.close.focus({ preventScroll: true });
  };

  window.__lhuAttachImageZoom = (frame, img, label = sharedText.imageZoom, extraClass = '') => {
    if (!frame || !img) return null;
    let button = frame.querySelector(':scope > .lhu-image-zoom');
    if (button) return button;
    button = document.createElement('button');
    button.type = 'button';
    button.className = `lhu-image-zoom ${extraClass}`.trim();
    button.textContent = '🔍';
    button.setAttribute('aria-label', label);
    button.title = label;
    const syncButton = () => {
      const loaded = Boolean(img.currentSrc || img.src) && img.complete && img.naturalWidth > 0;
      button.disabled = !loaded;
    };
    img.addEventListener('load', syncButton);
    img.addEventListener('error', syncButton);
    button.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      syncButton();
      if (!button.disabled) window.__lhuOpenImageLightbox(img.currentSrc || img.src, img.alt || label);
    });
    frame.appendChild(button);
    syncButton();
    return button;
  };
  window.__lhuCloseImageLightbox = () => {
    if (imageLightbox && !imageLightbox.overlay.hidden) imageLightbox.closeLightbox();
  };

  if (runtimeKind === 'head') {
    // Landing page and 3D Heads shell runtime.
  window.__lhuCleanups = [];
  window.__lhuRegisterCleanup = (fn) => {
    if (typeof fn === 'function') window.__lhuCleanups.push(fn);
  };
  let vhsImageObserver = null;
  function runCleanups() {
    window.__lhuCleanups.forEach(fn => { try { fn(); } catch (e) {} });
    window.__lhuCleanups = [];
    if (vhsImageObserver) { vhsImageObserver.disconnect(); vhsImageObserver = null; }
  }

  /* 1. Door Tiles */
  const doorPanel = document.querySelector('.door-panel');
  if (doorPanel) {
    const fragment = document.createDocumentFragment();
    for (let i = 0; i < 32; i++) {
      const tile = document.createElement('div');
      tile.className = 'door-tile';
      fragment.appendChild(tile);
    }
    doorPanel.appendChild(fragment);
  }

  /* 2. Theme Management */
  const THEMES = ['light', 'dark', 'mono-gray', 'mono-green', 'crt'];
  const THEME_ICONS = { light: '☀', dark: '☾', 'mono-gray': '░', 'mono-green': '▓', crt: '▤' };
  const themeBtn = document.getElementById('themeToggle');

function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem('lhu-theme', theme); } catch (e) {}
    if (themeBtn) {
      themeBtn.textContent = THEME_ICONS[theme] || '☀';
      themeBtn.setAttribute('aria-label', sharedText.theme);
      themeBtn.title = `${sharedText.theme}: ${theme}`;
    }
  }
  let currentTheme = 'dark';
  try {
    currentTheme = localStorage.getItem('lhu-theme') || 'dark';
  } catch (e) {}
  if (!THEMES.includes(currentTheme)) currentTheme = 'dark';
  applyTheme(currentTheme);

  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const idx = THEMES.indexOf(currentTheme);
      currentTheme = THEMES[(idx + 1) % THEMES.length];
      applyTheme(currentTheme);
    });
  }

  /* 3. Global Audio Mute + Ducky artwork states */
  const audioBtn = document.getElementById('audioToggle');
  const audioDuckImg = audioBtn?.querySelector('img');
  const quackAudio = document.getElementById('quackAudio');
  const duckOnSrc = audioDuckImg?.dataset.duckOn || 'pixelart/duck.png';
  const duckMutedSrc = audioDuckImg?.dataset.duckMuted || 'pixelart/ghostduck.png';
  let isMuted = false;
  try { isMuted = localStorage.getItem('lhu-duck-muted') === 'true'; } catch (e) {}

function syncAudioButtonAppearance() {
    if (!audioBtn) return;
    audioBtn.classList.toggle('muted', isMuted);
    if (audioDuckImg) {
      const nextSrc = isMuted ? duckMutedSrc : duckOnSrc;
      if (audioDuckImg.getAttribute('src') !== nextSrc) {
        audioDuckImg.setAttribute('src', nextSrc);
      }
    }
    audioBtn.setAttribute('aria-label', isMuted ? sharedText.audioOff : sharedText.audioOn);
    audioBtn.setAttribute('title', isMuted ? sharedText.audioOff : sharedText.audioOn);
  }

function applyDuckMute() {
    // Ghost Duck is deliberately scoped to the single navigation quack sample.
    // It must not mute the index intro, background music, video or 3D synth FX.
    if (quackAudio) quackAudio.muted = isMuted;
    syncAudioButtonAppearance();
  }
  applyDuckMute();

  audioBtn?.addEventListener('click', () => {
    isMuted = !isMuted;
    try { localStorage.setItem('lhu-duck-muted', String(isMuted)); } catch (e) {}
    applyDuckMute();
  });

  /* 4. Category Panel + Quack */
  const collapseBtn = document.getElementById('collapseToggle');
  const stripWrapper = document.getElementById('stripWrapper');
  const categoryPanel = document.getElementById('categorySpherePanel');
  const categoryTicker = document.getElementById('duckCrt');
  let categoriesOpen = true;

function setCategoryMenuOpen(open) {
    categoriesOpen = Boolean(open);
    // The moving planet stripe is the one and only visible category panel.
    categoryTicker?.classList.toggle('is-collapsed', !categoriesOpen);
    categoryTicker?.setAttribute('aria-hidden', String(!categoriesOpen));
    // Collapse the whole top strip to just the duck button for more space.
    stripWrapper?.classList.toggle('is-collapsed', !categoriesOpen);
    // Retain an empty, hidden legacy panel node for compatibility with old code.
    categoryPanel?.classList.add('is-closed');
    categoryPanel?.setAttribute('aria-hidden', 'true');
    collapseBtn?.setAttribute('aria-expanded', String(categoriesOpen));
    collapseBtn?.setAttribute('aria-label', categoriesOpen ? sharedText.categoryClose : sharedText.categoryOpen);
    if (collapseBtn) collapseBtn.title = categoriesOpen ? sharedText.categoryClose : sharedText.categoryOpen;
    if (categoriesOpen) requestAnimationFrame(() => window.__lhuRestartCategoryMarquee?.());
    else window.__lhuSetCategoryMarqueePaused?.(true);
  }
  setCategoryMenuOpen(true);

  /* The far-right duck folds the moving category stripe and quacks. */
  collapseBtn?.addEventListener('click', () => {
    if (quackAudio && !isMuted) {
      quackAudio.pause();
      quackAudio.currentTime = 0;
      quackAudio.play().catch(() => {});
    }
    setCategoryMenuOpen(!categoriesOpen);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && categoriesOpen) setCategoryMenuOpen(false);
  });

  /* 5. Category Routing */
  // Category content lives in the standalone HTML pages. Route changes use
  // normal document navigation; no text fragments are fetched or injected.
  // Clean canonical routes: no numbers, no file extensions.
  const LHU_BASE_PATH = new URL(document.baseURI).pathname.replace(/\/+$/, '');
  const lhuPath = (path) => LHU_BASE_PATH + path;
  const categoryPaths = {
    'ABOUT': lhuPath('/about'),
    'VHS MULTIVERSE': lhuPath('/vhsmultiverse'),
    'HUMANART': lhuPath('/humanart'),
    'PROJECTS': lhuPath('/projects'),
    'STORYTIME': lhuPath('/storytime'),
    'MUSIC': lhuPath('/music'),
    'CONTACT': lhuPath('/contact'),
    'DONATE': lhuPath('/donate')
  };
  // Old numbered routes and old .html bookmark URLs stay valid as aliases.
  const legacyCategoryPaths = {
    'ABOUT': lhuPath('/01_about'),
    'VHS MULTIVERSE': lhuPath('/02_vhsmultiverse'),
    'HUMANART': lhuPath('/03_humanart'),
    'PROJECTS': lhuPath('/04_projects'),
    'STORYTIME': lhuPath('/05_storytime'),
    'MUSIC': lhuPath('/06_music'),
    'CONTACT': lhuPath('/07_contact'),
    'DONATE': lhuPath('/08_donate')
  };
  // The old UI label "HIRE ME" produced this bookmark; keep it as an alias.
  const legacyUiAliases = { 'CONTACT': lhuPath('/hire-me') };
  const legacyFileRoutes = {
    'ABOUT': lhuPath('/01_about.html'),
    'VHS MULTIVERSE': lhuPath('/02_vhsmultiverse.html'),
    'HUMANART': lhuPath('/03_humanart.html'),
    'PROJECTS': lhuPath('/04_projects.html'),
    'STORYTIME': lhuPath('/05_storytime.html'),
    'MUSIC': lhuPath('/06_music.html'),
    'CONTACT': lhuPath('/07_contact.html'),
    'DONATE': lhuPath('/08_donate.html')
  };
  const routeCategories = Object.fromEntries(
    [...Object.entries(categoryPaths), ...Object.entries(legacyCategoryPaths), ...Object.entries(legacyUiAliases), ...Object.entries(legacyFileRoutes)]
      .map(([category, route]) => [route, category])
  );

  const normalizePath = (path) => (path || '/').toLowerCase().replace(/\/+$/, '') || '/';
  const canonicalEl = document.querySelector('link[rel="canonical"]');

function setCanonical(category) {
    const route = categoryPaths[category];
    if (canonicalEl && route) canonicalEl.href = 'https://www.lightninghornunicorn.com' + route.slice(LHU_BASE_PATH.length);
  }

function restoreGithubPagesRoute() {
    const encodedRoute = new URLSearchParams(window.location.search).get('__lhu_route');
    if (!encodedRoute) return null;
    try {
      const requested = new URL(encodedRoute, window.location.origin);
      if (requested.origin !== window.location.origin) return null;
      const category = routeCategories[normalizePath(requested.pathname)];
      if (!category) return null;
      const cleanUrl = categoryPaths[category] + requested.search + requested.hash;
      window.history.replaceState({ lhuCategory: category }, '', cleanUrl);
      setCanonical(category);
      return category;
    } catch (error) {
      return null;
    }
  }

function categoryFromHash(hash = window.location.hash) {
    const normalized = (hash ? (hash.startsWith('#/') ? hash : '#/' + hash.slice(1).replace(/^\//, '')) : '').toLowerCase();
    const hashRoutes = Object.fromEntries(
      Object.entries(routeCategories).map(([route, category]) => [route.slice(LHU_BASE_PATH.length).replace(/^\//, '#/'), category])
    );
    return hashRoutes[normalized.replace(/\/+$/, '')] || null;
  }

function categoryFromLocation() {

    // (seit Entfernung der Verzeichnis-Stubs gibt es dafür keine Datei mehr).
    if (normalizePath(window.location.pathname) === lhuPath('/downloads')) {
      window.location.replace(lhuPath('downloads.html') + window.location.search + window.location.hash);
      return null;
    }
    const restored = restoreGithubPagesRoute();
    if (restored) return restored;
    return routeCategories[normalizePath(window.location.pathname)] || categoryFromHash();
  }

function writeCategoryRoute(category, replace = false) {
    const route = categoryPaths[category];
    if (!route) return;
    setCanonical(category);
    const currentPath = normalizePath(window.location.pathname);
    const suffix = window.location.search + window.location.hash;
    if (currentPath === route) {
      if (window.location.pathname !== route) {
        window.history.replaceState({ lhuCategory: category }, '', route + suffix);
      }
      return;
    }
    const method = replace ? 'replaceState' : 'pushState';
    window.history[method]({ lhuCategory: category }, '', route + suffix);
  }

  const mainContent = document.getElementById('mainContent');
  let currentCategory = '';

  let categoryLoadToken = 0;
  let categoryTransitionTimer = null;

  function triggerCategoryChange(cat, options = {}) {
    const targetPath = categoryPaths[cat];
    if (!targetPath) return;

    // Ignore duplicate clicks while the same destination is already pending.
    if (cat === currentCategory && categoryTransitionTimer !== null) return;
    if (options.updateHistory !== false) writeCategoryRoute(cat, false);

    const door = document.getElementById('door-overlay');
    const loadToken = ++categoryLoadToken;
    if (categoryTransitionTimer !== null) {
      clearTimeout(categoryTransitionTimer);
      categoryTransitionTimer = null;
    }

    currentCategory = cat;
    window.__lhuCloseImageLightbox?.();
    try {
      runCleanups();
    } catch (error) {
      console.warn('[LHU] A page cleanup failed before navigation; continuing.', error);
    }

    if (door) {
      door.setAttribute('data-category', cat);
      // The shell may have been display:none. Re-establish and flush the
      // off-screen open state before closing, otherwise the first transition
      // can be skipped because the browser only sees the final class.
      if (!door.classList.contains('open')) {
        door.classList.remove('closed');
        door.classList.add('open');
      }
      void door.offsetHeight;
      door.classList.remove('open');
      door.classList.add('closed');
    }

    document.querySelectorAll('.sphere-category, .marquee-category').forEach(item => {
      const isActive = item.getAttribute('data-cat') === cat;
      item.classList.toggle('active', isActive);
      item.classList.toggle('is-spinning', isActive);
      item.setAttribute('aria-current', isActive ? 'page' : 'false');
      item.closest('.sphere-option')?.classList.toggle('is-active', isActive);
    });

    const transitionDelay = door ? 1000 : 0;
    categoryTransitionTimer = window.setTimeout(() => {
      if (loadToken !== categoryLoadToken) return;
      // The clean route is resolved by 404.html to the corresponding
      // standalone .html page on the static host.
      window.location.replace(targetPath + window.location.search + window.location.hash);
    }, transitionDelay);
  }

  /* 7. Build Sphere Category Field */
  const CATS = ['ABOUT', 'VHS MULTIVERSE', 'HUMANART', 'PROJECTS', 'STORYTIME', 'MUSIC', 'CONTACT', 'DONATE'];
  const sphereGrid = document.getElementById('categorySphereGrid');
  if (sphereGrid) {
    const marqueeTrack = document.getElementById('categoryMarqueeTrack');
    const makeMarqueeItem = (cat, index) => {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = `marquee-category sphere-material-${index + 1}`;
      item.dataset.cat = cat;
      item.setAttribute('aria-label', `${cat}: ${uiLanguage === 'de' ? 'Kategorie öffnen' : 'Open category'}`);
      const dial = document.createElement('span'); dial.className = 'marquee-dial';
      dial.setAttribute('aria-hidden', 'true');
      dial.innerHTML = '<svg class="eleven-dial-svg" viewBox="0 0 32 32" aria-hidden="true"><circle class="eleven-outer" cx="16" cy="16" r="14.6"/><circle class="eleven-inner" cx="16" cy="16" r="8.3"/><text class="eleven-zero" x="1.5" y="19.1">0</text><text class="eleven-eleven" x="30.5" y="19.1" text-anchor="end">11</text><g class="eleven-orbit"><circle class="eleven-marker" cx="16" cy="7.7" r="1.7"/></g></svg>';
      const label = document.createElement('span'); label.className = 'marquee-label'; label.textContent = cat;
      item.append(dial, label);
      return item;
    };
    if (marqueeTrack) {
      const firstGroup = document.createElement('div');
      firstGroup.className = 'marquee-group';
      CATS.forEach((cat, index) => firstGroup.appendChild(makeMarqueeItem(cat, index)));
      marqueeTrack.replaceChildren(firstGroup);
      // Clicks are handled by the single drag-aware listener further below.
      // A second listener here used to double-trigger every navigation.
    }

    // Seamless, pointer-influenced planet marquee. Each repeated group has the exact
    // measured width of the original group, so wrapping never exposes a gap.
    let marqueeAnimation = null;
    let marqueeResizeObserver = null;
    let marqueeBuildFrame = 0;
    let marqueeBaseDuration = 0;
    let marqueeGroupWidth = 0;
    let marqueePointerDown = false;
    let marqueeDragged = false;
    let marqueeLastX = 0;
    let marqueeDragStartX = 0;
    let marqueeStartTime = 0;

    const wrapMarqueeTime = (value) => {
      if (!marqueeBaseDuration) return 0;
      return ((value % marqueeBaseDuration) + marqueeBaseDuration) % marqueeBaseDuration;
    };
    const refreshMarqueeActive = () => {
      marqueeTrack?.querySelectorAll('.marquee-category').forEach(button => {
        const active = button.dataset.cat === currentCategory;
        button.classList.toggle('active', active);
        button.classList.toggle('is-spinning', active);
        if (!button.closest('.marquee-group')?.hasAttribute('aria-hidden')) {
          button.setAttribute('aria-current', active ? 'page' : 'false');
        }
      });
    };
    const setMarqueePointerSpeed = (clientX) => {
      if (!marqueeAnimation || marqueePointerDown) return;
      const rect = categoryTicker.getBoundingClientRect();
      const progress = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
      // Moving the pointer across the rail smoothly changes its travel speed.
      marqueeAnimation.playbackRate = 0.55 + progress * 1.25;
    };
    const startCategoryMarquee = () => {
      if (!marqueeTrack || !categoryTicker || categoryTicker.classList.contains('is-collapsed')) return;

      // The endless category rail is the site's primary navigation and always
      // moves (owner decision), independent of the OS reduced-motion setting.
      cancelAnimationFrame(marqueeBuildFrame);
      marqueeBuildFrame = requestAnimationFrame(() => {
        const baseGroup = marqueeTrack.querySelector('.marquee-group');
        const viewportWidth = categoryTicker.clientWidth;
        if (!baseGroup || viewportWidth < 2) return;
        const groupWidth = baseGroup.getBoundingClientRect().width;
        if (!Number.isFinite(groupWidth) || groupWidth < 2) return;
        if (marqueeAnimation && Math.abs(marqueeGroupWidth - groupWidth) < 1 && marqueeAnimation.playState !== 'idle') {
          if (marqueeAnimation.playState === 'paused') marqueeAnimation.play();
          return;
        }
        if (marqueeAnimation) { marqueeAnimation.cancel(); marqueeAnimation = null; }
        marqueeGroupWidth = groupWidth;
        const copies = Math.max(3, Math.ceil(viewportWidth / groupWidth) + 2);
        marqueeTrack.replaceChildren();
        for (let i = 0; i < copies; i++) {
          const group = baseGroup.cloneNode(true);
          if (i > 0) {
            group.setAttribute('aria-hidden', 'true');
            group.querySelectorAll('button').forEach(button => button.tabIndex = -1);
          }
          marqueeTrack.appendChild(group);
        }
        // Exact pixel travel for one complete category cycle.
        // The endless right-to-left motion is a core part of the navigation:
        // it stays active so visitors can drag and tap the planets.
        marqueeBaseDuration = Math.max(12000, groupWidth / 52 * 1000);
        marqueeAnimation = marqueeTrack.animate(
          [{ transform: 'translate3d(0px,0,0)' }, { transform: `translate3d(${-groupWidth}px,0,0)` }],
          { duration: marqueeBaseDuration, iterations: Infinity, easing: 'linear' }
        );
        marqueeAnimation.playbackRate = 1;
        marqueeAnimation.play();
        refreshMarqueeActive();
      });
    };
    window.__lhuRestartCategoryMarquee = startCategoryMarquee;
    window.__lhuSetCategoryMarqueePaused = (paused) => {
      if (!marqueeAnimation) return;
      if (paused) marqueeAnimation.pause();
      else if (!categoryTicker.classList.contains('is-collapsed')) marqueeAnimation.play();
    };
    if (marqueeTrack && categoryTicker) {
      let marqueeNavigationPending = false;
      marqueeTrack.addEventListener('click', (event) => {
        if (marqueeDragged) { event.preventDefault(); event.stopPropagation(); marqueeDragged = false; return; }
        const item = event.target.closest('.marquee-category');
        if (!item || !marqueeTrack.contains(item) || marqueeNavigationPending) return;
        marqueeNavigationPending = true;
        marqueeAnimation?.pause();
        item.classList.add('is-spinning');
        item.setAttribute('aria-busy', 'true');
        // triggerCategoryChange starts the door close and knob rotation together.
        triggerCategoryChange(item.dataset.cat);
      });
      categoryTicker.addEventListener('pointerenter', (event) => {
        if (event.pointerType === 'mouse') setMarqueePointerSpeed(event.clientX);
      });
      categoryTicker.addEventListener('pointermove', (event) => {
        if (marqueePointerDown) {
          const delta = event.clientX - marqueeLastX;
          if (Math.abs(event.clientX - marqueeDragStartX) > 6) marqueeDragged = true;
          if (marqueeAnimation && marqueeBaseDuration && marqueeGroupWidth) {
            const pxPerMs = marqueeGroupWidth / marqueeBaseDuration;
            marqueeAnimation.currentTime = wrapMarqueeTime((Number(marqueeAnimation.currentTime) || 0) - delta / pxPerMs);
          }
          marqueeLastX = event.clientX;
        } else if (event.pointerType === 'mouse') {
          setMarqueePointerSpeed(event.clientX);
        }
      });
      categoryTicker.addEventListener('pointerdown', (event) => {
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        marqueePointerDown = true;
        marqueeDragged = false;
        marqueeDragStartX = marqueeLastX = event.clientX;
        marqueeStartTime = Number(marqueeAnimation?.currentTime) || 0;
        marqueeAnimation?.pause();
        try { (event.target.closest('.marquee-category') || categoryTicker).setPointerCapture(event.pointerId); } catch (_) {}
      });
      const finishMarqueeDrag = () => {
        if (!marqueePointerDown) return;
        marqueePointerDown = false;
        if (marqueeAnimation) {
          marqueeAnimation.currentTime = wrapMarqueeTime(Number(marqueeAnimation.currentTime) || marqueeStartTime);
          marqueeAnimation.playbackRate = 1;
          marqueeAnimation.play();
        }
        if (marqueeDragged) setTimeout(() => { marqueeDragged = false; }, 0);
      };
      categoryTicker.addEventListener('pointerup', finishMarqueeDrag);
      categoryTicker.addEventListener('pointercancel', finishMarqueeDrag);
      categoryTicker.addEventListener('lostpointercapture', finishMarqueeDrag);
      categoryTicker.addEventListener('pointerleave', () => {
        if (!marqueePointerDown && marqueeAnimation) marqueeAnimation.playbackRate = 1;
      });
      if ('ResizeObserver' in window) {
        marqueeResizeObserver = new ResizeObserver(startCategoryMarquee);
        marqueeResizeObserver.observe(categoryTicker);
      } else {
        window.addEventListener('resize', startCategoryMarquee, { passive: true });
      }
      if (document.fonts?.ready) document.fonts.ready.then(startCategoryMarquee);
      window.addEventListener('load', startCategoryMarquee, { once: true });
      window.addEventListener('pageshow', startCategoryMarquee);
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) startCategoryMarquee();
      });
      const headerObserver = new MutationObserver(startCategoryMarquee);
      headerObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });
      // The site shell starts hidden behind the intro. Re-measure after it is
      // revealed, otherwise the first width measurement can be zero and no loop starts.
      startCategoryMarquee();
      // This navigation belongs to the global site shell, not to an individual
      // category page. Do NOT register it with runCleanups(): category changes
      // must never cancel its animation or disconnect its resize observers.
    }

    // The old duplicate static sphere menu is intentionally no longer populated.
    // All category navigation now lives in the moving planet stripe above.
  }

  /* 8. Door & Hue Loop */
  let wobbleTime = 0, rgbProgress = 0, lastTime = performance.now(), animationFrame = null;

function loop(time) {
    animationFrame = null;
    if (!document.body.classList.contains('site-mode') || document.hidden) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let dt = Math.min(100, Math.max(0, (time || performance.now()) - lastTime));
    lastTime = time || performance.now();
    rgbProgress = (rgbProgress + dt * 0.0004) % 6;
    document.documentElement.style.setProperty('--dynamic-hue', `${rgbProgress * 60}deg`);

    const door = document.getElementById('door-overlay');
    if (door && !door.classList.contains('open')) {
      wobbleTime += dt * 0.001;
      let tx = 0, ty = 0, rot = 0, rotY = 0, sx = 1, sy = 1, skx = 0, filter = 'none', t = 0;
      switch (currentCategory) {
        case 'ABOUT':
          t = wobbleTime * Math.PI * 2 / 0.9; ty = -Math.abs(Math.sin(t)) * 6; break;
        case 'VHS MULTIVERSE':
          t = wobbleTime * Math.PI * 2 / 0.6; skx = Math.sin(t) * -8;
          sx = 1 + Math.sin(t * 2) * 0.03; sy = 1 + Math.cos(t * 2) * 0.03;
          filter = `hue-rotate(${Math.sin(t) * 90}deg)`; break;
        case 'HUMANART':
          t = wobbleTime * Math.PI * 2 / 1.2; rot = Math.sin(t) * 5; skx = Math.sin(t) * 3;
          sx = sy = 1 + Math.sin(t) * 0.05; break;
        case 'PROJECTS':
          t = wobbleTime * Math.PI * 2 / 0.8; tx = Math.sin(t * 3) * 3; ty = Math.cos(t * 4) * 2; rot = Math.sin(t * 5) * 2; break;
        case 'STORYTIME':
          t = wobbleTime * Math.PI * 2 / 1.5; ty = Math.sin(t) * -4; rot = Math.sin(t) * -3; skx = Math.sin(t) * 4; break;
        case 'MUSIC':
          t = wobbleTime * Math.PI * 2 / 1.2; rotY = Math.sin(t) * -18; tx = Math.sin(t) * -3; break;
        case 'CONTACT':
          t = wobbleTime * Math.PI * 2 / 0.5; tx = Math.sin(t) * -2; ty = Math.cos(t) * 2; rot = Math.sin(t * 2) * -3; break;
        case 'DONATE':
          t = wobbleTime * Math.PI * 2 / 0.8; ty = -Math.abs(Math.sin(t)) * 8;
          sx = 1 + Math.cos(t * 2) * 0.05; sy = 1 - Math.cos(t * 2) * 0.05; break;
      }
      door.style.setProperty('--t-tx', tx.toFixed(2) + 'px');
      door.style.setProperty('--t-ty', ty.toFixed(2) + 'px');
      door.style.setProperty('--t-rot', rot.toFixed(2) + 'deg');
      door.style.setProperty('--t-rotY', rotY.toFixed(2) + 'deg');
      door.style.setProperty('--t-sx', sx.toFixed(3));
      door.style.setProperty('--t-sy', sy.toFixed(3));
      door.style.setProperty('--t-skx', skx.toFixed(2) + 'deg');
      door.style.setProperty('--t-fil', filter);
    }
    animationFrame = requestAnimationFrame(loop);
  }

  /* 9. Single-Page App Entry */
  let appEntered = false;
  window.__lhuEnterMainSite = function(options = {}) {
    const firstEntry = !appEntered;
    const entryCategory = options.category || 'ABOUT';

    // Mark entry, but treat all visual/audio teardown as best-effort. On the
    // first attempt a Three.js disposal or media API can throw; that must not
    // abort the actual navigation and force the visitor to click twice.
    if (firstEntry) {
      appEntered = true;
      const safeCleanup = (label, callback) => {
        try {
          if (typeof callback === 'function') callback();
        } catch (error) {
          console.warn(`[LHU] ${label} cleanup failed; continuing to MAIN PAGE.`, error);
        }
      };

      safeCleanup('Intro', () => window.__lhuStopIntro?.(true));
      safeCleanup('Integrated 3D controls', () => window.__lhuDisposeKoboStudio?.());
      safeCleanup('Index 3D', () => window.__lhuPauseIndexExperience?.());
      safeCleanup('Background', () => window.__lhuPauseMatrixBackground?.());
      // Do NOT remove the intro DOM here. A deferred Three.js module may still
      // be initializing against those nodes (e.g. when a CDN import is slow).
      // body.site-mode already hides the intro via CSS; removal only saves a
      // few KB at the cost of breaking that late initialization.
      safeCleanup('Background audio', () => document.getElementById('background-music')?.pause());

      const indexExperience = document.getElementById('lhu-index-experience');
      if (indexExperience) indexExperience.hidden = true;
    }

    // These state changes always run, including on repeated activation.
    document.body.classList.remove('intro-mode');
    document.body.classList.add('site-mode');
    const shell = document.getElementById('site-shell');
    if (shell) shell.hidden = false;
    // The intro button is hidden on entry; without an explicit focus move the
    // keyboard user lands on <body> with no indication of the new context.
    if (mainContent) {
      requestAnimationFrame(() => {
        try { mainContent.focus({ preventScroll: true }); }
        catch (_) { mainContent.focus(); }
      });
    }
    // The marquee is measured only after the hidden shell has entered layout.
    // Two frames allow display, flex sizing and web fonts to settle first.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      window.__lhuRestartCategoryMarquee?.();
    }));

    // Keep "/" in history when the visitor entered from the 3D index, so the
    // browser Back button can take them home. A deep link keeps replaceState.
    const enteredFromIndex = normalizePath(window.location.pathname) === '/';
    writeCategoryRoute(entryCategory, firstEntry && !enteredFromIndex);
    try { applyDuckMute(); } catch (error) {
      console.warn('[LHU] Audio state could not be synchronized; continuing.', error);
    }
    if (animationFrame === null) animationFrame = requestAnimationFrame(loop);
    triggerCategoryChange(entryCategory, { updateHistory: false });
  };

  // Returning to the 3D index is a fresh boot: the intro and Three.js module
  // have no reliable resume API once they were stopped. A hard navigation is
  // the stable way to get the exact same state as a fresh visit to "/".
  window.__lhuReturnToIndex = () => {
    try { runCleanups(); } catch (error) {
      console.warn('[LHU] Cleanup before returning to index failed.', error);
    }
    const atRoot = window.location.pathname.replace(/\/+$/, '') === '';
    if (atRoot) window.location.reload();
    else window.location.assign(lhuPath('index.html'));
  };

  // From the intro, MAIN PAGE enters the site. From inside a category page,
  // the same control takes the visitor back to the 3D index.
  window.__lhuNavigateToMainPage = () => {
    if (document.body.classList.contains('site-mode')) {
      window.__lhuReturnToIndex?.();
      return;
    }
    window.__lhuEnterMainSite({ category: 'ABOUT' });
  };
  const enterMainPage = () => window.__lhuNavigateToMainPage();

  // Bind these controls only here. Duplicate module-level listeners previously
  // made the navigation order-dependent and obscured the actual route change.
  document.getElementById('navigate-to-main')?.addEventListener('click', enterMainPage);
  document.getElementById('btn-skip-main')?.addEventListener('click', () => {
    window.__lhuStopIntro?.(true);
    enterMainPage();
  });

  const directCategory = categoryFromLocation();
  if (directCategory) window.__lhuEnterMainSite({ category: directCategory });

function restoreCategoryFromLocation() {
    const targetCategory = categoryFromLocation();
    if (!targetCategory) {
      // Browser Back from a category to "/" must really leave the site shell.
      // Otherwise the URL is "/" while the old category content stays visible.
      if (appEntered) window.__lhuReturnToIndex?.();
      return;
    }
    if (!appEntered) window.__lhuEnterMainSite({ category: targetCategory });
    else triggerCategoryChange(targetCategory, { updateHistory: false });
  }
  window.addEventListener('popstate', restoreCategoryFromLocation);
  window.addEventListener('hashchange', restoreCategoryFromLocation);

  } else if (runtimeKind === 'mainpages') {
    // Standalone category-page runtime.
(function () {
  'use strict';
  /* SHARED: lhu-page-runtime v1 — 8 copies, change all together */
  /* Purpose-built for standalone category pages. Derived from lhu-shared-js. */

  var LHU_BASE_PATH = new URL(document.baseURI).pathname.replace(/\/+$/, '');
  var lhuPath = function (path) { return LHU_BASE_PATH + '/' + path.replace(/^\//, ''); };
  var ROUTES = {
    'ABOUT': lhuPath('about.html'),
    'VHS MULTIVERSE': lhuPath('vhsmultiverse.html'),
    'HUMANART': lhuPath('humanart.html'),
    'PROJECTS': lhuPath('projects.html'),
    'STORYTIME': lhuPath('storytime.html'),
    'MUSIC': lhuPath('music.html'),
    'CONTACT': lhuPath('contact.html'),
    'DONATE': lhuPath('donate.html')
  };
  var CATS = ['ABOUT', 'VHS MULTIVERSE', 'HUMANART', 'PROJECTS', 'STORYTIME', 'MUSIC', 'CONTACT', 'DONATE'];

  var lang = (navigator.language || navigator.userLanguage || 'en').toLowerCase().startsWith('de') ? 'de' : 'en';
  window.LHU_LANGUAGE = lang;

  window.__lhuCleanups = [];
  window.__lhuRegisterCleanup = function (fn) {
    if (typeof fn === 'function') window.__lhuCleanups.push(fn);
  };

  var mainContent = document.getElementById('mainContent');
  var a11yStatus = document.getElementById('a11yStatus');

  /* Language: resolve the same data-lang-en/de attributes the SPA shell used. */
  // Resolve language attributes across the whole document, not only the main element:
  // skip link, fallback overlay, counters and other shared UI need it too.
  document.querySelectorAll('[data-lang-' + lang + ']').forEach(function (el) {
    var text = el.getAttribute('data-lang-' + lang);
    if (text !== null) el.innerHTML = text;
  });

  /* Door tiles: keep the pixel-art door build identical to the original shell. */
  var doorPanel = document.querySelector('.door-panel');
  if (doorPanel && !doorPanel.children.length) {
    var frag = document.createDocumentFragment();
    for (var d = 0; d < 32; d++) {
      var tile = document.createElement('div');
      tile.className = 'door-tile';
      frag.appendChild(tile);
    }
    doorPanel.appendChild(frag);
  }

  /* Theme: identical cycle and persistence as lhu-shared-js. */
  var THEMES = ['light', 'dark', 'mono-gray', 'mono-green', 'crt'];
  var THEME_ICONS = { light: '☀', dark: '☾', 'mono-gray': '░', 'mono-green': '▓', crt: '▤' };
  var themeBtn = document.getElementById('themeToggle');
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem('lhu-theme', theme); } catch (e) {}
    if (themeBtn) {
      themeBtn.textContent = THEME_ICONS[theme] || '☀';
      themeBtn.setAttribute('aria-label', sharedText.theme);
      themeBtn.title = sharedText.theme + ': ' + theme;
    }
  }
  var currentTheme = 'dark';
  try { currentTheme = localStorage.getItem('lhu-theme') || 'dark'; } catch (e) {}
  if (THEMES.indexOf(currentTheme) === -1) currentTheme = 'dark';
  applyTheme(currentTheme);
  if (themeBtn) {
    themeBtn.addEventListener('click', function () {
      currentTheme = THEMES[(THEMES.indexOf(currentTheme) + 1) % THEMES.length];
      applyTheme(currentTheme);
    });
  }

  /* Audio: only the navigation quack is muted by the duck button. */
  var audioBtn = document.getElementById('audioToggle');
  var audioDuckImg = audioBtn ? audioBtn.querySelector('img') : null;
  var quackAudio = document.getElementById('quackAudio');
  var duckOnSrc = (audioDuckImg && audioDuckImg.dataset.duckOn) || 'pixelart/duck.png';
  var duckMutedSrc = (audioDuckImg && audioDuckImg.dataset.duckMuted) || 'pixelart/ghostduck.png';
  var isMuted = false;
  try { isMuted = localStorage.getItem('lhu-duck-muted') === 'true'; } catch (e) {}
  function syncAudioButtonAppearance() {
    if (!audioBtn) return;
    audioBtn.classList.toggle('muted', isMuted);
    if (audioDuckImg) {
      var nextSrc = isMuted ? duckMutedSrc : duckOnSrc;
      if (audioDuckImg.getAttribute('src') !== nextSrc) audioDuckImg.setAttribute('src', nextSrc);
    }
    audioBtn.setAttribute('aria-label', isMuted ? sharedText.audioOff : sharedText.audioOn);
    audioBtn.setAttribute('title', isMuted ? sharedText.audioOff : sharedText.audioOn);
  }
  function applyDuckMute() {
    if (quackAudio) quackAudio.muted = isMuted;
    syncAudioButtonAppearance();
  }
  applyDuckMute();
  if (audioBtn) {
    audioBtn.addEventListener('click', function () {
      isMuted = !isMuted;
      try { localStorage.setItem('lhu-duck-muted', String(isMuted)); } catch (e) {}
      applyDuckMute();
    });
  }

  /* Stripe collapse: the far-right duck folds the rail to make room. */
  var collapseBtn = document.getElementById('collapseToggle');
  var stripWrapper = document.getElementById('stripWrapper');
  var categoryPanel = document.getElementById('categorySpherePanel');
  var categoryTicker = document.getElementById('duckCrt');
  var categoriesOpen = true;
  function setCategoryMenuOpen(open) {
    categoriesOpen = Boolean(open);
    if (categoryTicker) {
      categoryTicker.classList.toggle('is-collapsed', !categoriesOpen);
      categoryTicker.setAttribute('aria-hidden', String(!categoriesOpen));
    }
    if (stripWrapper) stripWrapper.classList.toggle('is-collapsed', !categoriesOpen);
    if (categoryPanel) {
      categoryPanel.classList.add('is-closed');
      categoryPanel.setAttribute('aria-hidden', 'true');
    }
    if (collapseBtn) {
      collapseBtn.setAttribute('aria-expanded', String(categoriesOpen));
      collapseBtn.setAttribute('aria-label', categoriesOpen ? sharedText.categoryClose : sharedText.categoryOpen);
      collapseBtn.title = categoriesOpen ? sharedText.categoryClose : sharedText.categoryOpen;
    }
    if (categoriesOpen) {
      window.__lhuSetCategoryMarqueePaused && window.__lhuSetCategoryMarqueePaused(false);
      requestAnimationFrame(function () { window.__lhuRestartCategoryMarquee && window.__lhuRestartCategoryMarquee(); });
    } else {
      window.__lhuSetCategoryMarqueePaused && window.__lhuSetCategoryMarqueePaused(true);
    }
  }
  setCategoryMenuOpen(true);
  if (collapseBtn) {
    collapseBtn.addEventListener('click', function () {
      if (quackAudio && !isMuted) {
        quackAudio.pause();
        quackAudio.currentTime = 0;
        var p = quackAudio.play();
        if (p && p.catch) p.catch(function () {});
      }
      setCategoryMenuOpen(!categoriesOpen);
    });
  }
  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && categoriesOpen) setCategoryMenuOpen(false);
  });

  /* Endless planet marquee. GPU-only transform, cloned groups, no layout thrash. */
  var marqueeTrack = document.getElementById('categoryMarqueeTrack');
  var marqueeAnim = null;
  var marqueeGroupWidth = 0;
  var marqueeBuildFrame = 0;
  var marqueeBaseDuration = 0;
  var marqueePaused = false;
  var marqueeDragged = false;
  var marqueePointerDown = false;
  var marqueeDragStartX = 0;
  var marqueeStartTime = 0;
  var marqueeLastX = 0;
  var marqueeResizeObserver = null;

  function wrapMarqueeTime(value) {
    if (!marqueeBaseDuration) return 0;
    return ((value % marqueeBaseDuration) + marqueeBaseDuration) % marqueeBaseDuration;
  }
  function setMarqueePointerSpeed(clientX) {
    if (!marqueeAnim || marqueePointerDown) return;
    var rect = categoryTicker.getBoundingClientRect();
    var progress = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    marqueeAnim.playbackRate = 0.55 + progress * 1.25;
  }

  function makeMarqueeItem(cat, index) {
    var item = document.createElement('button');
    item.type = 'button';
    item.className = 'marquee-category sphere-material-' + (index + 1);
    item.setAttribute('data-cat', cat);
    item.setAttribute('aria-label', cat + ': ' + (uiLanguage === 'de' ? 'Kategorie öffnen' : 'Open category'));
    var dial = document.createElement('span');
    dial.className = 'marquee-dial';
    dial.setAttribute('aria-hidden', 'true');
    dial.innerHTML = '<svg class="eleven-dial-svg" viewBox="0 0 32 32" aria-hidden="true"><circle class="eleven-outer" cx="16" cy="16" r="14.6"/><circle class="eleven-inner" cx="16" cy="16" r="8.3"/><text class="eleven-zero" x="1.5" y="19.1">0</text><text class="eleven-eleven" x="30.5" y="19.1" text-anchor="end">11</text><g class="eleven-orbit"><circle class="eleven-marker" cx="16" cy="7.7" r="1.7"/></g></svg>';
    var labelEl = document.createElement('span');
    labelEl.className = 'marquee-label';
    labelEl.textContent = cat;
    item.appendChild(dial);
    item.appendChild(labelEl);
    return item;
  }

  function buildMarquee() {
    if (!marqueeTrack) return null;
    var group = document.createElement('div');
    group.className = 'marquee-group';
    CATS.forEach(function (cat, i) { group.appendChild(makeMarqueeItem(cat, i)); });
    marqueeTrack.replaceChildren(group);
return group;
  }

  function startCategoryMarquee() {
    if (!marqueeTrack || !categoryTicker || categoryTicker.classList.contains('is-collapsed')) return;
    cancelAnimationFrame(marqueeBuildFrame);
    marqueeBuildFrame = requestAnimationFrame(function () {
      var base = marqueeTrack.querySelector('.marquee-group');
      var viewportWidth = categoryTicker.clientWidth;
      if (!base || viewportWidth < 2) return;
      var width = base.getBoundingClientRect().width;
      if (!Number.isFinite(width) || width < 2) return;
      if (marqueeAnim && Math.abs(marqueeGroupWidth - width) < 1 && marqueeAnim.playState !== 'idle') {
        if (!marqueePaused) marqueeAnim.play();
        return;
      }
      if (marqueeAnim) { try { marqueeAnim.cancel(); } catch (e) {} marqueeAnim = null; }
      marqueeGroupWidth = width;
      var copies = Math.max(3, Math.ceil(viewportWidth / width) + 2);
      marqueeTrack.replaceChildren();
      for (var i = 0; i < copies; i++) {
        var clone = base.cloneNode(true);
        if (i > 0) {
          clone.setAttribute('aria-hidden', 'true');
          clone.querySelectorAll('button').forEach(function (b) { b.tabIndex = -1; });
        }
        marqueeTrack.appendChild(clone);
      }
      var duration = Math.max(12000, width / 52 * 1000);
      marqueeBaseDuration = duration;
      marqueeAnim = marqueeTrack.animate(
        [{ transform: 'translate3d(0,0,0)' }, { transform: 'translate3d(' + (-width) + 'px,0,0)' }],
        { duration: duration, iterations: Infinity, easing: 'linear' }
      );
      if (marqueePaused) marqueeAnim.pause();
      refreshMarqueeActive();
    });
  }
  function refreshMarqueeActive() {
    if (!marqueeTrack) return;
    var activeCat = document.getElementById('site-shell') ? document.getElementById('site-shell').dataset.category : '';
    marqueeTrack.querySelectorAll('.marquee-category').forEach(function (b) {
      var active = b.getAttribute('data-cat') === activeCat;
      b.classList.toggle('active', active);
      b.classList.toggle('is-spinning', active);
      b.setAttribute('aria-current', active ? 'page' : 'false');
    });
  }
  window.__lhuRestartCategoryMarquee = startCategoryMarquee;
  window.__lhuSetCategoryMarqueePaused = function (paused) {
    marqueePaused = Boolean(paused);
    if (marqueeAnim) {
      if (marqueePaused) marqueeAnim.pause();
      else if (!categoryTicker.classList.contains('is-collapsed')) marqueeAnim.play();
    }
  };

  if (marqueeTrack && categoryTicker) {
    buildMarquee();
    var marqueeNavigationPending = false;
    marqueeTrack.addEventListener('click', function (event) {
      if (marqueeDragged) { event.preventDefault(); event.stopPropagation(); marqueeDragged = false; return; }
      var item = event.target.closest('.marquee-category');
      if (!item || !marqueeTrack.contains(item) || marqueeNavigationPending) return;
      var cat = item.getAttribute('data-cat');
      var target = ROUTES[cat];
      if (!target) return;
      marqueeNavigationPending = true;
      if (marqueeAnim) marqueeAnim.pause();
      item.classList.add('is-spinning');
      item.setAttribute('aria-busy', 'true');
      // Start the knob rotation and door close in the same click frame.
      closeDoorForNavigation(cat, function () { window.location.assign(target); });
    });

    /* Drag + pointer-influenced speed: same behaviour as the original shell. */
    categoryTicker.addEventListener('pointerenter', function (event) {
      if (event.pointerType === 'mouse') setMarqueePointerSpeed(event.clientX);
    });
    categoryTicker.addEventListener('pointermove', function (event) {
      if (marqueePointerDown) {
        var delta = event.clientX - marqueeLastX;
        if (Math.abs(event.clientX - marqueeDragStartX) > 6) marqueeDragged = true;
        if (marqueeAnim && marqueeBaseDuration && marqueeGroupWidth) {
          var pxPerMs = marqueeGroupWidth / marqueeBaseDuration;
          marqueeAnim.currentTime = wrapMarqueeTime((Number(marqueeAnim.currentTime) || 0) - delta / pxPerMs);
        }
        marqueeLastX = event.clientX;
      } else if (event.pointerType === 'mouse') {
        setMarqueePointerSpeed(event.clientX);
      }
    });
    categoryTicker.addEventListener('pointerdown', function (event) {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      marqueePointerDown = true;
      marqueeDragged = false;
      marqueeDragStartX = marqueeLastX = event.clientX;
      marqueeStartTime = Number(marqueeAnim?.currentTime) || 0;
      marqueeAnim?.pause();
      try { (event.target.closest('.marquee-category') || categoryTicker).setPointerCapture(event.pointerId); } catch (e) {}
    });
    var finishMarqueeDrag = function () {
      if (!marqueePointerDown) return;
      marqueePointerDown = false;
      if (marqueeAnim) {
        marqueeAnim.currentTime = wrapMarqueeTime(Number(marqueeAnim.currentTime) || marqueeStartTime);
        marqueeAnim.playbackRate = 1;
        if (!marqueePaused) marqueeAnim.play();
      }
      if (marqueeDragged) setTimeout(function () { marqueeDragged = false; }, 0);
    };
    categoryTicker.addEventListener('pointerup', finishMarqueeDrag);
    categoryTicker.addEventListener('pointercancel', finishMarqueeDrag);
    categoryTicker.addEventListener('lostpointercapture', finishMarqueeDrag);
    categoryTicker.addEventListener('pointerleave', function () {
      if (!marqueePointerDown && marqueeAnim) marqueeAnim.playbackRate = 1;
    });

    if ('ResizeObserver' in window) {
      marqueeResizeObserver = new ResizeObserver(startCategoryMarquee);
      marqueeResizeObserver.observe(categoryTicker);
    } else {
      window.addEventListener('resize', startCategoryMarquee, { passive: true });
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(startCategoryMarquee);
    window.addEventListener('load', startCategoryMarquee, { once: true });
    window.addEventListener('pageshow', startCategoryMarquee);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) startCategoryMarquee();
    });
    var headerObserver = new MutationObserver(startCategoryMarquee);
    headerObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    startCategoryMarquee();
  }

  /* Every remaining category image gets the same bottom-right magnifier as
     ABOUT. ABOUT and VHS already have their dedicated handlers. */
  function attachUniversalZoom(category) {
    if (category === 'ABOUT' || category === 'VHS MULTIVERSE' ||
        category === 'MUSIC' || category === 'CONTACT' || category === 'DONATE' || !mainContent) return;
    mainContent.querySelectorAll('img').forEach(function (img) {
      if (img.closest('.lhu-lightbox')) return;
      var frame = img.closest('.lhu-image-frame');
      if (!frame) {
        var parent = img.parentElement;
        if (parent && parent.classList && parent.classList.contains('carousel-slide')) {
          frame = parent;
          frame.classList.add('lhu-image-frame', 'lhu-image-frame--carousel');
        } else {
          frame = document.createElement('div');
          frame.className = 'lhu-image-frame';
          if (img.parentNode) img.parentNode.insertBefore(frame, img);
          frame.appendChild(img);
        }
      }
      img.loading = 'lazy';
      img.decoding = 'async';
      window.__lhuAttachImageZoom(frame, img, 'Bild vergrößern: ' + (img.alt || category));
    });
  }
  attachUniversalZoom(currentCategoryName());

  function currentCategoryName() {
    var shell = document.getElementById('site-shell');
    return shell ? shell.dataset.category : '';
  }

  /* Door animation: 32 pixel-art tiles wobble while the category is "loading".
     Same timing (950 ms) and per-category motion as the original SPA shell. */
  var doorEl = document.getElementById('door-overlay');
  var doorFrame = null;
  var doorSafetyTimer = null;
  var wobbleTime = 0;
  var lastDoorTime = performance.now();

  function doorWobble(time) {
    doorFrame = null;
    if (!doorEl || doorEl.classList.contains('open') || document.hidden) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var dt = Math.min(100, Math.max(0, (time || performance.now()) - lastDoorTime));
    lastDoorTime = time || performance.now();
    wobbleTime += dt * 0.001;
    /* One shared door effect for every category: the former MUSIC soundwave.
       rotY = sin(t) * -18, tx = sin(t) * -3. */
    var t = wobbleTime * Math.PI * 2 / 1.2;
    var tx = Math.sin(t) * -3;
    var ty = 0, rot = 0, rotY = Math.sin(t) * -18, sx = 1, sy = 1, skx = 0, filter = 'none';
    doorEl.style.setProperty('--t-tx', tx.toFixed(2) + 'px');
    doorEl.style.setProperty('--t-ty', ty.toFixed(2) + 'px');
    doorEl.style.setProperty('--t-rot', rot.toFixed(2) + 'deg');
    doorEl.style.setProperty('--t-rotY', rotY.toFixed(2) + 'deg');
    doorEl.style.setProperty('--t-sx', sx.toFixed(3));
    doorEl.style.setProperty('--t-sy', sy.toFixed(3));
    doorEl.style.setProperty('--t-skx', skx.toFixed(2) + 'deg');
    doorEl.style.setProperty('--t-fil', filter);
    doorEl.style.setProperty('--t', 'perspective(400px) translate(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px) rotate(' + rot.toFixed(2) + 'deg) rotateY(' + rotY.toFixed(2) + 'deg) skewX(' + skx.toFixed(2) + 'deg) scale(' + sx.toFixed(3) + ',' + sy.toFixed(3) + ')');
    doorFrame = requestAnimationFrame(doorWobble);
  }
  var doorTransitionTimer = null;
  function closeDoorForNavigation(category, callback) {
    if (typeof callback !== 'function') callback = function () {};
    if (!doorEl) { callback(); return; }
    doorEl.setAttribute('data-category', category);
    if (doorSafetyTimer !== null) { clearTimeout(doorSafetyTimer); doorSafetyTimer = null; }
    if (doorTransitionTimer !== null) { clearTimeout(doorTransitionTimer); doorTransitionTimer = null; }
    if (doorFrame !== null) { cancelAnimationFrame(doorFrame); doorFrame = null; }

    var panel = doorEl.querySelector('.door-panel');
    // If a browser restored the page in the closed state, establish the open
    // start position first so the close transition still has a real distance.
    if (!doorEl.classList.contains('open')) {
      doorEl.classList.remove('closed');
      doorEl.classList.add('open');
      if (panel) void panel.offsetHeight;
    }
    doorEl.classList.remove('open');
    doorEl.classList.add('closed');
    doorFrame = requestAnimationFrame(doorWobble);

    var finished = false;
    var finish = function () {
      if (finished) return;
      finished = true;
      if (doorTransitionTimer !== null) { clearTimeout(doorTransitionTimer); doorTransitionTimer = null; }
      if (panel) panel.removeEventListener('transitionend', onTransitionEnd);
      callback();
    };
    var onTransitionEnd = function (event) {
      if (event.target === panel && event.propertyName === 'transform') finish();
    };
    if (panel) panel.addEventListener('transitionend', onTransitionEnd);
    doorTransitionTimer = setTimeout(finish, 1250);
  }
  function openDoor() {
    if (!doorEl) return;
    if (doorSafetyTimer !== null) { clearTimeout(doorSafetyTimer); doorSafetyTimer = null; }
    if (doorFrame !== null) { cancelAnimationFrame(doorFrame); doorFrame = null; }
    doorEl.classList.remove('closed');
    doorEl.classList.add('open');
  }
  if (doorEl) {
    doorEl.setAttribute('data-category', currentCategoryName());
    // The original keyframes use var(--t, none); `none` is invalid inside a
    // transform list, so give it a valid neutral value for ABOUT's jump effect.
    doorEl.style.setProperty('--t', 'translate3d(0,0,0)');
    doorSafetyTimer = setTimeout(openDoor, 4000); // fail-safe: never trap the visitor
    doorFrame = requestAnimationFrame(doorWobble);
    // Always give the initial closed state a paint before opening the door.
    requestAnimationFrame(function () { requestAnimationFrame(openDoor); });
  }

  /* Continuous hue cycle for the sound-duck button (as in the original shell).
     One style write every 40 ms; paused while the tab is hidden. */
  var hueProgress = 0;
  setInterval(function () {
    if (document.hidden) return;
    hueProgress = (hueProgress + 40 * 0.0004) % 6;
    document.documentElement.style.setProperty('--dynamic-hue', (hueProgress * 60).toFixed(1) + 'deg');
  }, 40);
  /* Accessibility: announce the loaded category and move focus into the main element
     exactly as the SPA shell did when entering a category. */
  var activeCategory = document.getElementById('site-shell') ? document.getElementById('site-shell').dataset.category : '';
  if (a11yStatus) {
    a11yStatus.textContent = uiLanguage === 'de'
      ? 'Kategorie ' + activeCategory + ' geladen'
      : activeCategory + ' category loaded';
  }
  if (mainContent) {
    requestAnimationFrame(function () {
      try { mainContent.focus({ preventScroll: true }); }
      catch (e) { mainContent.focus(); }
    });
  }
  var cat = document.getElementById('site-shell') ? document.getElementById('site-shell').dataset.category : '';
function markEditorialItems(container, rowIndex = 0) {
    if (!container || container.dataset.lhuColumnsBuilt === 'true') return;
    const mediaSelector = '.lhu-image-frame, img, figure, video, iframe, canvas, .profile-carousel, .music-video-link, .music-tape-link, .donate-form, #vhs-preview-wrap, .vhs-view-toggles, .vhs-dots, #three-container, .three-zoom-controls';
    const copyColumn = document.createElement('div');
    const mediaColumn = document.createElement('div');
    copyColumn.className = 'lhu-editorial-copy-column';
    mediaColumn.className = 'lhu-editorial-media-column';
    Array.from(container.children).forEach(node => {
      if (!(node instanceof HTMLElement)) return;
      const media = node.matches(mediaSelector) || Boolean(node.querySelector(mediaSelector));
      (media ? mediaColumn : copyColumn).appendChild(node);
    });
    container.replaceChildren(copyColumn, mediaColumn);
    container.classList.toggle('has-media', mediaColumn.children.length > 0);
    container.classList.toggle('has-copy', copyColumn.children.length > 0);
    container.classList.toggle('media-left', rowIndex % 2 === 1 && mediaColumn.children.length > 0);
    container.dataset.lhuColumnsBuilt = 'true';
  }

function wrapEditorialRows(section) {
    if (!section || section.dataset.lhuEditorialPrepared === 'true') return;
    const children = Array.from(section.children);
    const firstStoryHeading = children.findIndex(el => el.tagName === 'H3');
    const begin = firstStoryHeading >= 0 ? firstStoryHeading : children.findIndex(el => el.tagName === 'H2') + 1;
    let active = null;
    let rowIndex = 0;
    for (let i = Math.max(0, begin); i < children.length; i++) {
      const node = children[i];
      if (node.tagName === 'SCRIPT' || node.tagName === 'STYLE') continue;
      if (node.tagName === 'HR') {
        if (active) { markEditorialItems(active, rowIndex++); active = null; }
        node.remove();
        continue;
      }
      if (!active) {
        active = document.createElement('div');
        active.className = 'lhu-editorial-row';
        section.insertBefore(active, node);
      }
      active.appendChild(node);
    }
    if (active) markEditorialItems(active, rowIndex);
    section.dataset.lhuEditorialPrepared = 'true';
  }

function applyEditorialLayout(category) {
    const section = mainContent?.querySelector('section');
    if (!section || section.dataset.lhuEditorialLayout === 'true') return;
    if (category === 'ABOUT') {
      section.querySelectorAll('.profile-inner').forEach(inner => {
        inner.classList.add('lhu-profile-editorial');
        inner.querySelectorAll(':scope > *').forEach(child => {
          child.classList.add(child.matches('.profile-carousel') ? 'lhu-editorial-media-item' : 'lhu-editorial-copy-item');
        });
      });
      const introCopy = section.querySelector(':scope > p');
      if (introCopy) {
        const introCopyIndex = Array.from(section.children).indexOf(introCopy);
        const introImage = Array.from(section.children).slice(introCopyIndex + 1).find(node => node.matches('img, figure, .lhu-image-frame'));
        if (introImage) {
          const introRow = document.createElement('div');
          introRow.className = 'lhu-editorial-row';
          section.insertBefore(introRow, introCopy);
          introRow.append(introCopy, introImage);
          markEditorialItems(introRow);
        }
      }
      wrapEditorialRows(section);
    } else if (category === 'VHS MULTIVERSE') {
      /* Keep the gallery's preview, view toggles, dots and description in source order.
         The old generic media classifier split these controls into a second column. */
      section.classList.add('lhu-vhs-clean-layout');
    } else if (category === 'HUMANART') {
      const h2 = section.querySelector(':scope > h2');
      const row = document.createElement('div'); row.className = 'lhu-editorial-row has-media';
      if (h2?.nextSibling) section.insertBefore(row, h2.nextSibling); else section.appendChild(row);
      Array.from(section.children).filter(el => el !== h2 && !el.matches('.image-data-source') && !el.classList.contains('lhu-editorial-row')).forEach(el => row.appendChild(el));
      markEditorialItems(row, 0);
    } else if (category === 'MUSIC') {
      const content = section.querySelector('.music-content');
      if (content) content.classList.add('lhu-music-editorial');
    } else if (category === 'CONTACT' || category === 'DONATE') {
      section.classList.add('lhu-section-editorial');
    }
    section.dataset.lhuEditorialLayout = 'true';

    if (category === 'PROJECTS') {
      const accordion = section.querySelector('#projects-accordion');
      if (accordion && !accordion.dataset.lhuEditorialObserve) {
        accordion.dataset.lhuEditorialObserve = 'true';
        const styleProjects = () => accordion.querySelectorAll('.prod-body-inner').forEach(inner => inner.classList.remove('lhu-project-editorial'));
        styleProjects();
        const observer = new MutationObserver(styleProjects);
        observer.observe(accordion, { childList: true, subtree: true });
        window.__lhuRegisterCleanup?.(() => observer.disconnect());
      }
    }
  }
        if (cat === 'ABOUT') {
          mainContent.querySelectorAll('img:not(.transparent-sticker)').forEach(img => {
            img.loading = 'lazy';
            img.decoding = 'async';
            let frame = img.closest('.lhu-image-frame');
            if (!frame) {
              if (img.parentElement?.classList.contains('carousel-slide')) {
                frame = img.parentElement;
                frame.classList.add('lhu-image-frame', 'lhu-image-frame--carousel');
              } else if (img.parentElement?.tagName === 'A') {
                frame = img.parentElement;
                frame.classList.add('lhu-image-frame');
              } else {
                frame = document.createElement('div');
                frame.className = 'lhu-image-frame';
                img.parentNode.insertBefore(frame, img);
                frame.appendChild(img);
              }
            }
            window.__lhuAttachImageZoom(frame, img, `${sharedText.imageZoom}: ${img.alt || 'ABOUT'}`);
          });
        }
        if (cat === 'VHS MULTIVERSE') {
          const imgEl = mainContent.querySelector('#vhs-preview-img');
          const gallery = mainContent.querySelector('#vhs-preview-wrap');
          if (imgEl && gallery) {
            // The VHS page owns its film-change animation. Runtime only adds zoom.
            window.__lhuAttachImageZoom(gallery, imgEl, uiLanguage === 'de' ? 'VHS-Cover vergrößern' : 'Enlarge VHS cover');
          }
        }
  applyEditorialLayout(cat);
  if (cat === 'ABOUT') {
    document.querySelectorAll('#ABOUT .profile-inner').forEach(function (inner) {
      if (inner.querySelector(':scope > .lhu-profile-copy')) return;
      var copies = Array.prototype.slice.call(inner.children).filter(function (ch) {
        return ch.classList.contains('lhu-editorial-copy-item');
      });
      if (!copies.length) return;
      var wrap = document.createElement('div');
      wrap.className = 'lhu-profile-copy';
      inner.insertBefore(wrap, copies[0]);
      copies.forEach(function (ch) { wrap.appendChild(ch); });
    });
  }
})();


  } else {
    console.error('[LHU] Missing or invalid data-lhu-runtime on site-runtime.js');
  }
})();
