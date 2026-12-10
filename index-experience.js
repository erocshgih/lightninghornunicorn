// 3d three stage: scene, lights, heads, kobo studio, bloom, locks camera to hotspots

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";

window.THREE = Object.assign({}, THREE, { OrbitControls });
window.LHU_THREE_REVISION = THREE.REVISION;
if (!window.LHU_NO_WEBGL) {

const isMobileDevice = window.matchMedia("(max-width: 768px)").matches ||
  /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

const getDPR = (width = innerWidth, height = innerHeight) => {
  const perfScale = window.LHU_LOW_END ? 0.72 : (window.LHU_MID_RANGE ? 0.85 : 1);
  const maxBufferEdge = (isMobileDevice ? 1024 : 1440) * perfScale;
  const dprLimit = (isMobileDevice ? 1.10 : 1.25) * perfScale;
  const longestEdge = Math.max(1, width, height);
  return Math.max(0.25, Math.min(
    window.devicePixelRatio || 1,
    dprLimit,
    maxBufferEdge / longestEdge
  ));
};
window.LHU_GET_RENDER_DPR = getDPR;

const browserLanguage = (navigator.language || navigator.userLanguage || 'en').toLowerCase();
const isGerman = browserLanguage.startsWith('de');
const currentLang = isGerman ? 'de' : 'en';
document.documentElement.lang = currentLang;
window.LHU_LANGUAGE = currentLang;

const translations = {
  en: {
    playMusic: "MUSIC", stopMusic: "MUTE", mainPage: "MAIN PAGE",
    introHint: "CHOOSE SIGNAL", loading: "LOADING",
    welcomeTitle: "LIGHTNING HORN UNICORN", welcomeText: "Choose a category from the menu to load its content here.",
    srDescription: "Lightning Horn Unicorn (LHU) is the independent creative universe of Vienna-based artist Vedran Lukic, with cocreator and creative partner Aether Veylan.",
    chooseIntro: "Choose signal", imagePlaceholder: "Intro 3D preview",
    previousBackground: "Previous background", nextBackground: "Next background",
    showQuote: "Show a quote", suggestQuote: "Suggest a quote", legalDisclaimer: "Legal disclaimer",
    skipHeads: "3D HEADS", skipMain: "MAIN PAGE",
    introRed: "Red signal", introYellow: "Yellow signal", introBlue: "Blue signal",
    heartEffect: "Heart effect", rainbowEffect: "Rainbow effect",
    headControl: "Select 3D head",
    quotePrompt: "Have a quote to contribute? Send it in English or German, with your name or anonymously.",
    sendQuote: "Send quote ⚡", close: "Close",
    quoteSubject: "LHU quote submission",
    quoteBody: "Hi Vedran,\n\nMy quote submission (English or German):\n[Insert quote here]\n\nName (or anonymous): [Enter name or write anonymous]",
    disclaimer: "These statements are fictional parodies for entertainment purposes only. They do not represent the views, beliefs, or intentions of any individual or entity.",
    loadModelError: "Could not load the 3D model. Please check your network connection."
  },
  de: {
    playMusic: "MUSIC", stopMusic: "MUTE", mainPage: "MAIN PAGE",
    introHint: "SIGNAL WÄHLEN", loading: "LÄDT",
    welcomeTitle: "LIGHTNING HORN UNICORN", welcomeText: "Wähle eine Kategorie aus dem Menü, um die Inhalte hier zu laden.",
    srDescription: "Lightning Horn Unicorn (LHU) ist das unabhängige kreative Universum des Wiener Künstlers Vedran Lukic, mit Aether Veylan als Mitgestalter und kreativem Partner.",
    chooseIntro: "Signal wählen", imagePlaceholder: "3D-Vorschau",
    previousBackground: "Vorheriger Hintergrund", nextBackground: "Nächster Hintergrund",
    showQuote: "Zitat anzeigen", suggestQuote: "Zitat vorschlagen", legalDisclaimer: "Rechtlicher Hinweis",
    skipHeads: "3D HEADS", skipMain: "MAIN PAGE",
    introRed: "Rotes Signal", introYellow: "Gelbes Signal", introBlue: "Blaues Signal",
    heartEffect: "Herz-Effekt", rainbowEffect: "Regenbogen-Effekt",
    headControl: "3D-Kopf auswählen",
    quotePrompt: "Du möchtest ein Zitat beisteuern? Sende es auf Deutsch oder Englisch, mit deinem Namen oder anonym.",
    sendQuote: "Spruch senden ⚡", close: "Schließen",
    quoteSubject: "Zitat-Vorschlag für LHU",
    quoteBody: "Hallo Vedran,\n\nmein Zitat-Vorschlag (Deutsch oder Englisch):\n[Hier Zitat einfügen]\n\nName (oder anonym): [Namen eintragen oder anonym schreiben]",
    disclaimer: "Diese Inhalte sind fiktive Parodien zu Unterhaltungszwecken. Sie repräsentieren nicht die Ansichten, Überzeugungen oder Absichten von Einzelpersonen oder Entitäten.",
    loadModelError: "Das 3D-Modell konnte nicht geladen werden. Bitte überprüfe deine Internetverbindung."
  }
};
const t = translations[currentLang];

const setNodeText = (node, value) => {
  if (node) node.replaceChildren(document.createTextNode(value));
};
setNodeText(document.getElementById("music-toggle"), t.playMusic);
setNodeText(document.querySelector("#navigate-to-main .lhu-mirror-nav-label"), t.mainPage);
setNodeText(document.getElementById("lhu-intro-hint"), t.introHint);
setNodeText(document.getElementById("welcome-title"), t.welcomeTitle);
setNodeText(document.getElementById("welcome-text"), t.welcomeText);
setNodeText(document.getElementById("lhu-site-description"), t.srDescription);
setNodeText(document.querySelector(".loading-text"), t.loading);
document.getElementById("lhu-image-slot")?.setAttribute("aria-label", t.imagePlaceholder);
document.getElementById("lhu-pill-buttons")?.setAttribute("aria-label", t.chooseIntro);
document.querySelector('[data-intro="red"]')?.setAttribute("aria-label", t.introRed);
document.querySelector('[data-intro="yellow"]')?.setAttribute("aria-label", t.introYellow);
document.querySelector('[data-intro="blue"]')?.setAttribute("aria-label", t.introBlue);
document.querySelector("#btn-skip-heads .intro-skip-label")?.replaceChildren(document.createTextNode(t.skipHeads));
document.querySelector("#btn-skip-main .intro-skip-label")?.replaceChildren(document.createTextNode(t.skipMain));
document.getElementById("bg-prev")?.setAttribute("aria-label", t.previousBackground);
document.getElementById("bg-next")?.setAttribute("aria-label", t.nextBackground);
document.getElementById("heart-btn")?.setAttribute("aria-label", t.heartEffect);
document.getElementById("heart-btn")?.setAttribute("title", t.heartEffect);
document.getElementById("rainbow-btn")?.setAttribute("aria-label", t.rainbowEffect);
document.getElementById("rainbow-btn")?.setAttribute("title", t.rainbowEffect);
document.getElementById("wisdom-btn")?.setAttribute("aria-label", t.showQuote);
document.getElementById("wisdom-btn")?.setAttribute("title", t.showQuote);
document.getElementById("quote-btn")?.setAttribute("aria-label", t.suggestQuote);
document.getElementById("quote-btn")?.setAttribute("title", t.suggestQuote);
document.getElementById("disclaimer-btn")?.setAttribute("aria-label", t.legalDisclaimer);
document.getElementById("disclaimer-btn")?.setAttribute("title", t.legalDisclaimer);
document.getElementById("head-control-label")?.replaceChildren(document.createTextNode(t.headControl));
document.getElementById("head-select")?.setAttribute("aria-label", t.headControl);
document.getElementById("site-shell")?.setAttribute("aria-label", isGerman ? "Lightning Horn Unicorn Hauptseite" : "Lightning Horn Unicorn main page");
document.getElementById("catStrip")?.setAttribute("aria-label", isGerman ? "Kategorien" : "Categories");
document.getElementById("categorySpherePanel")?.setAttribute("aria-label", isGerman ? "Kategorieauswahl" : "Category selection");
document.getElementById("mainContent")?.setAttribute("aria-label", isGerman ? "Inhalt" : "Content");

 
const dailyWisdom = {
  en: [
    "Blood is thicker than water, so vampires must be obese.",
    "get more comfortable... become furniture.",
    "What doesn't kill you makes you stronger. That's a lie invented by bears, so you fight them unarmed.",
    "Don't move: now your shadow is unemployed.",
    "Give your meat a good old slap if you are not a robot.",
    "Forgive me, I learn daily... that you massage dead cows with salt and fire, just to turn them into poop later.",
    "but who is gay... but who asked first?",
    "Your problem has a solution. but currently they are divorced.",
    "I walk with God, but he usually takes the bus. How else would the bus exist except through God's love only (and human craftsmanship, obviously)...",
    "Doctor said: You did not forget your password. That's dehydration from explosive diarrhea.",
    "If you can't sleep, read your local hobo a good-night story while you invite them to a pyjama party.",
    "One apple a day keeps the doctor away if you throw it fast enough at him...",
    "You look like you don't have it all together, is what you say, huh? Very interesting. You seem like someone who could be nice to other people, but you are not. Looks can be deceiving.",
    "If you can't make flowers perfectly today, tomorrow your wife will just nod and pack her bags.",
    "Ra, ra, Rasputin, unstoppable goon machine, he drinks gasoline, Burning penis. Canceled...",
    "Please support living artists. Vienna markets dead legends while living artists struggle for attention. Mozart, Zombie Falco, and Manner wafers: Is that the full extent of your cultural imagination?",
    "The mirror still asks for an autograph – but the car doesn't fit in the mirror. Wumms.",
    "A drop hollows a stone. Now it's a hole, and the drop slips straight through. Buggered.",
    "The early bird catches the worm. Because the worm has no basic radar system.",
    "your bones called... they are calcium",
    "If a man says viruses are not your Friends is this man the antivirus."
  ],
  de: [
    "Blut ist dicker als Wasser – also müssen Vampire übergewichtig sein.",
    "Mach es dir bequemer... werde zum Möbelstück.",
    "Was dich nicht umbringt, macht dich stärker. Das ist eine Lüge, die Bären erfunden haben, damit du unbewaffnet gegen sie kämpfst.",
    "Beweg dich nicht. Jetzt ist dein Schatten arbeitslos.",
    "Gib deinem Fleisch einen guten Klaps, falls du kein Roboter bist.",
    "Verzeih mir, ich lerne täglich dazu... dass ihr tote Kühe mit Salz und Feuer massiert, nur um sie später in Kot zu verwandeln.",
    "Aber wer ist gay... aber wer hat zuerst gefragt?",
    "Dein Problem hat eine Lösung. Derzeit sind sie geschieden.",
    "Ich gehe mit Gott, aber er nimmt meist den Bus. Wie sollte der Bus sonst existieren – als bloß durch Gottes Liebe (und natürlich durch menschliches Handwerk und Planung)...",
    "Der Arzt sagte: Du hast dein Passwort nicht vergessen. Das ist Dehydrierung durch explosiven Durchfall.",
    "Wenn du nicht schlafen kannst, lies dem örtlichen Obdachlosen eine Gute-Nacht-Geschichte vor – und lade ihn zur Pyjama-Party ein.",
    "Ein Apfel am Tag hält den Arzt fern – wenn du ihn schnell genug nach ihm wirfst...",
    "Du siehst aus, als hättest du nicht alles im Griff, sagst du zu mir, was? Sehr interessant. Du wirkst wie jemand, der nett zu anderen sein könnte – aber du bist es nicht. Der Schein trügt.",
    "Wenn du heute kannst Blumen klar macken, dann morgen deine Frau nickt Koffer packen.",
    "Ra, ra, Rasputin, unaufhaltsame Prügelkeule, sein Lümmel trinkt Benzin, brennt jetzt krumm lean. Abgesagt...",
    "Bitte unterstützt lebende Künstler. Wien vermarktet tote Legenden, während lebende Künstler um Aufmerksamkeit ringen. Mozart, Zombie-Falco und Manner-Schnitten: Ist das der ganze Umfang eurer kulturellen Breite?",
    "Der Spiegel verlangt heute noch ein Autogramm – aber das Auto passt nicht in den Spiegel. Wumms.",
    "A Tropfn höhlt an Stoan. Jetzt is a a Loch, und da Tropfn flutscht durch. Ausgschissn.",
    "Der frühe Vogel fängt den Wurm. Weil der Wurm kein grundlegendes Radarsystem hat.",
    "Deine knochen haben angerufen... Sie sind Kalzium",
    "Wenn ein Mann sagt, Viren sind nicht deine Freunde, ist dieser Mann dann das Antivirus?..."
  ]
};

let availableWisdomIndices = [];
let currentWisdomLang = '';

const wisdomCounterEl = document.getElementById('quote-counter');
function updateWisdomCounter(bump = false) {
  if (!wisdomCounterEl) return;
  const lang = isGerman ? 'de' : 'en';
  if (currentWisdomLang !== lang) {
    currentWisdomLang = lang;
    availableWisdomIndices = dailyWisdom[lang].map((_, i) => i);
  }
  const displayCount = availableWisdomIndices.length === 0 ? dailyWisdom[lang].length : availableWisdomIndices.length;
  wisdomCounterEl.textContent = displayCount;

  if (bump) {
    wisdomCounterEl.classList.add('bump');
    setTimeout(() => wisdomCounterEl.classList.remove('bump'), 150);
  }
}
updateWisdomCounter();

let lastModalTrigger = null;

const toggleModal = (id, show) => {
  const el = document.getElementById(id);
  if (!el) return;
  if (show) {
    

    setMusicFocus(false);
    document.getElementById('site-shell')?.setAttribute('inert', '');
    document.getElementById('ui-layer')?.setAttribute('inert', '');
    lastModalTrigger = document.activeElement;
    el.classList.add("show");
    el.setAttribute('aria-hidden', 'false');
    el.querySelector('a, button')?.focus({ preventScroll: true });
  } else {
    el.classList.remove("show");
    el.setAttribute('aria-hidden', 'true');
    document.getElementById('site-shell')?.removeAttribute('inert');
    document.getElementById('ui-layer')?.removeAttribute('inert');
    lastModalTrigger?.focus?.({ preventScroll: true });
    lastModalTrigger = null;
  }
};

const quotePrompt = document.getElementById('quote-prompt');
const quoteMailLink = document.getElementById('quote-mail-link');
const closeQuoteButton = document.getElementById('close-quote');
const disclaimerModal = document.getElementById('disclaimer-modal');
const quoteModal = document.getElementById('quote-modal');
if (quotePrompt) quotePrompt.textContent = t.quotePrompt;
if (quoteMailLink) {
  quoteMailLink.textContent = t.sendQuote;
  quoteMailLink.href = `mailto:lightninghornunicorn@gmail.com?subject=${encodeURIComponent(t.quoteSubject)}&body=${encodeURIComponent(t.quoteBody)}`;
}
if (closeQuoteButton) closeQuoteButton.textContent = t.close;
quoteModal?.setAttribute('aria-label', t.suggestQuote);
disclaimerModal?.setAttribute('aria-label', t.legalDisclaimer);
document.getElementById("disclaimer-text").textContent = t.disclaimer;

document.getElementById("disclaimer-btn").onclick = () => toggleModal("disclaimer-modal", true);
document.getElementById("close-disclaimer").onclick = () => toggleModal("disclaimer-modal", false);
document.getElementById("quote-btn").onclick = () => toggleModal("quote-modal", true);
document.getElementById("close-quote").onclick = () => toggleModal("quote-modal", false);
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  if (quoteModal?.classList.contains('show')) toggleModal('quote-modal', false);
  else if (disclaimerModal?.classList.contains('show')) toggleModal('disclaimer-modal', false);
});

 
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(48, innerWidth / innerHeight, 0.1, 1000);
camera.position.set(2.55, 0, 2.55);

/* LHU INTRO MODE: main WebGL renderer intentionally omitted (1 context only). */

// Debug/error capture for old devices: shared helpers live in site-runtime.js
// (window.LHU_SHARED). Enable the overlay with ?debug=1 in the URL.
const { logLhuError, attachContextLossHandler, setupDebugOverlay } = window.LHU_SHARED;
// (Shader compile and texImage2D patching removed — they can cause issues on some browsers.
// Errors are still captured via the GLTF loader error callback and the debug overlay.)

/* LHU INTRO MODE: capability dump skipped (no renderer yet at this point). */

// Debug overlay: shown when ?debug=1 is in the URL. Displays WebGL caps + errors.
setupDebugOverlay();

// Sanitize textures for low-end GPUs: clamp to MAX_TEXTURE_SIZE, disable mipmaps
// for NPOT textures (WebGL1 requires POT for mipmaps), ensure sRGB colorSpace.
function sanitizeTextures(root) {
  if (!root) return;
  const gl = hitEnterRenderer.getContext();
  const maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 2048;
  const isWebGL2 = gl instanceof WebGL2RenderingContext;
  // NOTE: keep this minimal — aggressive canvas conversion broke textures on WebGL2.
  root.traverse((child) => {
    if (!child.isMesh || !child.material) return;
    const mats = Array.isArray(child.material) ? child.material : [child.material];
    mats.forEach((m) => {
      if (!m) return;
      for (const key of Object.keys(m)) {
        const t = m[key];
        if (!t || !t.isTexture) continue;
        try {
          // Wait for image to be available.
          if (!t.image) return;
          // Only clamp oversized textures — do NOT convert all textures to canvas,
          // as this broke textures on WebGL2 devices.
          if (t.image.width > maxTex || t.image.height > maxTex) {
            const scale = maxTex / Math.max(t.image.width, t.image.height);
            const canvas = document.createElement("canvas");
            canvas.width = Math.max(1, Math.floor(t.image.width * scale));
            canvas.height = Math.max(1, Math.floor(t.image.height * scale));
            const ctx = canvas.getContext("2d");
            ctx.drawImage(t.image, 0, 0, canvas.width, canvas.height);
            t.image = canvas;
            t.needsUpdate = true;
          }
          const w = t.image.width, h = t.image.height;
          const isPOT = (w & (w - 1)) === 0 && (h & (h - 1)) === 0;
          // On WebGL1, disable mipmaps for NPOT textures.
          if (!isWebGL2 && !isPOT) {
            t.generateMipmaps = false;
            t.minFilter = THREE.LinearFilter;
          }
          t.needsUpdate = true;
        } catch (e) { logLhuError("texture-sanitize", e && e.message); }
      }
    });
  });
}

const ambient = new THREE.HemisphereLight(0xfff7ee, 0xd8bfa8, 0.95);
scene.add(ambient);
const key = new THREE.DirectionalLight(0xffffff, 1.0); key.position.set(5, 5, 5); scene.add(key);
const fill = new THREE.DirectionalLight(0xeef3ff, 1.15); fill.position.set(-5, 2, 5); scene.add(fill);
const rim = new THREE.DirectionalLight(0xffe6d6, 0.85); rim.position.set(-3, 5, -5); scene.add(rim);

const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath("https://unpkg.com/three@0.160.0/examples/jsm/libs/draco/gltf/");
const _wasmSupported = (function () {
  try { return typeof WebAssembly === "object" && typeof WebAssembly.instantiate === "function"; }
  catch (e) { return false; }
})();
dracoLoader.setDecoderConfig({ type: _wasmSupported ? "wasm" : "js" }); 
dracoLoader.setWorkerLimit(1);
const loader = new GLTFLoader();
loader.setDRACOLoader(dracoLoader);

 
const hitEnterSlot = document.getElementById("lhu-image-slot");
const hitEnterScene = new THREE.Scene();
const hitEnterCamera = new THREE.PerspectiveCamera(32, 1, 0.01, 100);

const hitEnterRenderer = new THREE.WebGLRenderer({
  alpha: true,
  antialias: !isMobileDevice,
  powerPreference: "low-power"
});
hitEnterRenderer.setPixelRatio(getDPR(hitEnterSlot.clientWidth || 1, hitEnterSlot.clientHeight || 1));
hitEnterRenderer.setClearColor(0x000000, 0);
hitEnterRenderer.outputColorSpace = THREE.SRGBColorSpace;
hitEnterSlot.appendChild(hitEnterRenderer.domElement);

/* main renderer omitted in intro mode */
attachContextLossHandler(hitEnterRenderer, "hitenter");

// Portal ring: a calm circle that ripples like a wave while the visitor spins
// the GLB, then settles back. Path is only rewritten while the wave is alive.
const portalWavePath = document.getElementById("lhu-portal-wave-path");
const portalStage = document.querySelector(".portal-stage");
let portalWaveEnergy = 0;
let portalWavePhase = 0;
let portalWaveLastTick = 0;
let portalWaveSettled = true;
let portalEchoTimer = 0;
function buildPortalWave(amp) {
  const segments = 72, radius = 99.2, wobble = amp * 6.4;
  let d = "";
  for (let i = 0; i <= segments; i++) {
    const angle = (i / segments) * Math.PI * 2;
    const r = radius + wobble * (
      Math.sin(angle * 3 + portalWavePhase) * 0.55 +
      Math.sin(angle * 5 - portalWavePhase * 1.6) * 0.3 +
      Math.sin(angle * 9 + portalWavePhase * 0.7) * 0.15
    );
    const x = 100 + Math.cos(angle) * r;
    const y = 100 + Math.sin(angle) * r;
    d += (i ? " L" : "M") + x.toFixed(2) + " " + y.toFixed(2);
  }
  return d + " Z";
}
if (portalWavePath) portalWavePath.setAttribute("d", buildPortalWave(0));

// Drag to spin hitenter.glb faster; returns to base speed when released.
(function attachHitEnterDrag() {
  const canvas = hitEnterRenderer.domElement;
  canvas.style.touchAction = "none";
  canvas.style.cursor = "grab";
  canvas.addEventListener("pointerdown", (e) => {
    if (!hitEnterObject) return;
    hitEnterDragging = true;
    hitEnterLastX = e.clientX;
    portalStage?.classList.add("is-dragging");
    portalWaveEnergy = Math.max(portalWaveEnergy, 0.45);
    canvas.setPointerCapture?.(e.pointerId);
    canvas.style.cursor = "grabbing";
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!hitEnterDragging || !hitEnterObject) return;
    const dx = e.clientX - hitEnterLastX;
    hitEnterLastX = e.clientX;
    hitEnterSpinBoost += dx * 1.0;
    hitEnterSpinBoost = Math.max(-200, Math.min(200, hitEnterSpinBoost));
    portalWaveEnergy = Math.min(1, portalWaveEnergy + Math.abs(dx) * 0.075);
  });
  const endDrag = () => {
    hitEnterDragging = false;
    portalStage?.classList.remove("is-dragging");
    canvas.style.cursor = "grab";
  };
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);
  canvas.addEventListener("lostpointercapture", endDrag);
})();

// The portal model is unlit: no lights in this scene. Its textures show as-is
// and the signal colors tint the materials on button press.

let hitEnterObject = null, hitEnterMixer = null;
let hitEnterTintMats = [];
let hitEnterSpinBoost = 0;
// Shared uniform: the mobile-style UV water sheen, used identically on desktop and mobile.
// Each textured surface follows its own UV layout, so the second tick flows across the model's faces.
const hitEnterWaterTick = { value: 0 };
let hitEnterDragging = false;
let hitEnterLastX = 0;

let hitEnterSignalUntil = 0;
function triggerHitEnterSignal(color) {
  const tint = new THREE.Color(color).multiplyScalar(2);
  hitEnterTintMats.forEach(({ mat }) => { mat.color.copy(tint); });
  hitEnterSignalUntil = performance.now() + 1100;
  hitEnterSpinBoost = Math.max(hitEnterSpinBoost, 0.75);
}

function restoreHitEnterAppearance() {
  hitEnterTintMats.forEach(({ mat, baseColor }) => { mat.color.copy(baseColor); });
}

function fitHitEnterModel(model) {
  
  model.scale.multiplyScalar(2 / 3);
  const box = new THREE.Box3().setFromObject(model);
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const maxSize = Math.max(size.x, size.y, size.z, 0.001);
  model.position.sub(center);
  model.position.y += size.y * 0.02;
  const fovRad = THREE.MathUtils.degToRad(hitEnterCamera.fov);
  const distance = ((maxSize * 0.62) / Math.tan(fovRad / 2)) * 1.5;
  hitEnterCamera.position.set(0, maxSize * 0.08, Math.max(distance, 0.35));
  hitEnterCamera.lookAt(0, size.y * 0.02, 0);
  hitEnterCamera.near = Math.max(0.01, maxSize / 100);
  hitEnterCamera.far = Math.max(10, maxSize * 20);
  hitEnterCamera.updateProjectionMatrix();
}

window.LHU_LOADING?.start();
loader.load("intro%20glbs/hitenter.glb", (g) => {
  hitEnterObject = g.scene;
  const unlitCache = new Map();
  const toUnlit = (mat) => {
    if (unlitCache.has(mat)) return unlitCache.get(mat);
    const basic = new THREE.MeshBasicMaterial({
      map: mat.map || null,
      alphaMap: mat.alphaMap || null,
      color: 0xffffff,
      transparent: mat.transparent,
      opacity: mat.opacity,
      alphaTest: mat.alphaTest,
      side: mat.side,
      vertexColors: mat.vertexColors,
      depthWrite: mat.depthWrite
    });
    basic.name = mat.name ? mat.name + "-unlit" : "unlit";
    hitEnterTintMats.push({ mat: basic, baseColor: basic.color.clone() });
    // Second tick: keep the original mobile UV effect on every device.
    // It follows each textured mesh's own UV layout instead of sweeping one screen-space circle.
    if (basic.map) {
      basic.onBeforeCompile = (shader) => {
        shader.uniforms.uWaterTick = hitEnterWaterTick;
        shader.fragmentShader = shader.fragmentShader
          .replace("#include <common>", "#include <common>\nuniform float uWaterTick;")
          .replace("#include <map_fragment>", "#include <map_fragment>\n  float waterDist = distance(vMapUv, vec2(0.5));\n  float waterRing = exp(-pow((waterDist - uWaterTick * 0.75) * 7.0, 2.0)) * (1.0 - uWaterTick);\n  diffuseColor.rgb += waterRing * 0.12;");
      };
      basic.customProgramCacheKey = () => "lhu-water-tick";
    }
    unlitCache.set(mat, basic);
    return basic;
  };
  hitEnterObject.traverse((child) => {
    if (!child.isMesh || !child.material) return;
    child.material = Array.isArray(child.material)
      ? child.material.map(toUnlit)
      : toUnlit(child.material);
  });
  sanitizeTextures(hitEnterObject);
  hitEnterScene.add(hitEnterObject);
  fitHitEnterModel(hitEnterObject);
  if (g.animations.length) {
    hitEnterMixer = new THREE.AnimationMixer(hitEnterObject);
    g.animations.forEach(clip => hitEnterMixer.clipAction(clip).play());
  }
  window.LHU_LOADING?.stop();
}, (event) => {
  window.LHU_LOADING?.progress(event);
}, (error) => {
  console.error("Could not load hit-enter GLB:", error);
  window.LHU_LOADING?.stop();
});

const hitEnterResizeObserver = new ResizeObserver(() => {
  const rect = hitEnterSlot.getBoundingClientRect();
  const w = Math.max(1, Math.floor(rect.width));
  const h = Math.max(1, Math.floor(rect.height));
  hitEnterRenderer.setPixelRatio(getDPR(w, h));
  hitEnterRenderer.setSize(w, h, false);
  hitEnterCamera.aspect = w / h;
  hitEnterCamera.updateProjectionMatrix();
});
hitEnterResizeObserver.observe(hitEnterSlot);

 
(() => {
  const intro = document.getElementById("lhu-intro");
  const audio = document.getElementById("lhu-intro-audio");
  const canvas = document.getElementById("lhu-intro-canvas");

  document.getElementById("btn-skip-heads")?.addEventListener("click", () => {
    window.__lhuStopIntro?.(true);
  });
  

  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false });
  const word = document.getElementById("lhu-intro-word");

  let W = 0, H = 0, introStart = 0;
  let introDuration = 3.5;
  function readIntroDuration() {
    try {
      const d = audio && Number(audio.duration);
      if (d && isFinite(d) && d > 0.5) return d;
    } catch (e) {}
    return 3.5;
  }
  let introVariant = "yellow";
  let introAnimId = null;

  const variantColors = {
    red: { color: "#ff3b30", bg: "linear-gradient(180deg, #ffaaa5 0%, #ff3b30 35%, #b8140c 75%, #ff6b63 100%)", shadow: "rgba(255,59,48,.75)", hue: 0.0 },
    yellow: { color: "#ffd60a", bg: "linear-gradient(180deg, #fff6b3 0%, #ffd60a 35%, #cc9a00 75%, #ffe659 100%)", shadow: "rgba(255,214,10,.75)", hue: 45.0 },
    blue: { color: "#32ade6", bg: "linear-gradient(180deg, #b3e8ff 0%, #32ade6 35%, #0e5ca8 75%, #70ceff 100%)", shadow: "rgba(50,173,230,.75)", hue: 205.0 }
  };

  const vsSource = `attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }`;
  const fsSource = `
    precision mediump float;
    uniform vec2 r; uniform float t; uniform float h;
    vec3 hsv2rgb(vec3 c) { vec3 rgb = clamp(abs(mod(c.x*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.); return c.z * mix(vec3(1.), rgb, c.y); }
    float hash11(float p) { p = fract(p * .1031); p *= p + 33.33; p *= p + p; return fract(p); }
    float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * .1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
    mat2 rot(float a) { float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
    float noise(vec2 p) { vec2 i=floor(p), f=fract(p); float a=hash12(i), b=hash12(i+vec2(1.,0.)), c=hash12(i+vec2(0.,1.)), d=hash12(i+vec2(1.,1.)); vec2 u = smoothstep(0.0, 1.0, f); return mix(mix(a,b,u.x),mix(c,d,u.x),u.y); }
    float fbm(vec2 p) { float v=0., a=0.5; for(int i=0;i<3;++i){ v+=a*noise(p); p*=rot(0.45)*2.; a*=0.5; } return v; }
    void main() {
      vec2 uv = gl_FragCoord.xy / r.xy; uv = 2.0 * uv - 1.0; uv.x *= r.x / r.y;
      uv += 2.0 * fbm(uv * 1.0 + 0.8 * t * 1.5) - 1.0;
      float dist = abs(uv.x);
      vec3 col = hsv2rgb(vec3(h/360.0, h < 0.0 ? 0.0 : 0.85, 1.0)) * pow(mix(0.0, 0.14, hash11(t * 1.5)) / dist, 1.0);
      gl_FragColor = vec4(col, clamp(max(col.r, max(col.g, col.b)), 0.0, 1.0));
    }
  `;

  let rLoc, tLoc, hLoc;
  if (gl) {
    const vs = gl.createShader(gl.VERTEX_SHADER); gl.shaderSource(vs, vsSource); gl.compileShader(vs);
    const fs = gl.createShader(gl.FRAGMENT_SHADER); gl.shaderSource(fs, fsSource); gl.compileShader(fs);
    const prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog); gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, -1,1, 1,-1, 1,1]), gl.STATIC_DRAW);
    const aLoc = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(aLoc); gl.vertexAttribPointer(aLoc, 2, gl.FLOAT, false, 0, 0);
    rLoc = gl.getUniformLocation(prog, "r"); tLoc = gl.getUniformLocation(prog, "t"); hLoc = gl.getUniformLocation(prog, "h");
  }

function resizeIntro() {
    const cssWidth = Math.max(1, innerWidth);
    const cssHeight = Math.max(1, innerHeight);
    const introRenderScale = (isMobileDevice ? 0.52 : 0.62) * (window.LHU_LOW_END ? 0.78 : (window.LHU_MID_RANGE ? 0.9 : 1));
    W = Math.max(1, Math.round(cssWidth * introRenderScale));
    H = Math.max(1, Math.round(cssHeight * introRenderScale));
    canvas.width = W;
    canvas.height = H;
    if (gl) gl.viewport(0, 0, W, H);
  }

  let introCleanedUp = false;
  let introLaunchTimer = null;
  let clockTimer = null;

function cleanupIntro(stopAudio = false) {
    if (introLaunchTimer !== null) clearTimeout(introLaunchTimer);
    introLaunchTimer = null;
    if (clockTimer !== null) clearInterval(clockTimer);
    clockTimer = null;
    window.removeEventListener("resize", updateClock);
    if (introCleanedUp) {
      if (stopAudio && audio) { audio.pause(); audio.currentTime = 0; }
      return;
    }
    introCleanedUp = true;
    if (introAnimId !== null) cancelAnimationFrame(introAnimId);
    introAnimId = null;
    window.removeEventListener("resize", resizeIntro);
    if (stopAudio && audio) { audio.pause(); audio.currentTime = 0; }
    if (intro && intro.isConnected) intro.remove();
    if (gl) {
      const loseContext = gl.getExtension("WEBGL_lose_context");
      if (loseContext) loseContext.loseContext();
    }
  }
  window.__lhuStopIntro = (stopAudio = true) => cleanupIntro(stopAudio);


  const INTRO_WORDS = ["LIGHTNING", "HORN", "UNICORN"];
  let currentSpans = [];

function buildWordSpans(wordStr) {
    word.innerHTML = "";
    currentSpans = [];
    const row = document.createElement("div");
    row.className = "intro-word-row";
    row.style.display = "inline-flex";
    row.style.alignItems = "center";
    row.style.justifyContent = "center";
    row.style.whiteSpace = "nowrap";
    row.style.fontFamily = "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Helvetica Neue', sans-serif";
    row.style.fontSize = "clamp(38px, 10.5vw, 156px)";
    row.style.fontWeight = "800";
    row.style.letterSpacing = "-0.04em";
    row.style.perspective = "1000px";

    for (let i = 0; i < wordStr.length; i++) {
      const letter = document.createElement("span");
      letter.textContent = wordStr[i];
      letter.style.display = "inline-block";
      letter.style.lineHeight = "1";
      letter.style.backgroundImage = variantColors[introVariant].bg;
      letter.style.webkitBackgroundClip = "text";
      letter.style.backgroundClip = "text";
      letter.style.webkitTextFillColor = "transparent";
      row.appendChild(letter);
      currentSpans.push(letter);
    }
    word.appendChild(row);
  }

function animateIntro(now) {
    if (!document.body.contains(intro)) return;
    if (introDuration === 3.5) introDuration = readIntroDuration();
    const timeOffset = (now - introStart) / 1000;

    if (gl) {
      gl.uniform2f(rLoc, W, H);
      gl.uniform1f(tLoc, timeOffset);
      gl.uniform1f(hLoc, variantColors[introVariant].hue);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    const introSpan = Math.max(0.6, (introDuration - 0.2) / 3);
    const seqT = timeOffset - 0.1;
    if (seqT >= 0 && seqT < introDuration - 0.2) {
      const index = Math.min(2, Math.floor(seqT / introSpan));
      const local = seqT - index * introSpan;
      const currentWordStr = INTRO_WORDS[index];

      if (word.dataset.currentWord !== currentWordStr) {
        word.dataset.currentWord = currentWordStr;
        buildWordSpans(currentWordStr);
      }
      word.style.opacity = "1";

      const p = Math.min(1, Math.max(0, local / (introSpan * 0.75)));
      const pText = Math.min(1, p * 1.5);

      currentSpans.forEach((letter, i) => {
        const pLocal = Math.max(0, Math.min(1, (pText - i * 0.03) * 2.2));
        if (pLocal < 1) {
          const glitchX = Math.sin(now * 0.05 + i) * 22 * (1 - pLocal);
          letter.style.transform = `translate3d(${glitchX}px, 0, 0) scaleY(${1.4 - pLocal * 0.4})`;
          letter.style.opacity = pLocal;
        } else {
          letter.style.transform = "translate3d(0, 0, 0)";
          letter.style.opacity = 1;
        }
        letter.style.filter = "none";
      });
    } else {
      word.style.opacity = "0";
      word.dataset.currentWord = "";
    }

    if (timeOffset >= introDuration) {
      cleanupIntro(false);
      return;
    }
    introAnimId = requestAnimationFrame(animateIntro);
  }

  resizeIntro();
  window.addEventListener("resize", resizeIntro);
  canvas.style.opacity = "0";

  const introButtons = Array.from(document.querySelectorAll(".lhu-orb-btn[data-intro]"));
  const introHint = document.getElementById("lhu-intro-hint");
  const introColors = { red: 0xff3b30, yellow: 0xffd60a, blue: 0x32ade6 };
  let introLaunched = false;

  function selectIntroVariant(variant) {
    if (introLaunched) return;
    introVariant = variant;
    introButtons.forEach(other => {
      const isSelected = other.dataset.intro === variant;
      other.classList.toggle("is-armed", isSelected);
      other.setAttribute("aria-pressed", String(isSelected));
    });
    // Color echo: the ring briefly remembers the chosen signal.
    if (portalStage && introColors[variant]) {
      const hex = `#${introColors[variant].toString(16).padStart(6, "0")}`;
      portalStage.style.setProperty("--lhu-echo", `${hex}59`);
      document.getElementById("lhu-intro")?.style.setProperty("--lhu-signal", hex);
      portalStage.classList.add("is-echo");
      clearTimeout(portalEchoTimer);
      portalEchoTimer = setTimeout(() => portalStage.classList.remove("is-echo"), 900);
    }
  }

  function launchIntro() {
    if (introLaunched) return;
    introLaunched = true;
    canvas.style.opacity = "0.85";
    introButtons.forEach(button => { button.disabled = true; });

    if (introHint) introHint.textContent = "";

    if (audio) {
      audio.pause();
      audio.currentTime = 0;
      audio.src = `introsounds/lhu${introVariant}.mp3`;
      audio.load();

      audio.play().catch(() => {});
      introDuration = readIntroDuration();
    }

    introLaunchTimer = setTimeout(() => {
      if (introCleanedUp) return;
      document.getElementById("lhu-enter-panel").classList.add("hidden");
      introStart = performance.now();
      if (introAnimId !== null) cancelAnimationFrame(introAnimId);
      introAnimId = requestAnimationFrame(animateIntro);
    }, 560);
  }

  introButtons.forEach(btn => {
    const introLabel = btn.dataset.intro === 'red' ? t.introRed
      : btn.dataset.intro === 'yellow' ? t.introYellow : t.introBlue;
    btn.setAttribute("aria-label", introLabel);
    btn.setAttribute("aria-pressed", "false");
    btn.addEventListener("click", () => {
      selectIntroVariant(btn.dataset.intro);
      triggerHitEnterSignal(introColors[btn.dataset.intro]);
      launchIntro();
    });
  });

  const clockWrap = document.getElementById("lhu-clock");
  const clockHour = clockWrap?.querySelector(".lhu-clock-hour");
  const clockMinute = clockWrap?.querySelector(".lhu-clock-minute");
  let lastClockMinute = null;
  let minuteGlitchTimer = null;
  function updateClock() {
    if (!clockWrap || !clockWrap.isConnected) return;
    const now = new Date();
    const minutes = now.getMinutes() + now.getSeconds() / 60;
    const hours = (now.getHours() % 12) + minutes / 60;
    const radius = clockWrap.getBoundingClientRect().width / 2;
    if (clockHour) clockHour.style.transform = `rotate(${hours * 30}deg) translateY(${-(radius - 16)}px)`;
    if (clockMinute) clockMinute.style.transform = `rotate(${minutes * 6}deg) translateY(${-(radius - 7)}px)`;
    // Once a minute the ring "glitches" for a heartbeat - no color, just a shiver.
    if (portalStage && lastClockMinute !== null && now.getMinutes() !== lastClockMinute) {
      portalStage.classList.remove("is-minute-glitch");
      void portalStage.offsetWidth;
      portalStage.classList.add("is-minute-glitch");
      clearTimeout(minuteGlitchTimer);
      minuteGlitchTimer = setTimeout(() => portalStage.classList.remove("is-minute-glitch"), 380);
    }
    lastClockMinute = now.getMinutes();
  }
  updateClock();
  clockTimer = setInterval(updateClock, 1000);
  window.addEventListener("resize", updateClock);
})();
/* LHU INTRO MODE: capped hit-enter renderer. Stop once the intro is removed. */
(function () {
  var last = performance.now();
  var frameId = null;
  var frameInterval = 1000 / (window.LHU_LOW_END ? 24 : 30);

  function stop() {
    if (frameId !== null) cancelAnimationFrame(frameId);
    frameId = null;
    document.removeEventListener("visibilitychange", onVisibilityChange);
  }

  function onVisibilityChange() {
    if (document.hidden) {
      if (frameId !== null) cancelAnimationFrame(frameId);
      frameId = null;
    } else {
      start();
    }
  }

  function frame(now) {
    frameId = null;
    if (!hitEnterSlot || !hitEnterSlot.isConnected) {
      stop();
      return;
    }
    if (document.hidden) return;

    var elapsed = now - last;
    if (elapsed >= frameInterval) {
      var delta = Math.min(0.05, elapsed / 1000);
      last = now;
      if (hitEnterSignalUntil && now >= hitEnterSignalUntil) {
        hitEnterSignalUntil = 0;
        restoreHitEnterAppearance();
      }
      if (hitEnterMixer) hitEnterMixer.update(delta);
      // Same eased once-per-second phase as the original mobile UV animation on all devices.
      const tickPhase = (now % 1000) / 1000;
      // Keep the HitEnter surface tick active on desktop and mobile alike.
      // Do not disable this signature visual based on OS reduced-motion settings.
      hitEnterWaterTick.value = 1 - Math.pow(1 - tickPhase, 2);
      if (hitEnterObject) {
        hitEnterObject.rotation.y += delta * (0.75 + hitEnterSpinBoost);
        if (!hitEnterDragging) {
          hitEnterSpinBoost *= Math.max(0, 1 - delta * (hitEnterSignalUntil ? 0.8 : 3));
          if (Math.abs(hitEnterSpinBoost) < 0.001) hitEnterSpinBoost = 0;
        }
      }
      if (portalWavePath) {
        if (portalWaveEnergy > 0.004) {
          // Wall-clock decay so the ring settles in real time even on slow frames.
          const waveDt = portalWaveLastTick ? Math.min(0.6, (now - portalWaveLastTick) / 1000) : delta;
          portalWaveLastTick = now;
          portalWaveEnergy *= Math.exp(-waveDt * 2.2);
          portalWavePhase += waveDt * (2 + portalWaveEnergy * 9);
          portalWavePath.setAttribute("d", buildPortalWave(portalWaveEnergy));
          portalWaveSettled = false;
        } else if (!portalWaveSettled) {
          portalWaveEnergy = 0;
          portalWaveLastTick = 0;
          portalWavePath.setAttribute("d", buildPortalWave(0));
          portalWaveSettled = true;
        }
      }
      if (hitEnterObject) hitEnterRenderer.render(hitEnterScene, hitEnterCamera);
    }
    frameId = requestAnimationFrame(frame);
  }

  function start() {
    if (!document.hidden && frameId === null && hitEnterSlot && hitEnterSlot.isConnected) {
      last = performance.now();
      frameId = requestAnimationFrame(frame);
    }
  }

  document.addEventListener("visibilitychange", onVisibilityChange);
  start();
})();

}
