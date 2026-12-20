// HINDSIGHT: the three-panel salon mirror. Bundled with three.js into assets/js/scene.js
// (npm run bundle). The page reads fully without this file; it only adds the 3D stage.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const CENTRE_W = 1.6;
const CENTRE_H = 2.2;
const WING_W = CENTRE_W / 2 - 0.08;
const FRAME = 0.07;
const DEPTH = 0.06;
const SHELF_Y = -CENTRE_H / 2 - 0.16;
const CHROME = 0xdfe3e8;
const ORCHID = new THREE.Color(0x9b3a84); // comb-edge glow, a lighter plum
const FOV = 35;
const TAN = Math.tan(THREE.MathUtils.degToRad(FOV / 2));

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- glass shader: cover-fit photo, mirror flip, comb-through wipe ---------- */
const glassVert = /* glsl */`
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const glassFrag = /* glsl */`
precision highp float;
varying vec2 vUv;
uniform sampler2D texA; uniform sampler2D texB;
uniform float aspA; uniform float aspB; uniform float panelAsp;
uniform float comb; uniform float flip; uniform float shift; uniform float zoom;
uniform float shade; uniform float time; uniform vec3 orchid;
float hash(float n){ return fract(sin(n*91.7)*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p); vec2 f=fract(p); f=f*f*(3.0-2.0*f);
  float a=hash(i.x+i.y*57.0), b=hash(i.x+1.0+i.y*57.0), c=hash(i.x+(i.y+1.0)*57.0), d=hash(i.x+1.0+(i.y+1.0)*57.0);
  return mix(mix(a,b,f.x),mix(c,d,f.x),f.y); }
vec2 cover(vec2 uv, float imgAsp){
  vec2 s = panelAsp > imgAsp ? vec2(1.0, imgAsp/panelAsp) : vec2(panelAsp/imgAsp, 1.0);
  vec2 c = (uv-0.5)*s/zoom + 0.5;
  c.x += shift * (1.0 - s.x);
  return c; }
void main(){
  vec2 uv = vUv; if (flip < 0.0) uv.x = 1.0 - uv.x;
  vec3 a = texture2D(texA, cover(uv, aspA)).rgb;
  vec3 b = texture2D(texB, cover(uv, aspB)).rgb;
  // comb-through: strands of hair-width columns, each with its own lag, sweep top to bottom
  float col = floor(vUv.x * 140.0);
  float lag = hash(col) * 0.16 + noise(vec2(vUv.x*18.0, 0.0)) * 0.12;
  float front = 1.0 - comb * 1.45 + lag;
  float m = smoothstep(front - 0.015, front + 0.015, vUv.y);
  vec3 colr = mix(a, b, m);
  float edge = (1.0 - smoothstep(0.0, 0.03, abs(vUv.y - front))) * step(0.001, comb) * step(comb, 0.999);
  colr = mix(colr, orchid * 1.3, edge * 0.85);
  // silvering: cool cast, soft vignette, a slow diagonal sheen
  colr = mix(colr, colr * vec3(0.94, 0.97, 1.02), 0.6);
  float vig = smoothstep(0.95, 0.35, length((vUv - 0.5) * vec2(1.0, 0.8)));
  colr *= mix(0.78, 1.0, vig) * shade;
  float sheen = smoothstep(0.08, 0.0, abs(vUv.x + vUv.y * 0.6 - 0.2 - fract(time*0.05)*2.0));
  colr += sheen * 0.06;
  gl_FragColor = vec4(colr, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function glassMaterial(flip, panelAsp) {
  return new THREE.ShaderMaterial({
    vertexShader: glassVert, fragmentShader: glassFrag,
    uniforms: {
      texA: { value: null }, texB: { value: null }, aspA: { value: 1 }, aspB: { value: 1 },
      panelAsp: { value: panelAsp }, comb: { value: 0 }, flip: { value: flip }, shift: { value: 0 },
      zoom: { value: 1 }, shade: { value: 1 }, time: { value: 0 }, orchid: { value: ORCHID.clone() },
    },
  });
}

/* ---------- geometry helpers ---------- */
function roundedRect(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
function frameGeometry(w, h) {
  const outer = roundedRect(w + FRAME * 2, h + FRAME * 2, 0.06);
  outer.holes.push(roundedRect(w, h, 0.02));
  const g = new THREE.ExtrudeGeometry(outer, { depth: DEPTH, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3, curveSegments: 10 });
  g.translate(0, 0, -DEPTH / 2);
  return g;
}

function chromeBackTexture(text) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 1408;
  const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 512, 0);
  grd.addColorStop(0, '#b9bec5'); grd.addColorStop(0.45, '#eef1f4'); grd.addColorStop(1, '#a9aeb6');
  g.fillStyle = grd; g.fillRect(0, 0, 512, 1408);
  for (let i = 0; i < 1400; i++) { // brushed lines
    g.strokeStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '60,66,74'},${Math.random() * 0.06})`;
    const y = Math.random() * 1408; g.beginPath(); g.moveTo(0, y); g.lineTo(512, y + (Math.random() - 0.5) * 4); g.stroke();
  }
  if (text) {
    g.save(); g.translate(256, 704); g.rotate(-Math.PI / 2);
    g.font = 'italic 500 92px "Playfair Display", Georgia, serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillText(text, 2, 3);
    g.fillStyle = 'rgba(40,44,52,0.75)'; g.fillText(text, 0, 0);
    g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

function stoneTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d'); g.fillStyle = '#c9cdd2'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2600; i++) {
    const r = Math.random() * 2.4 + 0.4; const v = Math.random();
    g.fillStyle = v < 0.08 ? 'rgba(90,24,70,0.45)' : v < 0.5 ? 'rgba(70,74,82,0.35)' : 'rgba(255,255,255,0.45)';
    g.beginPath(); g.arc(Math.random() * 512, Math.random() * 512, r, 0, 6.283); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 1);
  t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* ---------- tools on the shelf ---------- */
function makeComb(mat) {
  const s = new THREE.Shape();
  const L = 0.62, spine = 0.045, tooth = 0.07, n = 34;
  s.moveTo(-L / 2, 0); s.lineTo(L / 2, 0); s.lineTo(L / 2, -spine);
  const step = L / n;
  for (let i = n - 1; i >= 0; i--) {
    const x0 = -L / 2 + i * step;
    const tl = i < n / 2.6 ? tooth * 0.75 : tooth; // fine and wide teeth
    s.lineTo(x0 + step * 0.72, -spine); s.lineTo(x0 + step * 0.66, -spine - tl);
    s.lineTo(x0 + step * 0.36, -spine - tl); s.lineTo(x0 + step * 0.3, -spine);
  }
  s.lineTo(-L / 2, -spine); s.lineTo(-L / 2, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false });
  const m = new THREE.Mesh(g, mat); m.castShadow = true;
  m.rotation.x = -Math.PI / 2; return m;
}
function makeBlade(mat, flip) {
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.quadraticCurveTo(0.24, 0.03 * flip, 0.42, 0.004 * flip); s.lineTo(0.42, -0.002 * flip);
  s.quadraticCurveTo(0.2, -0.02 * flip, 0, -0.03 * flip); s.lineTo(-0.1, -0.03 * flip); s.lineTo(-0.1, 0.012 * flip); s.lineTo(0, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.002, bevelSegments: 2 });
  const blade = new THREE.Mesh(g, mat); blade.castShadow = true;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.011, 10, 28), mat);
  ring.position.set(-0.15, 0.01 * flip, 0.004); ring.castShadow = true;
  const grp = new THREE.Group(); grp.add(blade, ring); return grp;
}
function makeScissors(mat) {
  const root = new THREE.Group();
  const a = makeBlade(mat, 1); const b = makeBlade(mat, -1); b.position.z = 0.01;
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.03, 16), mat);
  pin.rotation.x = Math.PI / 2;
  root.add(a, b, pin);
  root.rotation.x = -Math.PI / 2;
  root.userData = { a, b };
  return root;
}
function makeBottle(mat, capMat) {
  const pts = [];
  const prof = [[0, 0], [0.07, 0], [0.075, 0.01], [0.075, 0.2], [0.06, 0.25], [0.03, 0.27], [0.03, 0.29], [0, 0.29]];
  prof.forEach(([x, y]) => pts.push(new THREE.Vector2(x, y)));
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 40), mat); body.castShadow = true;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.05, 0.05), capMat); head.position.y = 0.315; head.castShadow = true;
  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.05, 12), capMat);
  nozzle.rotation.z = Math.PI / 2; nozzle.position.set(0.055, 0.325, 0);
  const g = new THREE.Group(); g.add(body, head, nozzle); return g;
}
function makeBrush(woodMat, barrelMat, bristleMat) {
  const g = new THREE.Group();
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.26, 20), woodMat);
  handle.rotation.z = Math.PI / 2; handle.position.x = -0.2; handle.castShadow = true;
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 28), barrelMat);
  barrel.rotation.z = Math.PI / 2; barrel.castShadow = true;
  const count = 22 * 12;
  const br = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.003, 0.003, 0.05, 5), bristleMat, count);
  const m4 = new THREE.Matrix4(); const q = new THREE.Quaternion(); const v = new THREE.Vector3(); const sc = new THREE.Vector3(1, 1, 1);
  let i = 0;
  for (let r = 0; r < 22; r++) for (let k = 0; k < 12; k++) {
    const ang = (k / 12) * Math.PI * 2 + (r % 2) * 0.26; const x = -0.1 + r * (0.2 / 21);
    v.set(x, Math.cos(ang) * 0.06, Math.sin(ang) * 0.06);
    q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, Math.cos(ang), Math.sin(ang)));
    m4.compose(v, q, sc); br.setMatrixAt(i++, m4);
  }
  g.add(handle, barrel, br); return g;
}
function makeHandMirror(chromeMat) {
  const g = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.03, 16, 64), chromeMat);
  const back = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.03, 64), chromeMat);
  back.rotation.x = Math.PI / 2; back.position.z = -0.02;
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.5, 20), chromeMat);
  handle.position.y = -0.6;
  const glassMat = glassMaterial(1, 1);
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.33, 64), glassMat); glass.position.z = 0.002;
  g.add(back, rim, handle, glass);
  g.userData.glass = glassMat;
  return g;
}

/* ---------- the scene ---------- */
export function createScene(canvas, { photos, label = 'HINDSIGHT', onFrame, testRenderer } = {}) {
  const isSmall = Math.min(innerWidth, innerHeight) < 700;
  const renderer = testRenderer || new THREE.WebGLRenderer({ canvas, antialias: !isSmall, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, isSmall ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const pmrem = testRenderer ? { dispose() {} } : new THREE.PMREMGenerator(renderer);
  if (!testRenderer) scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 60);
  scene.add(new THREE.HemisphereLight(0xf2f4f8, 0x6b6f78, 0.5));
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(-2.5, 4, 4); key.castShadow = true;
  key.shadow.mapSize.set(isSmall ? 1024 : 2048, isSmall ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 0.5, far: 14 });
  key.shadow.bias = -0.0004; key.shadow.radius = 4;
  scene.add(key);

  const chrome = new THREE.MeshPhysicalMaterial({ color: CHROME, metalness: 1, roughness: 0.16, clearcoat: 0.4, envMapIntensity: 1.2 });
  const steel = new THREE.MeshPhysicalMaterial({ color: 0xd4d8de, metalness: 1, roughness: 0.22 });
  const acetate = new THREE.MeshPhysicalMaterial({ color: 0x15171a, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.15 });
  const orchidPlastic = new THREE.MeshPhysicalMaterial({ color: 0x5a1846, roughness: 0.25, clearcoat: 0.8, transparent: true, opacity: 0.85 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x2a2320, roughness: 0.55 });
  const bristle = new THREE.MeshStandardMaterial({ color: 0x1b1c1f, roughness: 0.6 });

  // world group (moved sideways on wide screens so the copy has the left half)
  const world = new THREE.Group(); scene.add(world);
  const mirror = new THREE.Group(); world.add(mirror);

  // centre panel
  const centreMat = glassMaterial(1, CENTRE_W / CENTRE_H);
  const centreGlass = new THREE.Mesh(new THREE.PlaneGeometry(CENTRE_W, CENTRE_H), centreMat);
  const centreFrame = new THREE.Mesh(frameGeometry(CENTRE_W, CENTRE_H), chrome); centreFrame.castShadow = true;
  const centreBack = new THREE.Mesh(new THREE.BoxGeometry(CENTRE_W + FRAME * 2, CENTRE_H + FRAME * 2, 0.02), chrome);
  centreBack.position.z = -DEPTH / 2 - 0.012;
  mirror.add(centreGlass, centreFrame, centreBack);

  // vanity bulbs along the top of the centre frame
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 20, 14),
    new THREE.MeshStandardMaterial({ color: 0xfff6e8, emissive: 0xfff1d6, emissiveIntensity: 1.4, roughness: 0.3 }), 5);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < 5; i++) { m4.makeTranslation(-0.6 + i * 0.3, CENTRE_H / 2 + FRAME + 0.07, 0.02); bulbs.setMatrixAt(i, m4); }
  mirror.add(bulbs);
  const bulbLight = new THREE.PointLight(0xfff1d6, 0.9, 5, 2); bulbLight.position.set(0, CENTRE_H / 2 + 0.3, 0.6); mirror.add(bulbLight);

  // wings: hinge groups at the centre panel's edges
  const backTex = chromeBackTexture(label);
  const backTexPlain = chromeBackTexture('');
  function makeWing(side) { // side -1 left, +1 right
    const hinge = new THREE.Group(); hinge.position.set(side * (CENTRE_W / 2 + FRAME), 0, DEPTH + 0.03);
    const inner = new THREE.Group(); inner.position.x = side * (WING_W / 2 + FRAME * 0.5); hinge.add(inner);
    const mat = glassMaterial(-1, WING_W / CENTRE_H);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(WING_W, CENTRE_H), mat);
    const frame = new THREE.Mesh(frameGeometry(WING_W, CENTRE_H), chrome); frame.castShadow = true;
    const backMat = new THREE.MeshPhysicalMaterial({ map: side < 0 ? backTex : backTexPlain, metalness: 0.85, roughness: 0.32, envMapIntensity: 1 });
    const back = new THREE.Mesh(new THREE.PlaneGeometry(WING_W + FRAME * 2, CENTRE_H + FRAME * 2), backMat);
    back.rotation.y = Math.PI; back.position.z = -DEPTH / 2 - 0.004;
    if (side > 0) back.scale.x = -1;
    inner.add(glass, frame, back);
    mirror.add(hinge);
    return { hinge, mat, side };
  }
  const wings = [makeWing(-1), makeWing(1)];

  // shelf with tools
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.08, 0.9),
    new THREE.MeshPhysicalMaterial({ map: stoneTexture(), color: 0xe4f1e9, roughness: 0.45, clearcoat: 0.5, clearcoatRoughness: 0.3 }));
  shelf.position.set(0, SHELF_Y - 0.04, 0.32); shelf.receiveShadow = true; world.add(shelf);
  const comb = makeComb(acetate); comb.position.set(-1.05, SHELF_Y + 0.006, 0.42); comb.rotation.z = 0.2; world.add(comb);
  const scissors = makeScissors(steel); scissors.position.set(0.95, SHELF_Y + 0.02, 0.5); scissors.rotation.z = -0.5; world.add(scissors);
  const bottle = makeBottle(orchidPlastic, acetate); bottle.position.set(1.62, SHELF_Y, 0.22); world.add(bottle);
  const brush = makeBrush(wood, chrome, bristle); brush.position.set(-1.6, SHELF_Y + 0.065, 0.36); brush.rotation.y = 0.5; world.add(brush);
  const hand = makeHandMirror(chrome); hand.position.set(0.55, -2.4, 0.9); world.add(hand);

  // photos: one texture per chapter, loaded lazily (Unsplash serves CORS headers)
  const loader = new THREE.TextureLoader(); loader.setCrossOrigin('anonymous');
  const blank = new THREE.DataTexture(new Uint8Array([200, 204, 210, 255]), 1, 1); blank.needsUpdate = true;
  const tex = photos.map(() => ({ t: blank, asp: 1, loading: false }));
  let dirty = true;
  function want(i) {
    const slot = tex[i]; if (!slot || slot.loading) return; slot.loading = true;
    loader.load(photos[i], (t) => {
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      slot.t = t; slot.asp = t.image.width / t.image.height; dirty = true;
    });
  }
  want(0); want(1);

  // state
  const N = photos.length; // chapters
  const state = { t: 0, px: 0, py: 0, drag: 0 };
  const cur = { t: 0, px: 0, py: 0, drag: 0 };
  let aspect = 1, offsetX = 0, offsetY = 0;

  function resize(w, h) {
    renderer.setSize(w, h, false); aspect = w / h; camera.aspect = aspect; camera.updateProjectionMatrix();
    offsetX = aspect > 1.15 ? Math.min(1.35, (aspect - 1) * 1.6) : 0;
    offsetY = aspect < 0.9 ? 0.55 : 0; dirty = true;
  }

  // distances: zIn fills the screen with the centre glass, zMid shows the whole triptych
  function distances() {
    const fillH = (CENTRE_H / 2) / TAN, fillW = (CENTRE_W / 2) / (TAN * aspect);
    const zIn = Math.min(fillH, fillW) * 0.92;
    const showH = (CENTRE_H / 2 + 0.55) / TAN;
    const showW = (aspect > 1 ? 1.95 : 1.05) / (TAN * aspect);
    const zMid = Math.max(showH, showW) * (aspect > 1 ? 1.05 : 1);
    return { zIn, zMid, zFar: zMid * 1.25 };
  }

  function setPhotos(i, comb) {
    const a = tex[clamp(i - 1, 0, N - 1)], b = tex[clamp(i, 0, N - 1)];
    for (const m of [centreMat, wings[0].mat, wings[1].mat]) {
      m.uniforms.texA.value = a.t; m.uniforms.aspA.value = a.asp;
      m.uniforms.texB.value = b.t; m.uniforms.aspB.value = b.asp;
      m.uniforms.comb.value = comb;
    }
  }

  function update(time) {
    const k = 0.09;
    cur.t += (state.t - cur.t) * k; cur.px += (state.px - cur.px) * 0.06; cur.py += (state.py - cur.py) * 0.06;
    cur.drag += (state.drag - cur.drag) * 0.08;
    const S = N + 1; // segment 0 is the closed mirror opening, then one per photo
    const t = clamp(cur.t, 0, S);
    const seg = Math.min(S - 1, Math.floor(t)); const f = t - seg;
    const p = Math.max(0, seg - 1);
    for (let i = p; i <= Math.min(N - 1, p + 2); i++) want(i);

    const { zIn, zMid, zFar } = distances();
    let open, z, comb = 1, centre = 0, handUp = 0, snip = 0;
    if (seg === 0) {
      open = smooth(0.04, 0.62, f);
      z = f < 0.62 ? lerp(zFar, zMid, smooth(0, 0.62, f)) : lerp(zMid, zIn, smooth(0.74, 1, f));
      centre = smooth(0.74, 0.98, f);
    } else if (seg === S - 1) {
      open = 1; comb = smooth(0.0, 0.3, f);
      z = f < 0.3 ? lerp(zIn, zMid, smooth(0, 0.3, f)) : lerp(zMid, zFar, smooth(0.7, 1, f));
      centre = 1 - smooth(0, 0.3, f);
      handUp = smooth(0.28, 0.6, f);
    } else {
      open = 1; comb = seg === 1 ? 1 : smooth(0.0, 0.3, f);
      z = f < 0.6 ? lerp(zIn, zMid, smooth(0, 0.3, f)) : lerp(zMid, zIn, smooth(0.72, 1, f));
      centre = f < 0.5 ? 1 - smooth(0, 0.3, f) : smooth(0.72, 0.98, f);
    }
    if (seg === 3) snip = Math.abs(Math.sin(f * Math.PI * 6)); // the cut chapter
    setPhotos(p, comb);

    // wings: closed (PI) to open, angle changes chapter by chapter so the side views change
    const chapterAngle = [0.6, 0.62, 0.5, 0.7, 0.42, 0.58, 0.66][seg] ?? 0.6;
    const angle = lerp(Math.PI * 0.985, chapterAngle + cur.drag * 0.35, open);
    wings[0].hinge.rotation.y = angle; wings[1].hinge.rotation.y = -angle;
    wings[0].mat.uniforms.shift.value = clamp(-0.5 + (angle - 0.4) * 1.2, -1, 1);
    wings[1].mat.uniforms.shift.value = clamp(0.5 - (angle - 0.4) * 1.2, -1, 1);
    wings[0].mat.uniforms.shade.value = wings[1].mat.uniforms.shade.value = 0.86;
    centreMat.uniforms.zoom.value = 1 + centre * 0.06;

    // camera and framing
    world.position.x = offsetX * (1 - centre);
    world.position.y = offsetY * (1 - centre);
    mirror.rotation.y = cur.drag * 0.25 + cur.px * 0.06 * (1 - centre);
    camera.position.set(cur.px * 0.18 * (1 - centre), 0.05 + cur.py * 0.1 * (1 - centre), z);
    camera.lookAt(0, 0, 0);

    // scissors snip in the cut chapter
    scissors.userData.a.rotation.z = 0.05 + snip * 0.28;
    scissors.userData.b.rotation.z = -0.05 - snip * 0.28;
    // hand mirror rises in the last chapter, showing the back in its own glass
    hand.position.y = lerp(-2.6, -0.15, handUp); hand.rotation.z = lerp(0.4, -0.12, handUp);
    hand.rotation.y = -0.35 + Math.sin(time * 0.0006) * 0.05;
    const hm = hand.userData.glass.uniforms; const backPhoto = tex[N - 1];
    hm.texA.value = hm.texB.value = backPhoto.t; hm.aspA.value = hm.aspB.value = backPhoto.asp; hm.flip.value = -1; hm.zoom.value = 1.3; hm.comb.value = 1;
    hand.visible = handUp > 0.001;

    const tsec = time / 1000;
    for (const m of [centreMat, wings[0].mat, wings[1].mat, hand.userData.glass]) m.uniforms.time.value = tsec;
  }

  let running = false, raf = 0, last = 0;
  function frame(time) {
    raf = requestAnimationFrame(frame);
    const moving = Math.abs(state.t - cur.t) > 0.0005 || Math.abs(state.px - cur.px) > 0.001 || Math.abs(state.py - cur.py) > 0.001 || Math.abs(state.drag - cur.drag) > 0.001;
    if (!moving && !dirty && time - last < 66) return; // idle: ~15 fps for the sheen only
    last = time; dirty = false;
    update(time); renderer.render(scene, camera);
    if (onFrame) onFrame(cur.t);
  }
  return {
    resize,
    setProgress(t) { state.t = t; },
    setPointer(x, y) { state.px = x; state.py = y; },
    setDrag(d) { state.drag = clamp(d, -1, 1); },
    start() { if (!running) { running = true; raf = requestAnimationFrame(frame); } },
    stop() { running = false; cancelAnimationFrame(raf); },
    dispose() { this.stop(); renderer.dispose(); pmrem.dispose(); },
    _step(time) { update(time); return { camera, wings, hand, world }; },
  };
}
