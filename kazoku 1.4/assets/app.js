/* =========================================================
   KAZOKU — escena 3D, objetos interactivos y visor
   ========================================================= */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

/* ---------------------------------------------------------
   CONFIGURACIÓN
   Coordenadas en unidades del modelo (≈ 2 unidades = 1 metro).
   Altura de ojos sentado en el tatami ≈ 1.55.
   --------------------------------------------------------- */
const CONFIG = {
  DESIGN_W: 1920,

  // Puntos de vista dentro de la casa
  SEATS: {
    mesa:     { eye: [5.70, 1.55, 4.40], target: [-4.0, 1.45,  1.0], fov: 55 },
    cabecera: { eye: [3.29, 1.55, 6.50], target: [ 2.6, 1.35, -4.0], fov: 55 },
    hundida:  { eye: [1.10, 1.55, 2.10], target: [-4.5, 1.40, -3.5], fov: 55 },
    // El cierre: inclinado sobre la mesa, como quien se acerca a mirar
    sobremesa:{ eye: [4.82, 2.02, 3.98], target: [3.05, 0.80, 2.76], fov: 52 },
  },

  // Qué asiento corresponde a cada tramo del scroll (en px del diseño)
  SECTIONS: [
    { from: 0,     to: 2500,  seat: "mesa" },
    { from: 2500,  to: 5600,  seat: "cabecera" },
    { from: 5600,  to: 14500, seat: "hundida" },
    { from: 14500, to: 99999, seat: "sobremesa" },
  ],

  // Tramos donde la casa se ve (el resto lo tapan los fondos fotográficos)
  VISIBLE_RANGES: [[-2000, 5400], [14300, 99999]],

  // Dónde empieza la escena final y dónde se oscurece del todo
  OUTRO: { from: 14300, veilFrom: 14600, veilSpan: 900 },

  // Giro de los objetos: ligado al scroll, con un fondo lento
  spin: { perPixel: 0.0016, idle: 0.045 },

  look:      { yaw: 7, pitch: 4, head: 0.14, roll: 0.6 },
  smoothing: 2.8,
  seatTransition: 1.8,

  // Dónde se posa cada pieza sobre la mesa en la escena final.
  // t = distancia hacia delante desde el asiento; side = desplazamiento lateral.
  // La altura no se fija: cada pieza se apoya sola sobre lo que encuentre debajo.
  TABLE: {
    fallbackY: 0.71,
    items: [
      { key: "sakura", t: 3.55, side:  1.15, scale: 1.05, spin:  0.35 },
      { key: "lamp",   t: 3.55, side: -0.45, scale: 0.46, spin:  0.80 },
      { key: "food",   t: 3.28, side:  0.60, scale: 0.72, spin: -0.40 },
      { key: "album",  t: 2.48, side:  0.48, scale: 0.78, spin: -0.22 },
    ],
    photoSize: 0.42,
    photos: [
      { img: "assets/img/6a6c7.webp", t: 2.72, side: -0.72, spin:  0.30 },
      { img: "assets/img/2ee65.webp", t: 3.08, side:  0.95, spin:  0.18 },
      { img: "assets/img/36c9b.webp", t: 2.45, side:  1.32, spin: -0.50 },
        ],
  },

  // zoom: cuánto llena el objeto su hueco (menor = más grande)
  // tilt: inclinación inicial, en radianes, para que se vea por la cara buena
  MODELS: {
    sakura: { url: "assets/models/sakura.glb", label: "桜 · Sakura",       zoom: 1.00, tilt: -0.08 },
    food:   { url: "assets/models/food.glb",   label: "食卓 · The table",  zoom: 1.00, tilt:  0.95 },
    lamp:   { url: "assets/models/lamp.glb",   label: "灯籠 · Lantern",    zoom: 1.10, tilt: -0.05 },
  },

  ALBUM: {
    label: "思い出帳 · The album",
    jp: "今度はあなたの番です",
    en: "Now is your turn to create your own memories.",
  },
};

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const easeInOut = t => t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3) / 2;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const unit = () => innerWidth / CONFIG.DESIGN_W;           // 1 px de diseño en px reales
const designScroll = () => scrollY / unit();               // scroll en px del diseño

/* =========================================================
   1. PANTALLA DE CARGA — el kanji 家 se dibuja con el progreso
   ========================================================= */
const KANJI_IE = ["M52.44,11c0.97,0.97,1.69,2.25,1.69,3.68c0,3.42-0.08,4.99-0.08,8.1", "M27.09,23.28c0,3.73-2.77,13.98-4.03,16.47", "M27.99,27.18C41.88,25,72.75,21.5,79.81,21.2c12.19-0.52,1.14,7.87-0.34,8.63", "M32.76,40.23c1.38,0.4,3.92,0.57,5.29,0.4c8.08-1,19.7-3.38,25.59-3.84c2.29-0.18,3.41-0.04,4.83-0.11", "M51.26,41.5c0.18,1.1-0.06,2.08-0.72,2.94C47.84,48.63,38.92,55.58,26.5,60.5", "M48.07,48.96c8.31,7.92,14.18,25.04,6.92,43.51c-2.42,6.16-8.12,0.9-9.3,0.05", "M49,56c0.17,1.16-0.14,2.17-0.92,3.04c-2.78,3.84-10.78,9.86-22.33,14.21", "M52.5,65.5c0.21,1.3-0.06,2.45-0.84,3.44c-3.27,5.04-13.97,13.61-29.91,19.56", "M76.8,45.3c0.14,1.12-0.2,2.09-1.02,2.91c-2.55,3.35-9.29,8.72-18.05,12.19", "M58.79,62.82c3.72,2.92,18.27,15.42,25.25,20.69c2.49,1.88,4.18,3.12,7.08,3.87"];
const SVG_NS = "http://www.w3.org/2000/svg";

function buildKanji(host) {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 109 109");
  svg.setAttribute("class", "kanji");
  svg.setAttribute("aria-hidden", "true");
  KANJI_IE.forEach(d => {
    const g = document.createElementNS(SVG_NS, "path");
    g.setAttribute("d", d); g.setAttribute("class", "ghost"); svg.appendChild(g);
  });
  const items = KANJI_IE.map(d => {
    const p = document.createElementNS(SVG_NS, "path");
    p.setAttribute("d", d); p.setAttribute("class", "stroke"); svg.appendChild(p);
    return { el: p };
  });
  host.replaceWith(svg);
  items.forEach(it => {
    it.len = it.el.getTotalLength();
    it.el.style.strokeDasharray = it.len;
    it.el.style.strokeDashoffset = it.len;
  });
  const total = items.reduce((s, it) => s + it.len, 0);
  let acc = 0;
  items.forEach(it => { it.start = acc / total; acc += it.len; it.end = acc / total; });
  return items;
}

const loaderEl   = document.getElementById("loader");
const loaderPct  = document.getElementById("loader-pct");
const loaderMsg  = document.getElementById("loader-msg");
const loaderArt  = buildKanji(document.getElementById("loader-kanji"));
let shownProgress = 0, realProgress = 0;

(function animateLoader() {
  shownProgress += (realProgress - shownProgress) * 0.12;
  for (const it of loaderArt) {
    const local = clamp((shownProgress - it.start) / (it.end - it.start));
    it.el.style.strokeDashoffset = it.len * (1 - local);
  }
  loaderPct.textContent = Math.round(shownProgress * 100) + "%";
  if (!loaderEl.classList.contains("done")) requestAnimationFrame(animateLoader);
})();

/* =========================================================
   2. INFRAESTRUCTURA COMÚN
   ========================================================= */
const draco = new DRACOLoader().setDecoderPath("https://www.gstatic.com/draco/versioned/decoders/1.5.7/");
const gltf = new GLTFLoader().setDRACOLoader(draco);

const houseCanvas = document.getElementById("house-canvas");
const houseRenderer = new THREE.WebGLRenderer({ canvas: houseCanvas, antialias: true });
houseRenderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
houseRenderer.outputColorSpace = THREE.SRGBColorSpace;
houseRenderer.toneMapping = THREE.ACESFilmicToneMapping;
houseRenderer.shadowMap.enabled = true;
houseRenderer.shadowMap.type = THREE.PCFSoftShadowMap;

const objCanvas = document.getElementById("obj-canvas");
const objRenderer = new THREE.WebGLRenderer({ canvas: objCanvas, antialias: true, alpha: true });
objRenderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
objRenderer.outputColorSpace = THREE.SRGBColorSpace;
objRenderer.toneMapping = THREE.ACESFilmicToneMapping;
objRenderer.setClearColor(0x000000, 0);
objRenderer.setScissorTest(true);

// Un solo entorno de iluminación compartido por todas las escenas
const envTexture = new THREE.PMREMGenerator(houseRenderer).fromScene(new RoomEnvironment(), 0.04).texture;

/* =========================================================
   3. LA CASA
   ========================================================= */
const house = new THREE.Scene();
house.background = new THREE.Color(0x1f1b1f);
house.environment = envTexture;
house.environmentIntensity = 0.75;

const houseCam = new THREE.PerspectiveCamera(55, 1, 0.05, 200);
house.add(new THREE.HemisphereLight(0xfff1dc, 0x5a4636, 1.15));
const sun = new THREE.DirectionalLight(0xffd2a0, 2.4);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.03;
house.add(sun, sun.target);
for (const p of [[-0.87, 4.2, 1.21], [1.45, 4.7, 1.43]]) {
  const l = new THREE.PointLight(0xffb066, 6, 0, 2);
  l.position.set(...p); house.add(l);
}

let houseReady = false;
let houseRoot = null;
const tableGroup = new THREE.Group();   // las piezas de la escena final
tableGroup.visible = false;
house.add(tableGroup);

gltf.load(CONFIG.MODELS_HOUSE_URL || "assets/models/casa.glb", g => {
  const root = g.scene;
  const box = new THREE.Box3();
  root.traverse(o => {
    if (!o.isMesh) return;
    o.geometry.computeBoundingSphere();
    const isSky = o.geometry.boundingSphere.radius > 25;   // el domo del paisaje
    o.castShadow = o.receiveShadow = !isSky;
    if (!isSky) box.expandByObject(o);
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    mats.forEach(m => { for (const k in m) if (m[k] && m[k].isTexture) m[k].anisotropy = 8; });
  });
  house.add(root);
  houseRoot = root;

  const center = box.getCenter(new THREE.Vector3());
  const r = box.getBoundingSphere(new THREE.Sphere()).radius;
  const sc = sun.shadow.camera;
  sc.left = sc.bottom = -r; sc.right = sc.top = r; sc.near = 0.5; sc.far = r * 4;
  sun.target.position.copy(center);
  sun.position.copy(center).add(new THREE.Vector3(-0.75, 0.45, 0.35).normalize().multiplyScalar(r * 1.8));
  sc.updateProjectionMatrix();

  realProgress = 1;
  setTimeout(() => { loaderEl.classList.add("done"); houseReady = true; }, 450);
}, e => { if (e.total) realProgress = Math.min(0.97, e.loaded / e.total); },
   err => {
     console.error(err);
     loaderMsg.innerHTML = location.protocol === "file:"
       ? "Open this page through a local server<br>(for example, Live Server in VS Code)."
       : "The house model could not be loaded.";
     loaderMsg.classList.add("error");
   });

/* ---------- Rig: sentado, la mirada sigue al mouse ---------- */
const rig = { eye: new THREE.Vector3(), target: new THREE.Vector3(), fov: 55, anim: null };
const mouse = { tx: 0, ty: 0, x: 0, y: 0 };
const UP = new THREE.Vector3(0, 1, 0);
const vx = { fwd: new THREE.Vector3(), right: new THREE.Vector3(), up: new THREE.Vector3(),
             dir: new THREE.Vector3(), pos: new THREE.Vector3() };

addEventListener("pointermove", e => {
  mouse.tx = (e.clientX / innerWidth) * 2 - 1;
  mouse.ty = (e.clientY / innerHeight) * 2 - 1;
}, { passive: true });
document.addEventListener("pointerleave", () => { mouse.tx = 0; mouse.ty = 0; });

let currentSeat = null;
function setSeat(key, instant = false) {
  if (key === currentSeat) return;
  currentSeat = key;
  const s = CONFIG.SEATS[key];
  const to = { eye: new THREE.Vector3(...s.eye), target: new THREE.Vector3(...s.target), fov: s.fov };
  if (instant) { rig.eye.copy(to.eye); rig.target.copy(to.target); rig.fov = to.fov; rig.anim = null; }
  else rig.anim = { start: performance.now(), from: { eye: rig.eye.clone(), target: rig.target.clone(), fov: rig.fov }, to };
}
setSeat("mesa", true);

function updateRig(dt, time) {
  if (rig.anim) {
    // Basada en el reloj, no en los fotogramas: dura lo mismo en un equipo lento
    const a = rig.anim;
    const t = clamp((performance.now() - a.start) / (CONFIG.seatTransition * 1000));
    const k = easeInOut(t);
    rig.eye.lerpVectors(a.from.eye, a.to.eye, k);
    rig.target.lerpVectors(a.from.target, a.to.target, k);
    rig.fov = THREE.MathUtils.lerp(a.from.fov, a.to.fov, k);
    if (t >= 1) rig.anim = null;
  }
  const k = 1 - Math.exp(-CONFIG.smoothing * dt);
  mouse.x += (mouse.tx - mouse.x) * k;
  mouse.y += (mouse.ty - mouse.y) * k;
  const f = reducedMotion ? 0.3 : 1;
  const mx = (mouse.x + Math.sin(time * 0.31) * 0.06) * f;
  const my = (mouse.y + Math.sin(time * 0.47) * 0.05) * f;

  vx.fwd.subVectors(rig.target, rig.eye);
  const dist = vx.fwd.length();
  vx.fwd.normalize();
  vx.right.crossVectors(vx.fwd, UP).normalize();
  vx.up.crossVectors(vx.right, vx.fwd).normalize();

  vx.pos.copy(rig.eye)
    .addScaledVector(vx.right, mx * CONFIG.look.head)
    .addScaledVector(vx.up, -my * CONFIG.look.head * 0.6);
  vx.dir.copy(vx.fwd)
    .applyAxisAngle(UP, THREE.MathUtils.degToRad(-mx * CONFIG.look.yaw))
    .applyAxisAngle(vx.right, THREE.MathUtils.degToRad(-my * CONFIG.look.pitch));

  houseCam.position.copy(vx.pos);
  houseCam.up.copy(UP);
  houseCam.lookAt(vx.pos.clone().addScaledVector(vx.dir, dist));
  houseCam.rotateZ(THREE.MathUtils.degToRad(-mx * CONFIG.look.roll));
  if (houseCam.fov !== rig.fov) { houseCam.fov = rig.fov; houseCam.updateProjectionMatrix(); }
}

/* =========================================================
   4. OBJETOS: cada hueco de la página dibuja su modelo
   ========================================================= */
const objects = new Map();   // key -> { scene, camera, pivot, model, loaded, loading }

function makeObjectScene() {
  const scene = new THREE.Scene();
  scene.environment = envTexture;
  scene.environmentIntensity = 1.1;
  scene.add(new THREE.HemisphereLight(0xfff3e2, 0x4a3a30, 1.4));
  const key = new THREE.DirectionalLight(0xffe8cc, 2.6); key.position.set(3, 5, 4);
  const fill = new THREE.DirectionalLight(0xbfd4ff, 0.9); fill.position.set(-4, 2, -3);
  scene.add(key, fill);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.01, 100);
  const pivot = new THREE.Group();
  scene.add(pivot);
  return { scene, camera, pivot, loaded: false, loading: false, rot: { x: -0.12, y: 0.5 }, vel: { x: 0, y: 0 } };
}

/* Centra el modelo en el pivote y encuadra la cámara.
   El encuadre usa la caja del objeto, no su esfera, así llena mucho más
   el hueco; `zoom` por debajo de 1 lo acerca todavía más. */
function fitToPivot(entry, root, zoom = 1) {
  root.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(root);
  const size = box.getSize(new THREE.Vector3());
  root.scale.multiplyScalar(2 / Math.max(size.x, size.y, size.z, 1e-6));
  root.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(root);
  root.position.sub(box.getCenter(new THREE.Vector3()));
  entry.pivot.add(root);
  entry.model = root;

  entry.zoom = zoom;
}

const _fitBox = new THREE.Box3();

/* Semiejes de la caja del objeto tal y como está girado ahora mismo */
function framingNow(entry) {
  entry.pivot.updateMatrixWorld(true);
  _fitBox.setFromObject(entry.pivot);
  return {
    hx: Math.max(Math.abs(_fitBox.min.x), Math.abs(_fitBox.max.x)),
    hy: Math.max(Math.abs(_fitBox.min.y), Math.abs(_fitBox.max.y)),
    hz: Math.max(Math.abs(_fitBox.min.z), Math.abs(_fitBox.max.z)),
  };
}

/* Encuadre estable: el peor caso de todas las vueltas, para que el objeto
   no "respire" acercándose y alejándose mientras gira. */
function stableFraming(entry) {
  const r = entry.pivot.rotation.clone();
  let hx = 0, hy = 0, hz = 0;
  for (let i = 0; i < 8; i++) {
    entry.pivot.rotation.set(entry.rot.x, i * Math.PI / 4, 0);
    const f = framingNow(entry);
    hx = Math.max(hx, f.hx); hy = Math.max(hy, f.hy); hz = Math.max(hz, f.hz);
  }
  entry.pivot.rotation.copy(r);
  entry.frame = { hx, hy, hz };
}

/* Distancia a la que el objeto cabe justo en un encuadre de esta proporción */
function distanceFor(entry, aspect, f) {
  const vFov = THREE.MathUtils.degToRad(entry.camera.fov);
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * Math.max(aspect, 0.2));
  // el fondo del objeto cuenta solo en parte: si no, queda demasiado pequeño
  return Math.max(f.hy / Math.tan(vFov / 2), f.hx / Math.tan(hFov / 2)) + f.hz * 0.62;
}

/* El visor deja margen arriba y abajo para el título, el botón y la pista */
const VIEWER_INSET = { left: .07, right: .07, top: .15, bottom: .17 };
function viewerRect() {
  const w = objRenderer.domElement.clientWidth, h = objRenderer.domElement.clientHeight;
  const rw = w * (1 - VIEWER_INSET.left - VIEWER_INSET.right);
  const rh = h * (1 - VIEWER_INSET.top - VIEWER_INSET.bottom);
  return { x: w * VIEWER_INSET.left, y: h * VIEWER_INSET.bottom, w: rw, h: rh,
           cssY: h * VIEWER_INSET.top };
}

function getObject(key) {
  let entry = objects.get(key);
  if (entry) return entry;
  entry = makeObjectScene();
  objects.set(key, entry);

  if (key.startsWith("photo:")) {
    // Una foto se vuelve una lámina con grosor: por detrás, papel
    const url = key.slice(6);
    new THREE.TextureLoader().load(url, tex => {
      tex.colorSpace = THREE.SRGBColorSpace;
      const ar = tex.image.width / tex.image.height;
      const w = 2 * ar, h = 2, d = 0.055;
      const paper = new THREE.MeshStandardMaterial({ color: 0xded8c9, roughness: .95 });
      const front = new THREE.MeshStandardMaterial({ map: tex, roughness: .72 });
      const back  = new THREE.MeshStandardMaterial({ color: 0xcfc7b4, roughness: .95 });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d),
        [paper, paper, paper, paper, front, back]);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(w + .14, h + .14, d * .8),
        new THREE.MeshStandardMaterial({ color: 0xd7d4cb, roughness: .9 }));
      frame.position.z = -0.012;
      const g = new THREE.Group(); g.add(frame, mesh);
      fitToPivot(entry, g, 0.92);
      stableFraming(entry);
      entry.loaded = true;
    });
    entry.loading = true;
    return entry;
  }

  if (key === "album") {
    const g = buildAlbum();
    fitToPivot(entry, g, 1.0);
    entry.rot.x = 0.88;          // mirándolo desde arriba, como sobre la mesa
    stableFraming(entry);
    entry.loaded = true;
    return entry;
  }

  const cfg = CONFIG.MODELS[key];
  if (!cfg) return entry;
  entry.loading = true;
  gltf.load(cfg.url, g => {
    g.scene.traverse(o => {
      if (!o.isMesh) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach(m => { for (const k in m) if (m[k] && m[k].isTexture) m[k].anisotropy = 8; });
    });
    fitToPivot(entry, g.scene, cfg.zoom);
    entry.rot.x = cfg.tilt ?? -0.12;
    stableFraming(entry);
    entry.loaded = true;
  }, undefined, err => { console.error("No se pudo cargar", cfg.url, err); entry.failed = true; });
  return entry;
}

/* Los huecos de la página */
const slots = [...document.querySelectorAll(".slot")].map(el => ({
  el, key: el.dataset.model, started: false,
}));

/* Dibuja cada objeto dentro del rectángulo de su hueco */
function renderSlots() {
  const h = objRenderer.domElement.clientHeight;
  let drew = false;
  for (const slot of slots) {
    const r = slot.el.getBoundingClientRect();
    const visible = r.bottom > -40 && r.top < innerHeight + 40 && r.width > 2;
    if (!visible) continue;
    if (!slot.started) { slot.started = true; getObject(slot.key); }
    const entry = objects.get(slot.key);
    if (!entry || !entry.loaded) continue;
    if (viewer.active && viewer.key === slot.key) continue;   // se está mirando de cerca

    const x = r.left, y = h - r.bottom, w = r.width, hh = r.height;
    objRenderer.setViewport(x, y, w, hh);
    objRenderer.setScissor(x, y, w, hh);
    entry.camera.aspect = w / hh;
    entry.camera.position.set(0, 0, distanceFor(entry, w / hh, entry.frame) * 1.06 * entry.zoom);
    entry.camera.lookAt(0, 0, 0);
    entry.camera.updateProjectionMatrix();
    entry.pivot.rotation.set(entry.rot.x, entry.rot.y, 0);
    objRenderer.render(entry.scene, entry.camera);
    drew = true;
  }
  return drew;
}

/* =========================================================
   5. VISOR: el objeto se levanta al centro y se gira a mano
   ========================================================= */
const viewerEl    = document.getElementById("viewer");
const viewerClose = document.getElementById("viewer-close");
const viewerLabel = document.getElementById("viewer-label");
const viewerOpenBtn = document.getElementById("viewer-open");
const viewer = { active: false, key: null, zoom: 1, drag: null, albumOpen: false };

function openViewer(key, label) {
  viewer.active = true; viewer.key = key; viewer.zoom = 1;
  const prev = objects.get(key); if (prev) prev.dist = undefined;
  viewerEl.classList.add("open");
  viewerEl.setAttribute("aria-hidden", "false");
  viewerLabel.textContent = label || "";
  viewer.albumOpen = false;
  viewerOpenBtn.classList.toggle("show", key === "album");
  viewerOpenBtn.textContent = "Open the album";
  objCanvas.style.pointerEvents = "none";
  getObject(key);
  document.body.style.overflow = "hidden";
  viewerClose.focus();
}
function closeViewer() {
  viewer.active = false; viewer.key = null; viewer.drag = null;
  viewerEl.classList.remove("open", "grabbing");
  viewerOpenBtn.classList.remove("show");
  viewerEl.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

for (const slot of slots) {
  slot.el.addEventListener("click", () => openViewer(slot.key, CONFIG.MODELS[slot.key]?.label));
  slot.el.addEventListener("keydown", e => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openViewer(slot.key, CONFIG.MODELS[slot.key]?.label); }
  });
}
for (const ph of document.querySelectorAll(".photo")) {
  const src = ph.querySelector("img").getAttribute("src");
  const open = () => openViewer("photo:" + src, "写真 · Photograph");
  ph.addEventListener("click", open);
  ph.setAttribute("tabindex", "0");
  ph.setAttribute("role", "button");
  ph.addEventListener("keydown", e => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); }
  });
}

viewerClose.addEventListener("click", e => { e.stopPropagation(); closeViewer(); });
viewerOpenBtn.addEventListener("pointerdown", e => e.stopPropagation());
viewerOpenBtn.addEventListener("click", e => {
  e.stopPropagation();
  viewer.albumOpen = !viewer.albumOpen;
  viewerOpenBtn.textContent = viewer.albumOpen ? "Close the album" : "Open the album";
});
viewerEl.addEventListener("pointerdown", e => {
  if (e.target === viewerClose || e.target === viewerOpenBtn) return;
  e.preventDefault();                       // sin esto, el gesto selecciona texto
  viewer.drag = { x: e.clientX, y: e.clientY, moved: 0 };
  viewerEl.classList.add("grabbing");
  document.body.classList.add("dragging");
  getSelection()?.removeAllRanges();
  viewerEl.setPointerCapture(e.pointerId);
});
viewerEl.addEventListener("pointermove", e => {
  if (!viewer.drag) return;
  const entry = objects.get(viewer.key); if (!entry) return;
  const dx = e.clientX - viewer.drag.x, dy = e.clientY - viewer.drag.y;
  viewer.drag.x = e.clientX; viewer.drag.y = e.clientY;
  viewer.drag.moved += Math.abs(dx) + Math.abs(dy);
  entry.vel.y = dx * 0.006;
  entry.vel.x = dy * 0.006;
  entry.rot.y += entry.vel.y;
  entry.rot.x = clamp(entry.rot.x + entry.vel.x, -Math.PI / 2, Math.PI / 2);
});
addEventListener("pointerup", e => {
  if (!viewer.drag) return;
  const quiet = viewer.drag.moved < 6;
  viewer.drag = null;
  viewerEl.classList.remove("grabbing");
  document.body.classList.remove("dragging");
  if (!quiet || !viewer.active || e.target === viewerClose || e.target === viewerOpenBtn) return;
  const pick = viewerPick(e);
  if (pick.frame >= 0) { pickPhoto(pick.frame); return; }  // un marco: pide la foto
  if (pick.onObject) return;                               // tocó el objeto: sigue ahí
  closeViewer();                                           // clic fuera: vuelve a la mesa
});
viewerEl.addEventListener("pointermove", e => {
  if (viewer.drag) return;
  viewerEl.style.cursor = viewerPick(e).frame >= 0 ? "pointer" : "";
});
viewerEl.addEventListener("wheel", e => {
  if (!viewer.active) return;
  e.preventDefault();
  viewer.zoom = clamp(viewer.zoom * (e.deltaY > 0 ? 1.08 : 0.92), 0.55, 2.4);
}, { passive: false });
addEventListener("keydown", e => { if (e.key === "Escape" && viewer.active) closeViewer(); });

const frameRay = new THREE.Raycaster();
const frameNdc = new THREE.Vector2();

/* ¿El clic cayó sobre uno de los marcos? Devuelve su índice, o -1. */
function viewerPick(e) {
  const out = { frame: -1, onObject: false };
  const entry = objects.get(viewer.key);
  if (!entry || !entry.model) return out;
  const r = viewerRect();
  frameNdc.set(((e.clientX - r.x) / r.w) * 2 - 1,
               -(((e.clientY - r.cssY) / r.h) * 2 - 1));
  if (Math.abs(frameNdc.x) > 1 || Math.abs(frameNdc.y) > 1) return out;
  frameRay.setFromCamera(frameNdc, entry.camera);
  out.onObject = frameRay.intersectObject(entry.pivot, true).length > 0;
  if (viewer.key === "album" && entry.model.userData.open > 0.6) {
    const hits = frameRay.intersectObjects(entry.model.userData.frameHits, false);
    if (hits.length) out.frame = hits[0].object.userData.frameIndex;
  }
  return out;
}

function renderViewer(dt) {
  const entry = objects.get(viewer.key);
  if (!entry || !entry.loaded) return;
  if (viewer.key === "album" && entry.model) animateAlbum(entry.model, dt, viewer.albumOpen ? 1 : 0);
  if (!viewer.drag) {                       // inercia tras soltar
    entry.rot.y += entry.vel.y;
    entry.rot.x = clamp(entry.rot.x + entry.vel.x, -Math.PI / 2, Math.PI / 2);
    entry.vel.y *= 0.94; entry.vel.x *= 0.94;
    if (Math.abs(entry.vel.y) < 0.0004) entry.vel.y = 0;
    if (Math.abs(entry.vel.x) < 0.0004) entry.vel.x = 0;
  }
  const r = viewerRect();
  objRenderer.setViewport(r.x, r.y, r.w, r.h);
  objRenderer.setScissor(r.x, r.y, r.w, r.h);
  entry.camera.aspect = r.w / r.h;
  entry.pivot.rotation.set(entry.rot.x, entry.rot.y, 0);
  // La cámara se aleja de golpe si hace falta, para que nunca se corte,
  // y se acerca despacio cuando sobra sitio. Así no da tirones al girar.
  const target = distanceFor(entry, r.w / r.h, framingNow(entry)) * 1.06 * entry.zoom * viewer.zoom;
  if (entry.dist === undefined || target > entry.dist) entry.dist = target;
  else entry.dist += (target - entry.dist) * Math.min(1, dt * 2.2);
  entry.camera.position.set(0, 0, entry.dist);
  entry.camera.lookAt(0, 0, 0);
  entry.camera.updateProjectionMatrix();
  objRenderer.render(entry.scene, entry.camera);
}

/* =========================================================
   6. ESCENA FINAL: todo vuelve a la mesa
   ========================================================= */
let tableBuilt = false;
let tableAlbum = null, tableAlbumY = 0;

const surfaceRay = new THREE.Raycaster();

/* Devuelve un punto delante del asiento, a la altura de lo que haya debajo
   (la plataforma, la mesita de té…), medido con un rayo contra la casa. */
function tablePoint(t, side) {
  const s = CONFIG.SEATS.mesa;
  const eye = new THREE.Vector3(...s.eye), tgt = new THREE.Vector3(...s.target);
  const dir = tgt.clone().sub(eye).setY(0).normalize();
  const right = dir.clone().cross(UP).normalize();
  const p = eye.clone().addScaledVector(dir, t).addScaledVector(right, side);
  let y = CONFIG.TABLE.fallbackY;
  if (houseRoot) {
    surfaceRay.set(new THREE.Vector3(p.x, 3.2, p.z), new THREE.Vector3(0, -1, 0));
    const hit = surfaceRay.intersectObject(houseRoot, true)
      .find(h => h.point.y < 2.6 && h.point.y > 0.2);
    if (hit) y = hit.point.y;
  }
  p.y = y + 0.004;    // un pelo por encima, para que no se entierre
  return p;
}

/* ---------- El álbum ----------
   Lleva el mensaje grabado en la tapa y repetido en la primera página,
   de modo que se lee tanto cerrado como abierto. */
const ALBUM_TEX = {};

function textTexture(key, w, h, draw) {
  if (ALBUM_TEX[key]) return ALBUM_TEX[key];
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const render = () => { draw(cv.getContext("2d"), w, h); tex.needsUpdate = true; };
  render();
  // las tipografías llegan por la red: cuando estén, se vuelve a dibujar
  if (document.fonts) document.fonts.ready.then(render);
  ALBUM_TEX[key] = tex;
  return tex;
}

function wrapText(g, text, x, y, maxW, lh) {
  const words = text.split(" ");
  let line = "";
  for (const word of words) {
    const test = line ? line + " " + word : word;
    if (g.measureText(test).width > maxW && line) { g.fillText(line, x, y); y += lh; line = word; }
    else line = test;
  }
  if (line) g.fillText(line, x, y);
  return y;
}

function coverTexture() {
  return textTexture("cover", 1024, 790, (g, w, h) => {
    g.fillStyle = "#6d2b22"; g.fillRect(0, 0, w, h);
    // veteado sutil de tela
    g.globalAlpha = .06; g.fillStyle = "#000";
    for (let i = 0; i < h; i += 3) g.fillRect(0, i, w, 1);
    g.globalAlpha = 1;
    g.strokeStyle = "rgba(226,197,142,.55)"; g.lineWidth = 4;
    g.strokeRect(46, 46, w - 92, h - 92);
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = "#e9d5a8";
    g.font = '72px "Shippori Mincho", serif';
    g.fillText(CONFIG.ALBUM.jp, w / 2, h * 0.38);
    g.font = '44px "Kavivanar", serif';
    wrapText(g, CONFIG.ALBUM.en, w / 2, h * 0.56, w - 220, 60);
    // sello
    g.fillStyle = "#b3341f"; g.fillRect(w / 2 - 34, h * 0.78, 68, 68);
    g.fillStyle = "#f3ead9"; g.font = '44px "Shippori Mincho", serif';
    g.fillText("家", w / 2, h * 0.78 + 36);
  });
}

/* Página izquierda: el mensaje, en el reverso de la tapa */
function messageTexture() {
  return textTexture("message", 1024, 774, (g, w, h) => {
    g.fillStyle = "#f2e9d6"; g.fillRect(0, 0, w, h);
    g.globalAlpha = .05; g.fillStyle = "#6d2b22";
    for (let i = 0; i < 2600; i++) g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    g.globalAlpha = 1;
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = "#443838";
    g.font = '58px "Shippori Mincho", serif';
    g.fillText(CONFIG.ALBUM.jp, w / 2, h * 0.34);
    g.strokeStyle = "rgba(179,52,31,.5)"; g.lineWidth = 3;
    g.beginPath(); g.moveTo(w * 0.32, h * 0.44); g.lineTo(w * 0.68, h * 0.44); g.stroke();
    g.font = '42px "Kavivanar", serif';
    wrapText(g, CONFIG.ALBUM.en, w / 2, h * 0.56, w - 240, 58);
  });
}

/* Página derecha: tres huecos esperando tus fotos */
const FRAME_W = 0.265, FRAME_H = 0.205, FRAME_Y = -0.04;
const FRAME_X = [-0.285, 0, 0.285];

function framesPageTexture() {
  return textTexture("frames", 1024, 774, (g, w, h) => {
    g.fillStyle = "#f2e9d6"; g.fillRect(0, 0, w, h);
    g.globalAlpha = .05; g.fillStyle = "#6d2b22";
    for (let i = 0; i < 2600; i++) g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    g.globalAlpha = 1;
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = "#8a7a6e";
    g.font = '36px "Kavivanar", serif';
    g.fillText("Your own memories", w / 2, h * 0.13);
    const fw = FRAME_W / 0.9 * w, fh = FRAME_H / 0.68 * h;
    const cy = (0.5 - FRAME_Y / 0.68) * h;   // la Y del lienzo va al revés que la del plano
    for (const fx of FRAME_X) {
      const cx = (0.5 + fx / 0.9) * w;
      g.setLineDash([12, 10]); g.lineWidth = 3;
      g.strokeStyle = "rgba(109,43,34,.45)";
      g.strokeRect(cx - fw / 2, cy - fh / 2, fw, fh);
      g.setLineDash([]);
      g.fillStyle = "rgba(109,43,34,.35)";
      g.font = '54px "Kavivanar", serif';
      g.fillText("+", cx, cy);
    }
    g.fillStyle = "#9b8c7f"; g.font = '26px "Kavivanar", serif';
    g.fillText("click a frame to add a photo", w / 2, h * 0.9);
  });
}

/* Las fotos que el usuario sube, compartidas por todos los álbumes */
const ALBUM_PHOTOS = [null, null, null];
const albumInstances = [];

function applyPhoto(i, texture) {
  // recorte "cover": llena el marco sin deformar la foto
  if (texture.image) {
    const ia = texture.image.width / texture.image.height, fa = FRAME_W / FRAME_H;
    if (ia > fa) { texture.repeat.set(fa / ia, 1); texture.offset.set((1 - fa / ia) / 2, 0); }
    else         { texture.repeat.set(1, ia / fa); texture.offset.set(0, (1 - ia / fa) / 2); }
  }
  ALBUM_PHOTOS[i] = texture;
  for (const inst of albumInstances) {
    const m = inst.userData.frames[i];
    if (!m) continue;
    m.material.map = texture;
    m.material.transparent = false;
    m.material.opacity = 1;
    m.material.needsUpdate = true;
  }
}

function buildAlbum() {
  const g = new THREE.Group();
  const clothColor = 0x6d2b22;
  const cloth = () => new THREE.MeshStandardMaterial({ color: clothColor, roughness: .78 });
  const paper = new THREE.MeshStandardMaterial({ color: 0xf0e7d4, roughness: .95 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 0.72), paper);
  const bottom = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.035, 0.77), cloth());
  bottom.position.y = -0.075;
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.2, 0.78), cloth());
  spine.position.x = -0.5;

  // página derecha, con los marcos
  const pageGroup = new THREE.Group();
  pageGroup.position.y = 0.0615;
  pageGroup.rotation.x = -Math.PI / 2;
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.68),
    new THREE.MeshStandardMaterial({ map: framesPageTexture(), roughness: .95 }));
  pageGroup.add(sheet);
  const frameHits = [];
  const frames = FRAME_X.map((fx, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(FRAME_W, FRAME_H),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, toneMapped: false }));
    m.position.set(fx, FRAME_Y, 0.0012);
    if (ALBUM_PHOTOS[i]) { m.material.map = ALBUM_PHOTOS[i]; m.material.opacity = 1; m.material.transparent = false; }
    pageGroup.add(m);
    // zona de clic algo mayor que el recuadro, para no fallar el tiro
    const hit = new THREE.Mesh(new THREE.PlaneGeometry(FRAME_W + 0.03, FRAME_H + 0.03),
      new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(fx, FRAME_Y, 0.0014);
    hit.userData.frameIndex = i;
    pageGroup.add(hit);
    frameHits.push(hit);
    return m;
  });

  // tapa: cara de fuera con el mensaje grabado, cara de dentro como página
  const coverMat = new THREE.MeshStandardMaterial({
    color: clothColor, roughness: .78, emissive: 0xff8a4a, emissiveIntensity: 0 });
  const topMat = new THREE.MeshStandardMaterial({
    map: coverTexture(), roughness: .72, emissive: 0xff8a4a, emissiveIntensity: 0 });
  // la contratapa queda boca abajo al abrirse: se gira la textura
  const innerMap = messageTexture();
  innerMap.center.set(0.5, 0.5); innerMap.rotation = Math.PI;
  const innerMat = new THREE.MeshStandardMaterial({ map: innerMap, roughness: .95 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.035, 0.77),
    [coverMat, coverMat, topMat, innerMat, coverMat, coverMat]);
  top.position.x = 0.5;
  const coverPivot = new THREE.Group();
  coverPivot.position.set(-0.5, 0.0925, 0);
  coverPivot.add(top);

  g.add(body, bottom, spine, pageGroup, coverPivot);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.userData = { isAlbum: true, coverPivot, glow: [coverMat, topMat], open: 0, frames, frameHits };
  albumInstances.push(g);
  return g;
}

/* Abre o cierra la tapa. Gira hacia arriba y a la izquierda, sobre el lomo. */
function animateAlbum(album, dt, wanted) {
  const u = album.userData;
  if (u.baseX === undefined) u.baseX = album.position.x;
  u.open += (wanted - u.open) * Math.min(1, dt * 5);
  u.coverPivot.rotation.z = u.open * 2.62;
  // abierto ocupa el doble de ancho: se desplaza para seguir centrado
  album.position.x = u.baseX + u.open * 0.5 * album.scale.x;
}

/* ---------- Las fotos del usuario se guardan en su propio navegador ---------- */
function idbOpen() {
  return new Promise((res, rej) => {
    const r = indexedDB.open("kazoku", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("photos");
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function idbPut(key, blob) {
  try {
    const db = await idbOpen();
    await new Promise(res => {
      const t = db.transaction("photos", "readwrite");
      t.objectStore("photos").put(blob, key);
      t.oncomplete = res; t.onerror = res;
    });
  } catch (e) { console.warn("No se pudo guardar la foto", e); }
}
async function idbGet(key) {
  try {
    const db = await idbOpen();
    return await new Promise(res => {
      const q = db.transaction("photos", "readonly").objectStore("photos").get(key);
      q.onsuccess = () => res(q.result || null);
      q.onerror = () => res(null);
    });
  } catch { return null; }
}

function textureFromBlob(blob) {
  return new Promise(res => {
    const url = URL.createObjectURL(blob);
    new THREE.TextureLoader().load(url, tex => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      URL.revokeObjectURL(url);
      res(tex);
    }, undefined, () => { URL.revokeObjectURL(url); res(null); });
  });
}

(async () => {
  for (let i = 0; i < 3; i++) {
    const blob = await idbGet("frame" + i);
    if (blob) { const tex = await textureFromBlob(blob); if (tex) applyPhoto(i, tex); }
  }
})();

const albumFile = document.getElementById("album-file");
let pendingFrame = -1;
function pickPhoto(i) { pendingFrame = i; albumFile.value = ""; albumFile.click(); }
albumFile.addEventListener("change", async () => {
  const file = albumFile.files && albumFile.files[0];
  if (!file || pendingFrame < 0) return;
  const tex = await textureFromBlob(file);
  if (tex) { applyPhoto(pendingFrame, tex); idbPut("frame" + pendingFrame, file); }
  pendingFrame = -1;
});

function placeOnTable(obj, item) {
  const p = tablePoint(item.t, item.side);
  obj.position.copy(p);
  obj.rotation.y = item.spin;
  tableGroup.add(obj);
}

function buildTableScene() {
  if (tableBuilt) return;
  tableBuilt = true;

  // Álbum, modelado en código
  const album = buildAlbum();
  const ai = CONFIG.TABLE.items.find(i => i.key === "album");
  album.scale.setScalar(ai.scale);
  placeOnTable(album, ai);
  tableAlbum = album;
  tableAlbumY = album.position.y;

  // Los tres objetos, cada uno con su propia copia
  for (const item of CONFIG.TABLE.items) {
    if (item.key === "album") continue;
    const cfg = CONFIG.MODELS[item.key];
    gltf.load(cfg.url, g => {
      const root = g.scene;
      root.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(root);
      const size = box.getSize(new THREE.Vector3());
      root.scale.multiplyScalar((0.9 / Math.max(size.x, size.y, size.z, 1e-6)) * item.scale);
      root.updateMatrixWorld(true);
      const b2 = new THREE.Box3().setFromObject(root);
      const c = b2.getCenter(new THREE.Vector3());
      root.position.x -= c.x; root.position.z -= c.z; root.position.y -= b2.min.y;
      root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      const holder = new THREE.Group(); holder.add(root);
      placeOnTable(holder, item);
    });
  }

  // Las fotos, apoyadas sobre la mesa
  const tl = new THREE.TextureLoader();
  for (const ph of CONFIG.TABLE.photos) {
    tl.load(ph.img, tex => {
      tex.colorSpace = THREE.SRGBColorSpace;
      const ar = tex.image.width / tex.image.height;
      const h = CONFIG.TABLE.photoSize, w = h * ar;
      const card = new THREE.Mesh(new THREE.BoxGeometry(w, 0.012, h), [
        new THREE.MeshStandardMaterial({ color: 0xd7d4cb, roughness: .95 }),
        new THREE.MeshStandardMaterial({ color: 0xd7d4cb, roughness: .95 }),
        new THREE.MeshStandardMaterial({ map: tex, roughness: .7 }),
        new THREE.MeshStandardMaterial({ color: 0xcfc7b4, roughness: .95 }),
        new THREE.MeshStandardMaterial({ color: 0xd7d4cb, roughness: .95 }),
        new THREE.MeshStandardMaterial({ color: 0xd7d4cb, roughness: .95 }),
      ]);
      card.castShadow = card.receiveShadow = true;
      const holder = new THREE.Group(); holder.add(card);
      card.position.y = 0.006;
      placeOnTable(holder, ph);
    });
  }
}

/* ---------- Al llegar al fondo, el álbum llama ---------- */
const outroHint = document.getElementById("outro-hint");
const albumRay = new THREE.Raycaster();
const pointerNdc = new THREE.Vector2();
let albumCall = 0;

/* 0 arriba, 1 cuando el scroll toca el final de la página */
function bottomNearness() {
  const max = document.documentElement.scrollHeight - innerHeight;
  if (max <= 0) return 0;
  return clamp(1 - (max - scrollY) / (innerHeight * 0.85));
}

function updateOutro(dt) {
  albumCall += (bottomNearness() - albumCall) * Math.min(1, dt * 3);

  // los textos del cierre se materializan a medida que bajas
  const vis = viewer.active ? 0 : 1;
  const arrive = clamp((designScroll() - CONFIG.OUTRO.from) / 600);
  const root = document.documentElement.style;
  root.setProperty("--hint-op", (arrive * (0.5 + 0.5 * albumCall) * vis).toFixed(3));
  root.setProperty("--credits-op", (albumCall * 0.95 * vis).toFixed(3));

  if (!tableAlbum) return;
  const pulse = 0.5 + 0.5 * Math.sin(clock.elapsedTime * 1.9);
  tableAlbum.position.y = tableAlbumY + albumCall * (0.035 + 0.018 * pulse);
  for (const m of tableAlbum.userData.glow) m.emissiveIntensity = albumCall * (0.1 + 0.16 * pulse);
  outroHint.classList.toggle("calling", albumCall > 0.55);
  outroHint.textContent = albumCall > 0.55
    ? "Pick up the album."
    : "Everything you have seen is waiting on the table.";
}

/* El álbum vive en la escena 3D, así que el clic se resuelve con un rayo */
function albumHit(e) {
  if (!tableAlbum || !tableGroup.visible) return false;
  pointerNdc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  albumRay.setFromCamera(pointerNdc, houseCam);
  return albumRay.intersectObject(tableAlbum, true).length > 0;
}

addEventListener("pointermove", e => {
  if (viewer.active || !tableGroup.visible) return;
  document.body.style.cursor = albumHit(e) ? "pointer" : "";
}, { passive: true });

addEventListener("click", e => {
  if (viewer.active || !(e.target instanceof Element)) return;
  if (e.target.closest(".slot, .photo, #viewer")) return;
  if (albumHit(e)) { document.body.style.cursor = ""; openViewer("album", CONFIG.ALBUM.label); }
});

/* =========================================================
   7. SCROLL Y BUCLE PRINCIPAL
   ========================================================= */
let houseVisible = true;
let scrollDelta = 0, lastScrollY = scrollY;

function onScroll() {
  scrollDelta += scrollY - lastScrollY;
  lastScrollY = scrollY;
  const y = designScroll();
  for (const s of CONFIG.SECTIONS) {
    if (y >= s.from && y < s.to) { setSeat(s.seat); break; }
  }
  houseVisible = CONFIG.VISIBLE_RANGES.some(([a, b]) => y >= a && y <= b);
  const outro = y > CONFIG.OUTRO.from;
  if (outro) buildTableScene();
  tableGroup.visible = outro;
  document.documentElement.style.setProperty("--outro-veil",
    clamp((y - CONFIG.OUTRO.veilFrom) / CONFIG.OUTRO.veilSpan).toFixed(3));
}
let ticking = false;
addEventListener("scroll", () => {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => { onScroll(); ticking = false; });
}, { passive: true });

function resize() {
  const w = innerWidth, h = innerHeight;
  houseRenderer.setSize(w, h, false);
  objRenderer.setSize(w, h, false);
  houseCam.aspect = w / h;
  houseCam.updateProjectionMatrix();
  onScroll();
}
addEventListener("resize", resize);
resize();

const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.1);

  if (houseReady) {
    updateRig(dt, clock.elapsedTime);
    if (houseVisible) houseRenderer.render(house, houseCam);
  }

  // Los objetos giran según bajas, más un fondo muy lento
  const spinStep = scrollDelta * CONFIG.spin.perPixel + dt * CONFIG.spin.idle;
  scrollDelta = 0;
  for (const [key, entry] of objects) {
    if (!entry.loaded) continue;
    if (viewer.active && viewer.key === key) continue;
    if (!reducedMotion) entry.rot.y += spinStep;
  }
  updateOutro(dt);

  objRenderer.clear();
  if (viewer.active) renderViewer(dt);
  else renderSlots();

  requestAnimationFrame(frame);
}
frame();

/* Ayuda de depuración (se puede borrar): en la consola, __kz() */
window.__kz = () => ({ photos: ALBUM_PHOTOS.map(t => !!t), seat: currentSeat, y: Math.round(designScroll()), eye: houseCam.position.toArray().map(v=>+v.toFixed(2)), items: tableGroup.children.length, vis: tableGroup.visible });
