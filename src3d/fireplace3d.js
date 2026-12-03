// findheure · thème « Au coin du feu » en 3D (three.js, assemblé dans vendor/fireplace3d.js avec esbuild)
// Tout est construit ici, sans image ni modèle à télécharger : textures dessinées sur des canvas, feu calculé par shader.
// window.FHFire3D.mount(conteneur, { quality }) -> { destroy() } ; la vitesse suit window.__fhRate (traitement de texte : ralenti / figé).
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// ---------- petits outils ----------
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const rr = (a, b) => a + (b - a) * rnd();
const canvasTex = (w, h, draw, rep) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
};
const grayTex = (w, h, draw, rep) => { const t = canvasTex(w, h, draw, rep); t.colorSpace = THREE.NoColorSpace; return t; };

// ---------- textures ----------
function wallpaperTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#5a1a1f'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 64) { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x + 30, 0, 4, h); }
    g.fillStyle = 'rgba(214,170,90,.16)';
    for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) {
      const ox = (y / 64) % 2 ? 32 : 0; const cx = x + ox, cy = y + 32;
      g.beginPath(); g.moveTo(cx, cy - 14); g.quadraticCurveTo(cx + 12, cy, cx, cy + 14); g.quadraticCurveTo(cx - 12, cy, cx, cy - 14); g.fill();
      g.beginPath(); g.arc(cx, cy - 20, 3, 0, 7); g.fill(); g.beginPath(); g.arc(cx, cy + 20, 3, 0, 7); g.fill();
    }
    for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(0,0,0,${rnd() * 0.05})`; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
  }, [5, 2]);
}
function woodTex(rep) {
  return canvasTex(512, 512, (g, w, h) => {
    const rows = 8, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      let x = -rnd() * 200;
      while (x < w) {
        const len = rr(160, 320), base = rr(0.75, 1.1);
        g.fillStyle = `rgb(${(110 * base) | 0},${(68 * base) | 0},${(40 * base) | 0})`; g.fillRect(x, r * rh, len, rh);
        for (let k = 0; k < 14; k++) { g.strokeStyle = `rgba(${rnd() < .5 ? '40,20,8' : '160,110,70'},${rr(.08, .25)})`; g.lineWidth = rr(.6, 2); g.beginPath(); const yy = r * rh + rr(2, rh - 2); g.moveTo(x, yy); g.bezierCurveTo(x + len * .3, yy + rr(-4, 4), x + len * .6, yy + rr(-4, 4), x + len, yy + rr(-3, 3)); g.stroke(); }
        g.fillStyle = 'rgba(20,10,4,.75)'; g.fillRect(x, r * rh, 2, rh);
        x += len;
      }
      g.fillStyle = 'rgba(20,10,4,.8)'; g.fillRect(0, r * rh, w, 2);
    }
  }, rep);
}
function stoneTex() {
  const draw = (g, w, h, gray) => {
    g.fillStyle = gray ? '#555' : '#7a6e60'; g.fillRect(0, 0, w, h);
    const rows = 9, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      let x = (r % 2) * -40 - rnd() * 30;
      while (x < w) {
        const len = rr(60, 110), v = rr(0.8, 1.15);
        if (gray) g.fillStyle = `rgb(${(170 * v) | 0},${(170 * v) | 0},${(170 * v) | 0})`;
        else g.fillStyle = `rgb(${(196 * v) | 0},${(176 * v) | 0},${(146 * v) | 0})`;
        const pad = 4; g.beginPath(); g.roundRect(x + pad, r * rh + pad, len - pad * 2, rh - pad * 2, 7); g.fill();
        if (!gray) for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(${rnd() < .5 ? '60,50,40' : '240,230,210'},${rr(.05, .18)})`; g.fillRect(x + rr(4, len - 8), r * rh + rr(4, rh - 8), rr(2, 6), rr(2, 5)); }
        x += len;
      }
    }
  };
  return { map: canvasTex(512, 512, (g, w, h) => draw(g, w, h, false), [1.4, 1.2]), bump: grayTex(512, 512, (g, w, h) => { seed = 7; draw(g, w, h, true); }, [1.4, 1.2]) };
}
function brickTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#1a0d08'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 10; r++) for (let x = (r % 2) * -16; x < w; x += 52) { const v = rr(.5, 1); g.fillStyle = `rgb(${(90 * v) | 0},${(36 * v) | 0},${(22 * v) | 0})`; g.fillRect(x + 2, r * 25.6 + 2, 48, 21); }
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,.85)'); gr.addColorStop(.6, 'rgba(0,0,0,.35)'); gr.addColorStop(1, 'rgba(0,0,0,.1)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }, [2, 1]);
}
function barkTex() {
  return canvasTex(256, 64, (g, w, h) => {
    g.fillStyle = '#3e2414'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) { g.strokeStyle = `rgba(${rnd() < .5 ? '20,10,4' : '110,74,44'},${rr(.3, .8)})`; g.lineWidth = rr(1, 3); const y = rnd() * h; g.beginPath(); g.moveTo(rnd() * w, y); g.lineTo(rnd() * w, y + rr(-3, 3)); g.stroke(); }
  });
}
function rugTex() {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#6e1a1e'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#c9963c'; g.lineWidth = 10; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 26, 0, 7); g.stroke();
    g.lineWidth = 3; g.setLineDash([14, 10]); g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 48, 0, 7); g.stroke(); g.setLineDash([]);
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; g.fillStyle = k % 2 ? '#2f5a3e' : '#c9963c'; g.beginPath(); g.arc(w / 2 + Math.cos(a) * 150, h / 2 + Math.sin(a) * 150, 14, 0, 7); g.fill(); }
    g.fillStyle = '#8a2a2c'; g.beginPath(); g.arc(w / 2, h / 2, 110, 0, 7); g.fill();
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '0,0,0' : '255,220,190'},${rr(.02, .07)})`; g.fillRect(rnd() * w, rnd() * h, 2, 2); }
  });
}
function tartanTex() {
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#8f1d22'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(20,60,36,.75)'; g.fillRect(0, 40, w, 30); g.fillRect(40, 0, 30, h);
    g.fillStyle = 'rgba(230,190,90,.6)'; g.fillRect(0, 96, w, 4); g.fillRect(96, 0, 4, h);
    g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 10, w, 6); g.fillRect(10, 0, 6, h);
  }, [3, 6]);
}
function nightTex() {
  return canvasTex(512, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#060b1c'); gr.addColorStop(.7, '#1c3260'); gr.addColorStop(1, '#2c4878'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(255,255,255,${rr(.3, 1)})`; g.fillRect(rnd() * w, rnd() * h * .6, rr(1, 2.2), rr(1, 2.2)); }
    const mg = g.createRadialGradient(370, 110, 10, 370, 110, 90); mg.addColorStop(0, 'rgba(255,250,225,.6)'); mg.addColorStop(1, 'rgba(255,250,225,0)'); g.fillStyle = mg; g.fillRect(250, 0, 260, 240);
    g.fillStyle = '#fff6d8'; g.beginPath(); g.arc(370, 110, 30, 0, 7); g.fill();
    g.fillStyle = '#dde8f6'; g.beginPath(); g.moveTo(0, 400); g.quadraticCurveTo(160, 350, 300, 380); g.quadraticCurveTo(420, 400, 512, 360); g.lineTo(512, 512); g.lineTo(0, 512); g.fill();
    const tree = (x, b, hh) => { g.fillStyle = '#11253a'; for (let k = 0; k < 4; k++) { const top = b - hh + k * hh * .2, wd = hh * (.18 + k * .08); g.beginPath(); g.moveTo(x, top); g.lineTo(x + wd, top + hh * .35); g.lineTo(x - wd, top + hh * .35); g.fill(); g.fillStyle = 'rgba(240,246,255,.85)'; g.beginPath(); g.moveTo(x, top); g.lineTo(x + wd * .5, top + hh * .14); g.lineTo(x - wd * .5, top + hh * .14); g.fill(); g.fillStyle = '#11253a'; } };
    tree(80, 420, 120); tree(140, 410, 90); tree(430, 400, 110); tree(250, 395, 60);
  });
}
function dayTex() {
  return canvasTex(512, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#7fb3e6'); gr.addColorStop(.65, '#cfe3f5'); gr.addColorStop(1, '#eef5fb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const sg = g.createRadialGradient(380, 120, 10, 380, 120, 140); sg.addColorStop(0, 'rgba(255,250,230,1)'); sg.addColorStop(.25, 'rgba(255,245,215,.6)'); sg.addColorStop(1, 'rgba(255,245,215,0)'); g.fillStyle = sg; g.fillRect(200, 0, 312, 300);
    const cl = (x, y, k) => { g.fillStyle = 'rgba(255,255,255,.92)'; [[0, 0, 26], [-26, 8, 18], [28, 6, 20], [-10, -12, 18], [14, -14, 20]].forEach(([a, b, r]) => { g.beginPath(); g.arc(x + a * k, y + b * k, r * k, 0, 7); g.fill(); }); };
    cl(110, 90, 1.2); cl(260, 160, 0.8);
    g.fillStyle = '#f4f8fc'; g.beginPath(); g.moveTo(0, 400); g.quadraticCurveTo(160, 350, 300, 380); g.quadraticCurveTo(420, 400, 512, 360); g.lineTo(512, 512); g.lineTo(0, 512); g.fill();
    g.fillStyle = 'rgba(150,180,215,.35)'; g.beginPath(); g.moveTo(0, 440); g.quadraticCurveTo(250, 420, 512, 450); g.lineTo(512, 470); g.quadraticCurveTo(250, 440, 0, 460); g.fill();
    const tree = (x, b, hh) => { for (let k = 0; k < 4; k++) { const top = b - hh + k * hh * .2, wd = hh * (.18 + k * .08); g.fillStyle = '#2f5a44'; g.beginPath(); g.moveTo(x, top); g.lineTo(x + wd, top + hh * .35); g.lineTo(x - wd, top + hh * .35); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(x, top); g.lineTo(x + wd * .55, top + hh * .15); g.lineTo(x - wd * .55, top + hh * .15); g.fill(); } };
    tree(80, 420, 120); tree(140, 410, 90); tree(430, 400, 110); tree(250, 395, 60);
  });
}
// part de jour (0 = nuit, 1 = plein jour) : lever et coucher du soleil approximés pour la France, ou réglage « Ciel » du thème
function daylight(sky) {
  if (sky === 'day') return 1; if (sky === 'night') return 0; if (sky === 'dawn' || sky === 'gold' || sky === 'sunset') return 0.45;
  const d = new Date(), doy = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5), len = 12.2 + 3.9 * Math.sin(2 * Math.PI * (doy - 80) / 365);
  const noon = 12.5 + (d.getTimezoneOffset() === -120 ? 1 : 0) + 0.5, h = d.getHours() + d.getMinutes() / 60, rise = noon - len / 2, set = noon + len / 2;
  const sm = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  return Math.min(sm(rise - 0.6, rise + 0.9, h), 1 - sm(set - 0.9, set + 0.6, h));
}
function needleTex() {
  return canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#1f4a2c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { g.strokeStyle = `rgba(${rnd() < .5 ? '10,40,20' : '80,130,70'},${rr(.3, .8)})`; g.beginPath(); const x = rnd() * w, y = rnd() * h; g.moveTo(x, y); g.lineTo(x + rr(-4, 4), y + rr(3, 7)); g.stroke(); } }, [2, 2]);
}

// ---------- feu : shader de flamme (bruit fractal qui monte) ----------
const FIRE_VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const FIRE_FS = `
uniform float uTime; uniform float uSeed; uniform float uGain; varying vec2 vUv;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int k = 0; k < 5; k++){ v += a * noise(p); p *= 2.03; a *= 0.5; } return v; }
void main(){
  vec2 uv = vUv; float t = uTime * 1.25 + uSeed * 17.0;
  // ondulation horizontale, plus forte en haut
  float wob = (fbm(vec2(uv.y * 3.0 - t * 0.9, uSeed)) - 0.5) * 0.32 * uv.y;
  float x = (uv.x - 0.5 + wob) * 2.6;
  float n = fbm(vec2(uv.x * 4.0 + uSeed * 3.0, uv.y * 3.2 - t * 2.1));
  float n2 = fbm(vec2(uv.x * 9.0 - uSeed, uv.y * 7.0 - t * 3.4));
  // silhouette de flamme : large en bas, pointue en haut
  float body = 1.0 - smoothstep(0.0, 1.0, abs(x) / mix(0.95, 0.04, pow(uv.y, 0.65)));
  float f = body * (1.05 - uv.y * 0.95) - n * 0.62 * (0.3 + uv.y) - n2 * 0.22 * uv.y;
  f *= smoothstep(0.0, 0.08, uv.y);
  float i = clamp(f * 1.7, 0.0, 1.0);
  vec3 c = mix(vec3(0.55, 0.06, 0.01), vec3(1.0, 0.36, 0.04), smoothstep(0.0, 0.35, i));
  c = mix(c, vec3(1.0, 0.62, 0.16), smoothstep(0.4, 0.8, i));
  c = mix(c, vec3(1.0, 0.88, 0.55), smoothstep(0.88, 1.0, i));
  float a = smoothstep(0.06, 0.5, i);
  gl_FragColor = vec4(c * (0.5 + i * 0.6) * uGain * a, a);
}`;
const EMBER_FS = `
uniform float uTime; varying vec2 vUv;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
void main(){
  vec2 p = vUv - 0.5; float d = length(p * vec2(1.0, 2.2));
  float n = noise(vUv * 26.0 + vec2(uTime * 0.3, -uTime * 0.2)) * 0.6 + noise(vUv * 60.0 - uTime * 0.5) * 0.4;
  float g = smoothstep(0.5, 0.05, d) * (0.45 + n * 0.9);
  vec3 c = mix(vec3(0.4, 0.04, 0.0), vec3(1.0, 0.42, 0.06), g); c = mix(c, vec3(1.0, 0.8, 0.4), smoothstep(0.75, 1.1, g));
  gl_FragColor = vec4(c * g * 1.1, smoothstep(0.0, 0.25, g));
}`;

const CANCEL = {};
// construction par petites étapes (la page ne se fige pas) ; opts.onProgress(0..1), opts.cancelled() pour abandonner
async function mount(container, opts) {
  opts = opts || {};
  const step = async (p) => { opts.onProgress && opts.onProgress(p); await new Promise((r) => setTimeout(r, 16)); if (opts.cancelled && opts.cancelled()) throw CANCEL; };
  const q = opts.quality || 'medium', hi = q === 'high' || q === 'ultra';
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: 'high-performance' }); } catch (e) { return null; }
  if (!renderer.getContext()) return null;
  seed = 7;
  const dpr = Math.max(1, window.devicePixelRatio || 1);
  // résolution : nette en Ultra/Haute (jusqu'à 2x / 1,5x), elle redescend seule si l'ordinateur peine
  let pr = q === 'ultra' ? Math.min(dpr, 2) : hi ? Math.min(dpr, 1.5) : 1; renderer.setPixelRatio(pr);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true; renderer.shadowMap.type = hi ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
  const cv = renderer.domElement; Object.assign(cv.style, { position: 'absolute', inset: '0', width: '100%', height: '100%', display: 'block', opacity: '0', transition: 'opacity 1.2s ease' });
  container.appendChild(cv);
  try {
  await step(0.45);

  const scene = new THREE.Scene(); scene.background = new THREE.Color('#0d0507'); scene.fog = new THREE.Fog('#0d0507', 9, 18);
  await step(0.48);
  const pmrem = new THREE.PMREMGenerator(renderer); const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = env; scene.environmentIntensity = 0.12;
  const camera = new THREE.PerspectiveCamera(48, 16 / 9, 0.1, 60);
  const disposables = [pmrem, env];
  const keep = (x) => { disposables.push(x); return x; };
  const add = (m, cast, recv) => { m.castShadow = !!cast; m.receiveShadow = recv !== false; scene.add(m); return m; };
  const mat = (o) => keep(new THREE.MeshStandardMaterial(o));

  await step(0.52);
  // ---------- la pièce ----------
  const floorMat = mat({ map: keep(woodTex([5, 5])), roughness: 0.55, metalness: 0, envMapIntensity: 0.25 });
  const floor = add(new THREE.Mesh(keep(new THREE.PlaneGeometry(14, 12)), floorMat)); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 1.5);
  const wpMat = mat({ map: keep(wallpaperTex()), roughness: 0.9, envMapIntensity: 0.1, shadowSide: THREE.DoubleSide });
  // mur du fond avec la fenêtre (trou rectangulaire)
  const wallShape = new THREE.Shape(); wallShape.moveTo(-7, 0); wallShape.lineTo(7, 0); wallShape.lineTo(7, 4); wallShape.lineTo(-7, 4); wallShape.lineTo(-7, 0);
  const hole = new THREE.Path(); hole.moveTo(-4.4, 1.0); hole.lineTo(-2.6, 1.0); hole.lineTo(-2.6, 3.0); hole.lineTo(-4.4, 3.0); hole.lineTo(-4.4, 1.0); wallShape.holes.push(hole);
  const wallGeo = keep(new THREE.ShapeGeometry(wallShape)); { const uv = wallGeo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + 7) / 14 * 1, uv.getY(i) / 4); }
  const back = add(new THREE.Mesh(wallGeo, wpMat), true); back.position.z = -3;
  for (const sx of [-7, 7]) { const w = add(new THREE.Mesh(keep(new THREE.PlaneGeometry(10, 4)), wpMat), true); w.position.set(sx, 2, 2); w.rotation.y = sx < 0 ? Math.PI / 2 : -Math.PI / 2; }
  const ceil = add(new THREE.Mesh(keep(new THREE.PlaneGeometry(14, 10)), mat({ color: '#2a1a14', roughness: 1 }))); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 4, 2);
  // lambris en bois en bas des murs + plinthe
  const panelMat = mat({ map: keep(woodTex([3, 1])), color: '#8a6a52', roughness: 0.6, envMapIntensity: 0.3 });
  const wain = add(new THREE.Mesh(keep(new THREE.BoxGeometry(14, 1.0, 0.06)), panelMat)); wain.position.set(0, 0.5, -2.97);
  const rail = add(new THREE.Mesh(keep(new THREE.BoxGeometry(14, 0.06, 0.1)), mat({ color: '#4a2a18', roughness: 0.5 }))); rail.position.set(0, 1.02, -2.94);
  for (let x = -6.6; x < 7; x += 1.1) { if (x > -1.7 && x < 1.7) continue; const fr = add(new THREE.Mesh(keep(new THREE.BoxGeometry(0.86, 0.6, 0.02)), mat({ color: '#5a3622', roughness: 0.5 }))); fr.position.set(x, 0.5, -2.93); }

  await step(0.56);
  // ---------- fenêtre : nuit et neige qui tombe dehors ----------
  const night = add(new THREE.Mesh(keep(new THREE.PlaneGeometry(4.2, 3.2)), keep(new THREE.MeshBasicMaterial({ map: keep(nightTex()), fog: false })))); night.position.set(-3.5, 2.0, -3.9);
  const dayMat = keep(new THREE.MeshBasicMaterial({ map: keep(dayTex()), color: '#a9b4c0', fog: false, transparent: true, opacity: 0 }));
  const dayPane = new THREE.Mesh(keep(new THREE.PlaneGeometry(4.2, 3.2)), dayMat); dayPane.position.set(-3.5, 2.0, -3.89); scene.add(dayPane);
  // lumière du jour qui entre par la fenêtre (avec ombres) et rayon de soleil poudré
  const sun = new THREE.DirectionalLight('#ffc27a', 0); sun.position.set(-5.2, 5.2, -8); sun.target.position.set(-2.2, 0, 0.2); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 22 }); sun.shadow.bias = -0.0015; sun.shadow.normalBias = 0.02; sun.shadow.radius = 5; scene.add(sun, sun.target);
  const sdN = 70, sdGeo = keep(new THREE.BufferGeometry()), sdPos = new Float32Array(sdN * 3);
  for (let i = 0; i < sdN; i++) { const u = rnd(); sdPos[i * 3] = -3.5 + u * 1.7 + rr(-0.5, 0.5); sdPos[i * 3 + 1] = 2.1 - u * 1.9 + rr(-0.4, 0.4); sdPos[i * 3 + 2] = -2.9 + u * 2.6 + rr(-0.3, 0.3); }
  sdGeo.setAttribute('position', new THREE.BufferAttribute(sdPos, 3));
  const sunDust = new THREE.Points(sdGeo, keep(new THREE.PointsMaterial({ color: '#ffe6bf', size: 0.018, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }))); scene.add(sunDust);
  const frameMat = mat({ color: '#d8ccb8', roughness: 0.6, envMapIntensity: 0.2 });
  [[-3.5, 1.0, 1.95, 0.1], [-3.5, 3.0, 1.95, 0.1], [-4.43, 2.0, 0.1, 2.1], [-2.57, 2.0, 0.1, 2.1], [-3.5, 2.0, 0.05, 2.0], [-3.5, 2.1, 1.8, 0.05]].forEach(([x, y, w, h]) => { const b = add(new THREE.Mesh(keep(new THREE.BoxGeometry(w, h, 0.14)), frameMat), true); b.position.set(x, y, -2.95); });
  const sill = add(new THREE.Mesh(keep(new THREE.BoxGeometry(2.3, 0.08, 0.32)), frameMat), true); sill.position.set(-3.5, 0.95, -2.85);
  const snowN = 260, snowGeo = keep(new THREE.BufferGeometry()), snowPos = new Float32Array(snowN * 3), snowSpd = new Float32Array(snowN);
  for (let i = 0; i < snowN; i++) { snowPos[i * 3] = rr(-4.5, -2.5); snowPos[i * 3 + 1] = rr(0.9, 3.1); snowPos[i * 3 + 2] = rr(-3.85, -3.1); snowSpd[i] = rr(0.15, 0.4); }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snow = new THREE.Points(snowGeo, keep(new THREE.PointsMaterial({ color: '#ffffff', size: 0.025, transparent: true, opacity: 0.9, depthWrite: false, fog: false }))); scene.add(snow);
  // rideaux écossais avec des plis
  const curtainGeo = keep(new THREE.PlaneGeometry(0.75, 3.1, 24, 1)); { const p = curtainGeo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 26) * 0.05); curtainGeo.computeVertexNormals(); }
  const curtainMat = mat({ map: keep(tartanTex()), roughness: 0.95, side: THREE.DoubleSide });
  for (const x of [-4.75, -2.25]) { const c = add(new THREE.Mesh(curtainGeo, curtainMat), true); c.position.set(x, 1.8, -2.85); }
  const rod = add(new THREE.Mesh(keep(new THREE.CylinderGeometry(0.025, 0.025, 2.9, 12)), mat({ color: '#c9963c', metalness: 1, roughness: 0.3 }))); rod.rotation.z = Math.PI / 2; rod.position.set(-3.5, 3.38, -2.82);

  await step(0.6);
  // ---------- la cheminée ----------
  const st = stoneTex();
  const stoneMat = mat({ map: keep(st.map), bumpMap: keep(st.bump), bumpScale: 2.5, roughness: 0.85, envMapIntensity: 0.2 });
  const surround = new THREE.Shape(); surround.moveTo(-1.45, 0); surround.lineTo(1.45, 0); surround.lineTo(1.45, 2.2); surround.lineTo(-1.45, 2.2); surround.lineTo(-1.45, 0);
  const op = new THREE.Path(); op.moveTo(-0.72, 0); op.lineTo(0.72, 0); op.lineTo(0.72, 0.95); op.absarc(0, 0.95, 0.72, 0, Math.PI, false); op.lineTo(-0.72, 0); surround.holes.push(op);
  const surGeo = keep(new THREE.ExtrudeGeometry(surround, { depth: 0.55, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2, curveSegments: 24 }));
  { const uv = surGeo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2.9, uv.getY(i) / 2.2); }
  const sur = add(new THREE.Mesh(surGeo, stoneMat), true); sur.position.set(0, 0, -2.95);
  // intérieur du foyer (briques noircies)
  const brickMat = mat({ map: keep(brickTex()), roughness: 1, envMapIntensity: 0 });
  const fb = add(new THREE.Mesh(keep(new THREE.BoxGeometry(1.46, 1.7, 0.7)), [brickMat, brickMat, brickMat, brickMat, keep(new THREE.MeshBasicMaterial({ visible: false })), brickMat].map((m) => { m.side = THREE.BackSide; return m; })));
  fb.position.set(0, 0.85, -2.55); fb.material.forEach((m) => { m.side = THREE.BackSide; });
  // tablette du manteau et âtre
  const mantelMat = mat({ map: keep(woodTex([1, 0.2])), color: '#a0704a', roughness: 0.45, envMapIntensity: 0.4 });
  const mantel = add(new THREE.Mesh(keep(new RoundedBoxGeometry(3.3, 0.14, 0.62, 3, 0.03)), mantelMat), true); mantel.position.set(0, 2.27, -2.62);
  const corbel = keep(new THREE.BoxGeometry(0.16, 0.22, 0.4)); for (const x of [-1.3, 1.3]) { const c = add(new THREE.Mesh(corbel, mantelMat), true); c.position.set(x, 2.1, -2.55); }
  const hearth = add(new THREE.Mesh(keep(new RoundedBoxGeometry(3.4, 0.1, 0.9, 2, 0.02)), stoneMat)); hearth.position.set(0, 0.05, -2.15);

  await step(0.64);
  // ---------- bûches, braises, flammes ----------
  const barkMat = mat({ map: keep(barkTex()), roughness: 0.95, envMapIntensity: 0 });
  const endMat = mat({ color: '#b07a4a', roughness: 0.9, emissive: '#ff4a10', emissiveIntensity: 0.25 });
  const logGeo = keep(new THREE.CylinderGeometry(0.085, 0.095, 0.95, 18));
  [[0.02, 0.12, -2.55, 0.25, 0.08], [0, 0.12, -2.38, -0.2, -0.06], [0.05, 0.27, -2.47, 0.04, 0.15]].forEach(([x, y, z, ry, rz]) => { const l = add(new THREE.Mesh(logGeo, [barkMat, endMat, endMat]), true); l.rotation.set(0, ry, Math.PI / 2 + rz); l.position.set(x, y, z); });
  const emberMat = keep(new THREE.ShaderMaterial({ uniforms: { uTime: { value: 0 } }, vertexShader: FIRE_VS, fragmentShader: EMBER_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  const embers = new THREE.Mesh(keep(new THREE.PlaneGeometry(1.3, 0.7)), emberMat); embers.rotation.x = -Math.PI / 2; embers.position.set(0, 0.06, -2.45); scene.add(embers);
  const flames = [];
  [[0, 0.85, 1.35, 0.1, 0.9], [-0.22, 0.6, 1.05, 0.6, 0.8], [0.24, 0.6, 1.1, 1.3, 0.8], [-0.05, 0.5, 0.8, 2.1, 0.85], [0.34, 0.4, 0.62, 3.7, 0.65], [-0.36, 0.4, 0.6, 4.4, 0.65]].forEach(([x, w, h, sd, gain], i) => {
    const m = keep(new THREE.ShaderMaterial({ uniforms: { uTime: { value: 0 }, uSeed: { value: sd }, uGain: { value: gain } }, vertexShader: FIRE_VS, fragmentShader: FIRE_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    for (const ry of [0, Math.PI / 2.6]) { if (i > 0 && ry) continue; const f = new THREE.Mesh(keep(new THREE.PlaneGeometry(w, h)), m); f.position.set(x, 0.16 + h / 2, -2.46 + (i % 3) * 0.04); f.rotation.y = ry; scene.add(f); }
    flames.push(m);
  });
  // étincelles qui montent
  const spN = 70, spGeo = keep(new THREE.BufferGeometry()), spPos = new Float32Array(spN * 3), spV = [];
  const resetSpark = (i) => { spPos[i * 3] = rr(-0.35, 0.35); spPos[i * 3 + 1] = rr(0.2, 0.5); spPos[i * 3 + 2] = rr(-2.6, -2.3); spV[i] = [rr(-0.1, 0.1), rr(0.4, 0.9), rr(0.6, 1.6)]; };
  for (let i = 0; i < spN; i++) { resetSpark(i); spPos[i * 3 + 1] = rr(0.2, 1.6); }
  spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
  const sparkTex = keep(canvasTex(32, 32, (g) => { const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,240,180,1)'); gr.addColorStop(0.3, 'rgba(255,150,40,.8)'); gr.addColorStop(1, 'rgba(255,80,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); }));
  const sparks = new THREE.Points(spGeo, keep(new THREE.PointsMaterial({ map: sparkTex, size: 0.045, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: '#ffb060' }))); scene.add(sparks);
  // lumière du feu (vacille) : éclaire et projette les ombres de toute la pièce
  const fire = new THREE.PointLight('#ff8a3c', 9, 0, 1.6); fire.position.set(0, 0.55, -2.15); fire.castShadow = true;
  fire.shadow.mapSize.set(512, 512); fire.shadow.bias = -0.004; fire.shadow.radius = 6; scene.add(fire);
  const fire2 = new THREE.PointLight('#ff5a1a', 2.5, 4, 2); fire2.position.set(0, 0.35, -2.5); scene.add(fire2);
  const hemi = new THREE.HemisphereLight('#3a2a40', '#1a0c08', 0.12); scene.add(hemi);
  const moon = new THREE.DirectionalLight('#7a9ad8', 0.35); moon.position.set(-3.5, 3, -6); moon.target.position.set(-2, 0, 0); scene.add(moon, moon.target);

  await step(0.67);
  // ---------- décorations du manteau : guirlande, lumières, chaussettes, objets ----------
  const garland = new THREE.CatmullRomCurve3([-1.6, -1.07, -0.53, 0, 0.53, 1.07, 1.6].map((x, i) => new THREE.Vector3(x, 2.17 - (i % 2 ? 0.2 : 0), -2.32)));
  const tufts = new THREE.InstancedMesh(keep(new THREE.IcosahedronGeometry(0.06, 0)), mat({ color: '#1f4a2c', roughness: 0.9, flatShading: true }), 320);
  const dm = new THREE.Object3D();
  for (let i = 0; i < 320; i++) { const p = garland.getPoint(i / 319); dm.position.set(p.x + rr(-0.05, 0.05), p.y + rr(-0.05, 0.05), p.z + rr(-0.05, 0.05)); dm.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); const s = rr(0.6, 1.3); dm.scale.set(s, s * 1.4, s); dm.updateMatrix(); tufts.setMatrixAt(i, dm.matrix); tufts.setColorAt(i, new THREE.Color().setHSL(rr(0.32, 0.38), 0.5, rr(0.12, 0.24))); }
  tufts.castShadow = true; scene.add(tufts);
  const bulbCols = ['#ff4a4a', '#ffd166', '#5ee38a', '#5aa9ff', '#ff8ad8', '#ffb347'];
  const bulbGeo = keep(new THREE.SphereGeometry(0.022, 10, 8));
  const twinkle = [];
  const addBulb = (pos, i) => { const c = new THREE.Color(bulbCols[i % bulbCols.length]); const m = keep(new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 3, roughness: 0.3 })); const b = new THREE.Mesh(bulbGeo, m); b.position.copy(pos); scene.add(b); twinkle.push([m, rr(1.5, 4), rnd() * 6]); };
  for (let i = 0; i < 22; i++) addBulb(garland.getPoint((i + 0.5) / 22).add(new THREE.Vector3(0, -0.04, 0.06)), i);
  const ballMat = (c) => keep(new THREE.MeshPhysicalMaterial({ color: c, metalness: 0.9, roughness: 0.18, clearcoat: 1, envMapIntensity: 1.2 }));
  for (let i = 0; i < 7; i++) { const b = add(new THREE.Mesh(keep(new THREE.SphereGeometry(0.045, 20, 16)), ballMat(['#b0122a', '#c9963c', '#b0122a', '#c9963c', '#1f6a3e', '#b0122a', '#c9963c'][i])), true); const p = garland.getPoint(i / 6); b.position.set(p.x, p.y - 0.1, p.z + 0.04); }
  // chaussettes (forme extrudée) avec revers blanc, qui se balancent doucement
  const sockShape = new THREE.Shape(); sockShape.moveTo(-0.1, 0); sockShape.lineTo(0.1, 0); sockShape.lineTo(0.1, -0.34); sockShape.quadraticCurveTo(0.1, -0.4, 0.17, -0.44); sockShape.quadraticCurveTo(0.26, -0.5, 0.22, -0.56); sockShape.quadraticCurveTo(0.18, -0.62, 0.06, -0.58); sockShape.lineTo(-0.06, -0.53); sockShape.quadraticCurveTo(-0.12, -0.5, -0.1, -0.4); sockShape.lineTo(-0.1, 0);
  const sockGeo = keep(new THREE.ExtrudeGeometry(sockShape, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3 }));
  const cuffGeo = keep(new RoundedBoxGeometry(0.25, 0.1, 0.12, 2, 0.04));
  const socks = [];
  [[-0.95, '#a3142a'], [-0.32, '#1f6a3e'], [0.32, '#c9963c'], [0.95, '#a3142a']].forEach(([x, c], i) => {
    const g = new THREE.Group(); g.position.set(x, 2.15, -2.28);
    const s = new THREE.Mesh(sockGeo, keep(new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.9, sheen: 1, sheenColor: new THREE.Color(c).multiplyScalar(1.6), sheenRoughness: 0.5 }))); s.position.set(0, -0.06, -0.035); s.castShadow = true; g.add(s);
    const cf = new THREE.Mesh(cuffGeo, mat({ color: '#f4efe6', roughness: 1 })); cf.position.set(0, -0.08, 0); cf.castShadow = true; g.add(cf);
    if (i % 2) g.scale.x = -1; scene.add(g); socks.push(g);
  });
  // horloge ancienne, bougies, boule à neige sur la tablette
  const candle = (x, h) => { const c = add(new THREE.Mesh(keep(new THREE.CylinderGeometry(0.035, 0.035, h, 14)), mat({ color: '#f2ece0', roughness: 0.7 })), true); c.position.set(x, 2.34 + h / 2, -2.65); const fl = new THREE.Mesh(keep(new THREE.SphereGeometry(0.018, 8, 8)), keep(new THREE.MeshBasicMaterial({ color: '#ffd27a' }))); fl.scale.y = 1.8; fl.position.set(x, 2.34 + h + 0.03, -2.65); scene.add(fl); twinkle.push([null, 0, 0, fl]); return fl; };
  candle(-1.25, 0.26); candle(-1.12, 0.18); candle(1.15, 0.22);
  const candleLight = new THREE.PointLight('#ffb35a', 0.6, 2.5, 2); candleLight.position.set(-1.2, 2.7, -2.5); scene.add(candleLight);
  const globe = new THREE.Mesh(keep(new THREE.SphereGeometry(0.11, 32, 24)), keep(new THREE.MeshPhysicalMaterial({ color: '#ffffff', transmission: 1, roughness: 0.05, thickness: 0.2, ior: 1.3, transparent: true, opacity: 0.6 }))); globe.position.set(0.7, 2.45, -2.6); scene.add(globe);
  const gbase = add(new THREE.Mesh(keep(new THREE.CylinderGeometry(0.1, 0.12, 0.07, 24)), mat({ color: '#5a3622', roughness: 0.4 })), true); gbase.position.set(0.7, 2.37, -2.6);
  const gtree = new THREE.Mesh(keep(new THREE.ConeGeometry(0.04, 0.1, 8)), mat({ color: '#1f6a3e' })); gtree.position.set(0.7, 2.44, -2.6); scene.add(gtree);

  await step(0.7);
  // ---------- le sapin ----------
  const TX = 3.1, TZ = -1.7, TH = 2.55;
  const trunk = add(new THREE.Mesh(keep(new THREE.CylinderGeometry(0.07, 0.09, 0.5, 12)), barkMat), true); trunk.position.set(TX, 0.4, TZ);
  const pot = add(new THREE.Mesh(keep(new THREE.CylinderGeometry(0.32, 0.26, 0.36, 24)), mat({ color: '#8a1a22', roughness: 0.5, metalness: 0.1 })), true); pot.position.set(TX, 0.18, TZ);
  const potBand = add(new THREE.Mesh(keep(new THREE.CylinderGeometry(0.325, 0.32, 0.05, 24)), mat({ color: '#c9963c', metalness: 1, roughness: 0.3 }))); potBand.position.set(TX, 0.3, TZ);
  const core = add(new THREE.Mesh(keep(new THREE.ConeGeometry(0.68, TH - 0.4, 24)), mat({ map: keep(needleTex()), color: '#183a24', roughness: 1 })), true); core.position.set(TX, 0.45 + (TH - 0.4) / 2, TZ);
  // centaines de petites branches qui partent du tronc vers l'extérieur et un peu vers le bas
  const brN = 650, branches = new THREE.InstancedMesh(keep(new THREE.ConeGeometry(0.05, 0.36, 5)), mat({ map: keep(needleTex()), roughness: 0.95, flatShading: true }), brN);
  for (let i = 0; i < brN; i++) {
    const u = Math.pow(rnd(), 0.75), y = 0.5 + u * (TH - 0.5), R = 0.78 * (1 - (y - 0.5) / (TH - 0.35)) + 0.04, a = rnd() * Math.PI * 2, rad = R * rr(0.75, 1.02);
    dm.position.set(TX + Math.cos(a) * rad, y, TZ + Math.sin(a) * rad);
    dm.lookAt(TX + Math.cos(a) * (rad + 1), y - 0.35, TZ + Math.sin(a) * (rad + 1)); dm.rotateX(Math.PI / 2);
    const s = rr(0.7, 1.3) * (0.6 + R); dm.scale.set(s, s, s); dm.updateMatrix(); branches.setMatrixAt(i, dm.matrix);
    branches.setColorAt(i, new THREE.Color().setHSL(rr(0.3, 0.38), rr(0.35, 0.55), rr(0.1, 0.26)));
  }
  branches.castShadow = true; branches.receiveShadow = true; scene.add(branches);
  const treeR = (y) => 0.78 * (1 - (y - 0.5) / (TH - 0.35)) + 0.06;
  // boules
  const orn = ['#b0122a', '#c9963c', '#1e5aa8', '#e8e2d8', '#7a2a9a', '#c94a1a'];
  for (let i = 0; i < 46; i++) { const y = rr(0.65, TH - 0.25), a = rnd() * Math.PI * 2, R = treeR(y) * 0.98, rad = rr(0.035, 0.06); const b = add(new THREE.Mesh(keep(new THREE.SphereGeometry(rad, 20, 14)), ballMat(orn[i % orn.length])), true); b.position.set(TX + Math.cos(a) * R, y - 0.02, TZ + Math.sin(a) * R); }
  // guirlande lumineuse en spirale
  for (let i = 0; i < 90; i++) { const u = i / 90, y = 0.6 + u * (TH - 0.75), a = u * Math.PI * 2 * 6.5; addBulb(new THREE.Vector3(TX + Math.cos(a) * treeR(y), y, TZ + Math.sin(a) * treeR(y)), i); }
  // ruban doré en spirale
  const ribbonPts = []; for (let i = 0; i <= 160; i++) { const u = i / 160, y = 0.7 + u * (TH - 0.9), a = u * Math.PI * 2 * 3.2 + 1; ribbonPts.push(new THREE.Vector3(TX + Math.cos(a) * (treeR(y) + 0.01), y, TZ + Math.sin(a) * (treeR(y) + 0.01))); }
  add(new THREE.Mesh(keep(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ribbonPts), 300, 0.012, 6)), mat({ color: '#d9a441', metalness: 1, roughness: 0.25 })), true);
  // flocon doré au sommet (pas d'étoile)
  const flake = new THREE.Group(); flake.position.set(TX, TH + 0.12, TZ);
  const gold = keep(new THREE.MeshStandardMaterial({ color: '#ffd27a', metalness: 1, roughness: 0.2, emissive: '#ffb347', emissiveIntensity: 1.6 }));
  for (let k = 0; k < 3; k++) { const b = new THREE.Mesh(keep(new THREE.BoxGeometry(0.3, 0.025, 0.025)), gold); b.rotation.z = k * Math.PI / 3; flake.add(b); for (const sx of [-1, 1]) { const tip = new THREE.Mesh(keep(new THREE.BoxGeometry(0.07, 0.018, 0.018)), gold); const a = k * Math.PI / 3; tip.position.set(Math.cos(a) * 0.1 * sx, Math.sin(a) * 0.1 * sx, 0); tip.rotation.z = a + Math.PI / 2; flake.add(tip); } }
  scene.add(flake);
  const treeLight = new THREE.PointLight('#ffd9a0', 1.2, 3.5, 2); treeLight.position.set(TX - 0.5, 1.5, TZ + 0.6); scene.add(treeLight);
  // cadeaux
  [[TX - 0.7, TZ + 0.5, 0.42, 0.3, 0.34, '#a3142a', '#f2d27a', 0.3], [TX - 0.25, TZ + 0.75, 0.3, 0.22, 0.3, '#1e5aa8', '#f4efe6', -0.4], [TX + 0.45, TZ + 0.55, 0.5, 0.36, 0.4, '#1f6a3e', '#e8c25a', 0.15], [TX + 0.05, TZ + 0.45, 0.26, 0.42, 0.26, '#7a2a9a', '#ffd27a', 0.6], [TX - 0.95, TZ + 0.95, 0.28, 0.18, 0.28, '#c9963c', '#a3142a', -0.2]].forEach(([x, z, w, h, d, c, rb, ry]) => {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
    const box = new THREE.Mesh(keep(new RoundedBoxGeometry(w, h, d, 2, 0.012)), keep(new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: 0.05 }))); box.position.y = h / 2; box.castShadow = box.receiveShadow = true; g.add(box);
    const rm = keep(new THREE.MeshStandardMaterial({ color: rb, roughness: 0.3, metalness: 0.4 }));
    const r1 = new THREE.Mesh(keep(new THREE.BoxGeometry(w + 0.006, h + 0.006, 0.05)), rm); r1.position.y = h / 2; g.add(r1);
    const r2 = new THREE.Mesh(keep(new THREE.BoxGeometry(0.05, h + 0.006, d + 0.006)), rm); r2.position.y = h / 2; g.add(r2);
    for (const s of [-1, 1]) { const bow = new THREE.Mesh(keep(new THREE.TorusGeometry(0.045, 0.014, 8, 16)), rm); bow.position.set(s * 0.04, h + 0.035, 0); bow.rotation.set(0, Math.PI / 2, s * 0.5); g.add(bow); }
    scene.add(g);
  });

  await step(0.74);
  // ---------- fauteuil en velours, tourné vers le feu ----------
  const velvet = keep(new THREE.MeshPhysicalMaterial({ color: '#1f5a3a', roughness: 0.85, sheen: 1, sheenColor: new THREE.Color('#6fbf8a'), sheenRoughness: 0.4 }));
  const chair = new THREE.Group(); chair.position.set(-2.55, 0, -0.85); chair.rotation.y = 0.75;
  const rb = (w, h, d, x, y, z, m, r) => { const b = new THREE.Mesh(keep(new RoundedBoxGeometry(w, h, d, 3, r || 0.06)), m || velvet); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; chair.add(b); return b; };
  rb(1.0, 0.36, 0.9, 0, 0.32, 0); rb(0.86, 0.16, 0.74, 0, 0.56, 0.06, null, 0.07); rb(1.0, 0.95, 0.2, 0, 0.95, -0.36, null, 0.09);
  for (const sx of [-0.47, 0.47]) { rb(0.18, 0.42, 0.86, sx, 0.62, 0.02, null, 0.07); const roll = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.11, 0.11, 0.86, 20)), velvet); roll.rotation.x = Math.PI / 2; roll.position.set(sx, 0.84, 0.02); roll.castShadow = true; chair.add(roll); }
  for (const [x, z] of [[-0.42, -0.36], [0.42, -0.36], [-0.42, 0.38], [0.42, 0.38]]) { const leg = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.035, 0.025, 0.16, 10)), mantelMat); leg.position.set(x, 0.08, z); chair.add(leg); }
  for (let k = 0; k < 6; k++) { const btn = new THREE.Mesh(keep(new THREE.SphereGeometry(0.018, 8, 6)), mat({ color: '#123a24', roughness: 0.6 })); btn.position.set(-0.3 + (k % 3) * 0.3, 0.88 + Math.floor(k / 3) * 0.28, -0.25); chair.add(btn); }
  const cushion = new THREE.Mesh(keep(new RoundedBoxGeometry(0.36, 0.34, 0.12, 3, 0.05)), mat({ map: keep(tartanTex()), roughness: 0.9 })); cushion.position.set(-0.2, 0.82, -0.2); cushion.rotation.set(-0.25, 0.2, 0.25); cushion.castShadow = true; chair.add(cushion);
  // plaid drapé sur l'accoudoir droit : posé sur l'assise, passe par-dessus le boudin, retombe à l'extérieur
  const prof = [[0.24, 0.655], [0.31, 0.67], [0.335, 0.76], [0.335, 0.84], [0.37, 0.935], [0.47, 0.98], [0.57, 0.935], [0.605, 0.84], [0.6, 0.66], [0.595, 0.48], [0.59, 0.33]];
  const plen = [0]; for (let k = 1; k < prof.length; k++) plen.push(plen[k - 1] + Math.hypot(prof[k][0] - prof[k - 1][0], prof[k][1] - prof[k - 1][1]));
  const at = (d) => { for (let k = 1; k < prof.length; k++) if (d <= plen[k]) { const u = (d - plen[k - 1]) / (plen[k] - plen[k - 1]); return [prof[k - 1][0] + (prof[k][0] - prof[k - 1][0]) * u, prof[k - 1][1] + (prof[k][1] - prof[k - 1][1]) * u, k]; } const e = prof[prof.length - 1]; return [e[0], e[1], prof.length - 1]; };
  const TL = plen[plen.length - 1], throwGeo = keep(new THREE.PlaneGeometry(0.52, TL, 14, 40));
  { const p = throwGeo.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getX(i), d = (TL / 2 - p.getY(i)); const [x, y] = at(d); const hang = Math.max(0, d - plen[6]) / (TL - plen[6]); p.setXYZ(i, x + 0.012 + Math.sin(z * 30 + 1) * 0.012 * hang, y, z * (1 + hang * 0.12) + 0.05 + Math.sin(d * 9) * 0.008); } throwGeo.computeVertexNormals(); }
  const throwB = new THREE.Mesh(throwGeo, mat({ map: keep(canvasTex(64, 64, (g) => { g.fillStyle = '#efe3cf'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#b8312b'; g.fillRect(0, 10, 64, 6); g.fillRect(0, 40, 64, 4); g.fillRect(20, 0, 4, 64); }, [2, 3])), roughness: 1, side: THREE.DoubleSide }));
  throwB.castShadow = true; throwB.receiveShadow = true; chair.add(throwB);
  // franges en bas
  const fringe = new THREE.Mesh(keep(new THREE.BoxGeometry(0.008, 0.04, 0.56)), mat({ color: '#e8dcc6', roughness: 1 })); fringe.position.set(0.595, 0.32, 0.05); chair.add(fringe);
  scene.add(chair);
  // petite table, chocolat chaud qui fume
  const table = new THREE.Group(); table.position.set(-1.55, 0, -1.65);
  const top = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.26, 0.26, 0.04, 32)), mantelMat); top.position.y = 0.62; top.castShadow = true; table.add(top);
  const tleg = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.03, 0.05, 0.6, 12)), mantelMat); tleg.position.y = 0.31; tleg.castShadow = true; table.add(tleg);
  const tfoot = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.16, 0.18, 0.03, 24)), mantelMat); tfoot.position.y = 0.015; table.add(tfoot);
  const mug = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.05, 0.045, 0.11, 24, 1, true)), mat({ color: '#f2ece2', roughness: 0.3, side: THREE.DoubleSide })); mug.position.set(0, 0.7, 0); mug.castShadow = true; table.add(mug);
  const choc = new THREE.Mesh(keep(new THREE.CircleGeometry(0.047, 24)), mat({ color: '#4a2412', roughness: 0.25 })); choc.rotation.x = -Math.PI / 2; choc.position.set(0, 0.74, 0); table.add(choc);
  const handle = new THREE.Mesh(keep(new THREE.TorusGeometry(0.03, 0.009, 8, 16, Math.PI)), mat({ color: '#f2ece2', roughness: 0.3 })); handle.rotation.z = -Math.PI / 2; handle.position.set(0.055, 0.7, 0); table.add(handle);
  scene.add(table);
  const steamTex = keep(canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }));
  const steam = []; for (let i = 0; i < 6; i++) { const sp = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: steamTex, transparent: true, depthWrite: false, opacity: 0 }))); sp.userData.k = i / 6; scene.add(sp); steam.push(sp); }

  await step(0.77);
  // ---------- tapis et chat endormi ----------
  const rug = add(new THREE.Mesh(keep(new THREE.CircleGeometry(1.45, 64)), mat({ map: keep(rugTex()), roughness: 1 }))); rug.rotation.x = -Math.PI / 2; rug.scale.set(1.25, 0.85, 1); rug.position.set(0, 0.006, -0.6);
  const fur = keep(new THREE.MeshPhysicalMaterial({ color: '#c8742e', roughness: 0.9, sheen: 1, sheenColor: new THREE.Color('#ffc58a'), sheenRoughness: 0.6 }));
  const cat = new THREE.Group(); cat.position.set(0.55, 0, -1.45); cat.rotation.y = -0.4;
  const body = new THREE.Mesh(keep(new THREE.SphereGeometry(0.2, 32, 20)), fur); body.scale.set(1.25, 0.55, 0.85); body.position.y = 0.11; body.castShadow = true; cat.add(body);
  const head = new THREE.Mesh(keep(new THREE.SphereGeometry(0.1, 24, 18)), fur); head.position.set(-0.24, 0.09, 0.06); head.scale.set(1, 0.85, 1); head.castShadow = true; cat.add(head);
  for (const z of [0.0, 0.12]) { const ear = new THREE.Mesh(keep(new THREE.ConeGeometry(0.035, 0.07, 4)), fur); ear.position.set(-0.26, 0.17, z); ear.rotation.z = 0.3; cat.add(ear); }
  const tail = new THREE.Mesh(keep(new THREE.TorusGeometry(0.2, 0.03, 10, 24, Math.PI * 0.9)), fur); tail.rotation.x = Math.PI / 2; tail.position.set(0.02, 0.04, 0.02); tail.castShadow = true; cat.add(tail);
  for (const [x, z] of [[-0.18, 0.13], [-0.1, 0.15]]) { const paw = new THREE.Mesh(keep(new THREE.SphereGeometry(0.04, 12, 10)), fur); paw.scale.set(1.4, 0.6, 0.9); paw.position.set(x, 0.03, z); cat.add(paw); }
  const muzzle = new THREE.Mesh(keep(new THREE.SphereGeometry(0.045, 12, 10)), mat({ color: '#f2dcc4', roughness: 1 })); muzzle.position.set(-0.32, 0.07, 0.06); muzzle.scale.set(0.8, 0.7, 1); cat.add(muzzle);
  scene.add(cat);

  // poussières dans la lumière du feu
  const dN = 90, dGeo = keep(new THREE.BufferGeometry()), dPos = new Float32Array(dN * 3);
  for (let i = 0; i < dN; i++) { dPos[i * 3] = rr(-2.5, 2.5); dPos[i * 3 + 1] = rr(0.2, 3); dPos[i * 3 + 2] = rr(-2.2, 1.5); }
  dGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  scene.add(new THREE.Points(dGeo, keep(new THREE.PointsMaterial({ map: sparkTex, color: '#ffcf9a', size: 0.02, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending }))));

  await step(0.8);
  // ---------- rendu avec halo lumineux (bloom) ----------
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), hi ? 0.8 : 0.65, 0.5, 0.9); composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const resize = () => {
    const w = container.clientWidth || 1, h = container.clientHeight || 1;
    renderer.setSize(w, h, false); composer.setSize(w, h); camera.aspect = w / h;
    // plus l'écran est étroit, plus on recule pour garder la cheminée et le sapin dans le cadre
    camera.fov = w / h < 1.5 ? 54 : 46; camera.updateProjectionMatrix();
  };
  resize();
  const ro = new ResizeObserver(resize); ro.observe(container);

  let camX = 0, camY = 0;
  let frames = 0, slowSum = 0, slowN = 0, degraded = false, lastDraw = 0;
  let t = 0, last = performance.now(), shown = false, alive = true, dayAt = 0, dayK = daylight(opts.sky), dk = dayK;
  const tmp = new THREE.Vector3();
  const loop = (now) => {
    if (!alive) return;
    const rate = typeof window.__fhRate === 'number' ? window.__fhRate : 1;
    if (shown && now - lastDraw < (rate < 1 ? 100 : 31)) return; // 30 i/s suffisent pour un feu ; 10 i/s derrière la page vierge (ralenti)
    const gap = now - (lastDraw || now); lastDraw = now;
    const dt = Math.min(0.05, (now - last) / 1000) * rate; last = now; t += dt;
    if (++frames % 15 === 0) renderer.shadowMap.needsUpdate = true;
    // ordinateur trop lent (moins de ~22 i/s en moyenne) : plus de halo, résolution réduite
    if (!degraded && frames > 20) { slowSum += gap; slowN++; if (slowN >= 60) { if (slowSum / slowN > 45) { degraded = true; pr = Math.max(0.6, pr * 0.7); renderer.setPixelRatio(pr); composer.setPixelRatio && composer.setPixelRatio(pr); resize(); } slowSum = 0; slowN = 0; } }
    if (rate === 0 && shown) return; // figé : on n'occupe plus la carte graphique
    // caméra : léger mouvement, comme quelqu'un assis dans le salon
    const aspect = camera.aspect, back = aspect < 1.5 ? 6.4 : 5.4;
    // Ultra : la caméra suit la souris (ou dérive seule sans souris), en douceur
    const mc = window.__fhCam; camX += (((mc && mc.x) || 0) - camX) * 0.08; camY += (((mc && mc.y) || 0) - camY) * 0.08;
    camera.position.set(Math.sin(t * 0.07) * 0.35 - camX * 0.55, 1.15 + Math.sin(t * 0.11) * 0.04 + camY * 0.22, back);
    camera.lookAt(0.15 - camX * 0.25, 1.72 - camY * 0.1, -2);
    // feu : flammes, braises, lumière qui vacille
    // jour / nuit (recalculé toutes les 30 s)
    if (now - (dayAt || 0) > 30000) { dayAt = now; dayK = daylight(opts.sky); }
    dk += (dayK - dk) * Math.min(1, dt * 0.5 + 0.02);
    dayMat.opacity = dk; sun.intensity = dk * 0.7; sunDust.material.opacity = dk * 0.7; for (let i = 0; i < sdN; i++) { sdPos[i * 3 + 1] += Math.sin(t * 0.4 + i) * 0.006 * dt; sdPos[i * 3] += Math.cos(t * 0.3 + i) * 0.006 * dt; } sdGeo.attributes.position.needsUpdate = true; moon.intensity = 0.35 * (1 - dk);
    hemi.intensity = 0.12 + dk * 0.55; hemi.color.setRGB(0.23 + dk * 0.45, 0.17 + dk * 0.5, 0.25 + dk * 0.55);
    renderer.toneMappingExposure = 0.95 + dk * 0.15;
    flames.forEach((m) => { m.uniforms.uTime.value = t; }); emberMat.uniforms.uTime.value = t;
    const flick = 0.82 + Math.sin(t * 7.1) * 0.06 + Math.sin(t * 13.7 + 1) * 0.05 + Math.sin(t * 23.3) * 0.04 + (Math.sin(t * 2.3) * 0.5 + 0.5) * 0.08;
    fire.intensity = 9 * flick; fire2.intensity = 2.5 * (0.7 + flick * 0.4); 
    candleLight.intensity = 0.55 + Math.sin(t * 9) * 0.05;
    // étincelles
    for (let i = 0; i < spN; i++) { const v = spV[i]; spPos[i * 3] += (v[0] + Math.sin(t * 5 + i) * 0.08) * dt; spPos[i * 3 + 1] += v[1] * dt; if (spPos[i * 3 + 1] > 0.3 + v[2]) resetSpark(i); }
    spGeo.attributes.position.needsUpdate = true;
    // neige dehors
    for (let i = 0; i < snowN; i++) { snowPos[i * 3 + 1] -= snowSpd[i] * dt; snowPos[i * 3] += Math.sin(t + i) * 0.02 * dt; if (snowPos[i * 3 + 1] < 0.9) snowPos[i * 3 + 1] = 3.1; }
    snowGeo.attributes.position.needsUpdate = true;
    // poussières
    for (let i = 0; i < dN; i++) { dPos[i * 3 + 1] += Math.sin(t * 0.3 + i) * 0.01 * dt; dPos[i * 3] += Math.cos(t * 0.2 + i * 1.7) * 0.012 * dt; }
    dGeo.attributes.position.needsUpdate = true;
    // lumières qui scintillent, bougies
    twinkle.forEach(([m, sp, ph, fl]) => { if (m) m.emissiveIntensity = 1.6 + (Math.sin(t * sp + ph) * 0.5 + 0.5) * 2.6; else fl.scale.set(1, 1.6 + Math.sin(t * 11 + fl.position.x * 9) * 0.25, 1); });
    flake.rotation.y = Math.sin(t * 0.5) * 0.4;
    socks.forEach((g, i) => { g.rotation.z = Math.sin(t * (0.9 + i * 0.13) + i) * 0.025; });
    // chat qui respire
    const br = 1 + Math.sin(t * 1.6) * 0.035; body.scale.set(1.25, 0.55 * br, 0.85 * br);
    // vapeur du chocolat
    table.getWorldPosition(tmp);
    steam.forEach((sp) => { const k = (sp.userData.k + t * 0.18) % 1; sp.position.set(tmp.x + Math.sin(t * 1.5 + k * 9) * 0.03, 0.76 + k * 0.45, tmp.z); sp.scale.setScalar(0.06 + k * 0.16); sp.material.opacity = Math.sin(k * Math.PI) * 0.35; });
    if (degraded) renderer.render(scene, camera); else composer.render(dt);
    shown = true;
  };
  // préparer tous les effets (shaders) en arrière-plan, rendre une première image cachée, puis seulement le fondu
  await step(0.82);
  if (renderer.compileAsync) { try { await renderer.compileAsync(scene, camera); } catch (e) {} }
  await step(0.9);
  resize(); camera.position.set(0, 1.15, 5.4); camera.lookAt(0.15, 1.72, -2); composer.render(0.016);
  await step(0.97);
  composer.render(0.016);
  await step(1);
  last = performance.now();
  renderer.setAnimationLoop(loop);
  requestAnimationFrame(() => { cv.style.opacity = '1'; opts.onReady && opts.onReady(); });

  return {
    // image fixe de la scène (pour le fond de la page vierge)
    snapshot() { try { if (degraded) renderer.render(scene, camera); else composer.render(0); return cv.toDataURL('image/jpeg', 0.85); } catch (e) { return null; } },
    destroy() {
      alive = false; renderer.setAnimationLoop(null); ro.disconnect();
      scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach((x) => { for (const k in x) if (x[k] && x[k].isTexture) x[k].dispose(); x.dispose(); }); });
      disposables.forEach((d) => d && d.dispose && d.dispose());
      composer.dispose && composer.dispose(); renderer.dispose(); renderer.forceContextLoss && renderer.forceContextLoss(); cv.remove();
    },
  };
  } catch (e) {
    renderer.setAnimationLoop(null); renderer.dispose(); renderer.forceContextLoss && renderer.forceContextLoss(); cv.remove();
    if (e === CANCEL) return null; throw e;
  }
}

window.FHFire3D = { mount };
