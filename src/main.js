import * as THREE from 'three';
import { N, L, H, RIGHT, CAMERA_ELEVATION, pageAngles, focusAngle, floorApex, dirOf, smooth, lerp } from './fold.js';
import { Sketch } from './sketch.js';
import { SCENES, ALPHABET, drawCover, drawBackCover } from './scenes.js';

/* ---------- tokens ---------- */

const css = getComputedStyle(document.documentElement);
const token = (name) => css.getPropertyValue(name).trim();
const P = {
  paper: token('--paper'),
  ink: token('--ink'),
  // woods and neutrals
  wood: token('--wash-wood'),
  umber: token('--wash-umber'),
  coal: token('--wash-coal'),
  cream: token('--wash-cream'),
  ash: token('--wash-ash'),
  fog: token('--wash-fog'),
  // greens
  sage: token('--wash-sage'),
  olive: token('--wash-olive'),
  moss: token('--wash-moss'),
  leaf: token('--wash-leaf'),
  green: token('--wash-green'),
  // warm colours
  mustard: token('--wash-mustard'),
  yellow: token('--wash-yellow'),
  orange: token('--wash-orange'),
  rust: token('--wash-rust'),
  red: token('--wash-red'),
  rose: token('--wash-rose'),
  maroon: token('--wash-maroon'),
  // cool colours
  sky: token('--wash-sky'),
  blue: token('--wash-blue'),
  purple: token('--wash-purple'),
  night: token('--wash-night'),
  // the upside down
  vine: token('--vine'),
  vineSheen: token('--vine-sheen'),
  spore: token('--spore'),
  web: token('--web'),
  // light
  star: token('--star'),
  glowWarm: token('--glow-warm'),
  glowCool: token('--glow-cool'),
  bulbRed: token('--bulb-red'),
  bulbOrange: token('--bulb-orange'),
  bulbCyan: token('--bulb-cyan'),
  bulbBlue: token('--bulb-blue'),
  bulbWhite: token('--bulb-white'),
  shadow: token('--book-shadow'),
};
for (const [name, value] of Object.entries(P)) {
  if (!value) console.warn(`styles.css has no colour token for "${name}"`);
}

if (SCENES.length !== N) throw new Error(`fold.js expects ${N} rooms, scenes.js has ${SCENES.length}`);

// Wait for the handwriting font, but never for long and never fatally: if it cannot be
// fetched, the lettering falls back to a system font and the book still opens.
await Promise.race([
  Promise.all([document.fonts.load('600 48px Caveat'), document.fonts.load('700 48px Caveat')]).catch(() => {}),
  new Promise((resolve) => setTimeout(resolve, 4000)),
]);

/* ---------- renderer ---------- */

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
const maxAniso = renderer.capabilities.getMaxAnisotropy();

/* ---------- paper material ---------- */

const PAPER_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vN;
  void main() {
    vUv = uv;
    vN = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
  }
`;

// Toothy paper, watercolour that fades in with uReveal, pen on top, soft light from above.
const PAPER_FRAG = /* glsl */ `
  uniform sampler2D uInk;
  uniform sampler2D uWash;
  uniform sampler2D uMask;
  uniform float uReveal;
  uniform float uSize;
  uniform vec3 uPaper;
  varying vec2 vUv;
  varying vec3 vN;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
  }

  void main() {
    if (texture2D(uMask, vUv).r < 0.5) discard;
    vec4 wash = texture2D(uWash, vUv);
    vec4 ink = texture2D(uInk, vUv);

    // The tooth of the paper, the same size on every sheet whatever size it was drawn at.
    // It is faded out where it would be finer than a pixel, or it sparkles as the book moves.
    vec2 p = vUv * uSize;
    float fine = noise(p * 330.0) * 0.6 + noise(p * 150.0) * 0.4;
    float tooth = mix(fine, 0.5, smoothstep(0.5, 1.3, max(fwidth(p.x), fwidth(p.y)) * 330.0));
    float mottle = noise(p * 26.0);
    vec3 col = uPaper * (0.925 + 0.05 * tooth + 0.035 * mottle);

    // Watercolour is a transparent film: the paper's colour times the paint's, raised to how
    // much paint there is (textures are premultiplied, so un-premultiply it first). A blurred
    // copy of the wash says how near the edge of its puddle a point is: where the blur is weaker
    // than the paint, bare paper is close; where its colour differs, another wash is. Near an
    // edge pigment gathers in the darker rim of a dried puddle, and next to bare paper the brush
    // skips the tops of the tooth. Everywhere it settles in the hollows and dries a little uneven.
    vec4 pool = texture2D(uWash, vUv, 2.0);
    vec3 hue = wash.a > 0.004 ? max(wash.rgb / wash.a, 0.01) : vec3(1.0);
    vec3 near = pool.a > 0.004 ? pool.rgb / pool.a : hue;
    float gap = 1.0 - smoothstep(0.5, 0.92, pool.a / max(wash.a, 0.004));
    float edge = max(gap, smoothstep(0.03, 0.15, distance(hue, near)));
    float paint = wash.a * uReveal * 1.15 * (1.0 + 0.6 * edge) * (1.15 - 0.3 * tooth);
    paint *= (0.82 + 0.22 * noise(p * 5.0) + 0.14 * noise(p * 13.0)) * (1.0 - 0.85 * gap * smoothstep(0.55, 0.8, tooth));
    col *= pow(hue, vec3(paint));
    // a fineliner: the ink misses only the deepest hollows of the paper
    float pen = mix(0.9, 1.0, smoothstep(0.28, 0.55, tooth));
    col = col * (1.0 - ink.a * pen) + ink.rgb * pen;

    vec3 n = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0);
    float light = clamp(dot(n, normalize(vec3(-0.35, 0.85, 0.55))), 0.0, 1.0);
    col *= 0.8 + 0.2 * light;

    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

const blank = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
blank.needsUpdate = true;

// Textures are sent to the graphics card as they are made, while the page still says
// "drawing…". Left to the first frame that shows them, they would all arrive at once
// and make the book stutter as it opens.
function texture(source) {
  const t = new THREE.CanvasTexture(source);
  t.colorSpace = THREE.SRGBColorSpace;
  t.premultiplyAlpha = true;
  t.anisotropy = maxAniso;
  renderer.initTexture(t);
  return t;
}

/** A cut-out's shape only needs one channel, a quarter of the memory. */
function maskTexture(source) {
  const t = new THREE.CanvasTexture(source);
  t.format = THREE.RedFormat;
  t.anisotropy = maxAniso;
  renderer.initTexture(t);
  return t;
}

/** size: how wide the drawing is in the room, so the paper's grain can be the same on every sheet. */
function paperMaterial(sk, side, size = L) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uInk: { value: texture(sk.inkCanvas) },
      uWash: { value: texture(sk.washCanvas) },
      uMask: { value: sk.maskCanvas ? maskTexture(sk.maskCanvas) : blank },
      uReveal: { value: 0 },
      uSize: { value: size },
      uPaper: { value: new THREE.Color(P.paper) },
    },
    vertexShader: PAPER_VERT,
    fragmentShader: PAPER_FRAG,
    side,
  });
}

/* ---------- baking drawings ---------- */

// Phones get smaller drawings: the same book in roughly half the texture memory.
const SMALL_SCREEN = Math.min(window.screen.width, window.screen.height) < 600;
const SIZE = SMALL_SCREEN ? 768 : 1024;
const CARD = SMALL_SCREEN ? 384 : 512;
const RIGHT_WALL = 1;
const LEFT_WALL = 2;
const FLOOR = 3;
const CARD_PART = 10;

// Every surface gets its own fixed seed, so the book is drawn the same way each time.
const seedFor = (logical, part) => 1000 + logical * 97 + part * 13;

const loading = document.querySelector('.loading');
/** Say what is being drawn, and let the page breathe before the next drawing. */
function pause(label) {
  loading.textContent = label;
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    channel.port1.onmessage = () => resolve();
    channel.port2.postMessage(0);
  });
}

/** The part of a card its cut-out actually uses, read from the mask: fractions of the card. */
function cutoutBounds(maskCanvas) {
  const n = maskCanvas.width;
  const data = maskCanvas.getContext('2d').getImageData(0, 0, n, n).data;
  let top = n;
  let minX = n;
  let maxX = 0;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (data[(y * n + x) * 4 + 3] <= 127) continue;
      if (y < top) top = y;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
    }
  }
  return { height: 1 - top / n, minX: minX / n, maxX: maxX / n };
}

function bake(draw, seed, size, mask = false) {
  const sk = new Sketch(size, seed, P, { mask });
  draw(sk, P);
  return sk;
}

/* ---------- the book ---------- */

// Room p (physical) sits between page p and page p+1. The first room after the
// cover is the one just under it, so logical room j lives in physical slot N-1-j.
const rooms = Array.from({ length: N }, (_, p) => {
  const logical = N - 1 - p;
  return { p, logical, scene: SCENES[logical], mats: [], cards: [], reveal: 0 };
});

const book = new THREE.Group();
scene.add(book);

const pageGeo = new THREE.PlaneGeometry(L, H).translate(L / 2, H / 2, 0);
const pageGeoBack = pageGeo.clone();
{
  const uv = pageGeoBack.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
}

// Every baked drawing, by room (in page order) and part, so popup.peek can lay one flat.
const drawings = SCENES.map(() => ({}));

const pages = [];
for (let i = 0; i <= N; i++) {
  await pause(i < N ? `drawing ${rooms[i].scene.title}…` : 'drawing the cover…');
  const front = i < N ? bake(rooms[i].scene.right, seedFor(rooms[i].logical, RIGHT_WALL), SIZE) : bake(drawCover, 7, SIZE);
  const back = i > 0 ? bake(rooms[i - 1].scene.left, seedFor(rooms[i - 1].logical, LEFT_WALL), SIZE) : bake(drawBackCover, 11, SIZE);
  if (i < N) drawings[rooms[i].logical].right = front;
  if (i > 0) drawings[rooms[i - 1].logical].left = back;
  const fm = paperMaterial(front, THREE.FrontSide);
  const bm = paperMaterial(back, THREE.BackSide);
  if (i < N) rooms[i].mats.push(fm);
  else fm.uniforms.uReveal.value = 1;
  if (i > 0) rooms[i - 1].mats.push(bm);
  else bm.uniforms.uReveal.value = 1;
  const g = new THREE.Group();
  g.add(new THREE.Mesh(pageGeo, fm), new THREE.Mesh(pageGeoBack, bm));
  book.add(g);
  pages.push(g);
}

for (const room of rooms) {
  // Floor: two triangles (spine, right wall corner, crease tip) and (spine, tip, left wall corner).
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(18), 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]), 2));
  drawings[room.logical].floor = bake(room.scene.floor, seedFor(room.logical, FLOOR), SIZE);
  const mat = paperMaterial(drawings[room.logical].floor, THREE.DoubleSide);
  room.mats.push(mat);
  room.floor = new THREE.Mesh(geo, mat);
  room.floor.frustumCulled = false;
  book.add(room.floor);

  // Pop-up cards. Each is glued to one half of the floor and stands parallel to that
  // half's wall, so it rises and folds away with the paper (a parallel fold).
  await pause(`cutting out ${room.scene.title}…`);
  for (const [k, item] of room.scene.items.entries()) {
    const sk = new Sketch(item.small ? CARD / 2 : CARD, seedFor(room.logical, CARD_PART + k), P, {
      mask: true,
      unit: item.k,
      zoom: item.size ? L / item.size : 1,
    });
    if (item.wall === 'left') sk.mirror('h');
    item.draw(sk, P);
    sk.mirror(null);
    drawings[room.logical][k] = sk;
    const anchor = sk.anchor ?? { ox: 50, s: 0, W: 0, D: 0 };
    const size = item.size ?? (item.k * 100) / anchor.s;
    const unit = (size * anchor.s) / 100; // room units per object unit
    const right = item.wall === 'right';
    const cardMat = paperMaterial(sk, THREE.DoubleSide, size);
    room.mats.push(cardMat);
    const geo = new THREE.PlaneGeometry(size, size).translate(0, size / 2, 0);
    const cut = cutoutBounds(sk.maskCanvas);
    // One drawing can stand in several places: a row of desks, say.
    for (const [u, v] of item.at ?? [[item.u, item.v]]) {
      const mesh = new THREE.Mesh(geo, cardMat);
      book.add(mesh);
      // where the card's centre line sits along its wall, measured from the spine
      const along = (right ? u : v) * L - (anchor.W * unit) / 2 + (0.5 - anchor.ox / 100) * size;
      // how far the card (the object's front face) stands from its wall when the room is open
      const depth = (right ? v : u) * L + (anchor.D * unit) / 2;
      // Paper-engineering rules. A piece's distance from its wall plus its height must fit
      // inside the page, and it must stay between the spine and the page's outer edge, or
      // it pokes out of the book when the room folds shut.
      const outer = right ? along + (cut.maxX - 0.5) * size : along - (cut.minX - 0.5) * size;
      const inner = right ? along + (cut.minX - 0.5) * size : along - (cut.maxX - 0.5) * size;
      const over = { top: depth + cut.height * size - H, edge: outer - L, spine: -inner };
      const bad = Object.entries(over).filter(([, by]) => by > 0.005);
      if (bad.length) {
        const how = bad.map(([where, by]) => `${where} ${by.toFixed(2)}`).join(', ');
        console.warn(`${room.scene.title}: card ${k} sticks out of the folded page (${how})`);
      }
      room.cards.push({ mesh, right, along, depth, lift: 0.003 + room.cards.length * 0.0015 });
    }
  }
}

/* ---------- the alphabet lights ---------- */

const GLOW_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform float uI;
  varying vec2 vUv;
  void main() {
    float d = length(vUv - 0.5) * 2.0;
    float a = pow(max(0.0, 1.0 - d), 2.0) * uI * 0.8;
    gl_FragColor = vec4(uColor, a);
    #include <colorspace_fragment>
  }
`;
const UV_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;

const lightsRoom = rooms.find((r) => r.scene.lights);
const bulbPalette = [P.bulbRed, P.bulbCyan, P.bulbOrange, P.bulbBlue, P.bulbWhite].map((c) => new THREE.Color(c));
const bulbGeo = new THREE.CircleGeometry(0.013, 14);
const glowGeo = new THREE.PlaneGeometry(0.13, 0.13);
const bulbs = ALPHABET.map((l, i) => {
  const color = bulbPalette[(i * 3) % bulbPalette.length];
  const core = new THREE.Mesh(bulbGeo, new THREE.MeshBasicMaterial({ color: color.clone() }));
  const glow = new THREE.Mesh(
    glowGeo,
    new THREE.ShaderMaterial({
      uniforms: { uColor: { value: color }, uI: { value: 0 } },
      vertexShader: UV_VERT,
      fragmentShader: GLOW_FRAG,
      transparent: true,
      depthWrite: false,
    }),
  );
  const x = (l.bx / 100) * L;
  const y = (1 - l.by / 100) * H;
  core.position.set(x, y, 0.005);
  glow.position.set(x, y, 0.004);
  pages[lightsRoom.p].add(glow, core);
  return { core, glow, color };
});

const letterIndex = Object.fromEntries(ALPHABET.map((l, i) => [l.ch, i]));
const WORDS = ['hi', 'run', 'right here'];
const spell = { queue: [], t: 0, idle: 2.5, word: 0 };
const STEP = 0.85;

function spellOut(text) {
  const q = [];
  for (const ch of text.toUpperCase()) {
    const idx = ch in letterIndex ? letterIndex[ch] : -1;
    if (idx === -1 && q[q.length - 1] === -1) continue;
    q.push(idx);
  }
  spell.queue = q;
  spell.t = 0;
  spell.idle = 0;
}

function updateLights(dt, t, reveal) {
  const on = reveal > 0.05;
  for (const b of bulbs) {
    b.core.visible = on;
    b.glow.visible = on;
  }
  if (!on) return;
  let lit = -2;
  if (spell.queue.length) {
    spell.t += dt;
    const k = Math.floor(spell.t / STEP);
    if (k >= spell.queue.length) {
      spell.queue = [];
    } else if (spell.t % STEP < STEP * 0.7) {
      lit = spell.queue[k];
    } else {
      lit = -1;
    }
  } else {
    spell.idle += dt;
    if (spell.idle > 5) spellOut(WORDS[spell.word++ % WORDS.length]);
  }
  bulbs.forEach((b, i) => {
    let k;
    if (lit !== -2) {
      k = i === lit ? 1 : 0.06;
    } else {
      // idle: an uneasy flicker
      const flick = Math.sin(t * 2.7 + i * 1.9) * Math.sin(t * 0.9 + i * 0.7);
      k = 0.3 + 0.45 * Math.max(0, flick);
    }
    k *= reveal;
    b.core.material.color.copy(b.color).multiplyScalar(0.3 + 0.7 * k);
    b.glow.material.uniforms.uI.value = k;
  });
}

/* ---------- lamps, strip lights and windows that glow ---------- */

// How each kind of light behaves over time: t in seconds, i tells the lights apart.
const FLICKER = {
  steady: () => 1,
  candle: (t, i) => 0.78 + 0.22 * Math.sin(t * 7.3 + i * 2.1) * Math.sin(t * 3.1 + i),
  // a fluorescent tube: steady, with the odd stutter
  tube: (t, i) => (Math.sin(t * 0.83 + i * 3.7) > 0.965 && Math.sin(t * 47) < 0 ? 0.45 : 1),
};

const glowUnit = new THREE.PlaneGeometry(1, 1);
for (const room of rooms) {
  room.glows = (room.scene.glows ?? []).map((g, i) => {
    const right = g.wall === 'right';
    const mesh = new THREE.Mesh(
      glowUnit,
      new THREE.ShaderMaterial({
        uniforms: { uColor: { value: new THREE.Color(P[g.color]) }, uI: { value: 0 } },
        vertexShader: UV_VERT,
        fragmentShader: GLOW_FRAG,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    mesh.scale.set((g.w / 100) * L, (g.h / 100) * H, 1);
    // A right wall is the front of page p. A left wall is the back of page p + 1, where x runs the other way.
    mesh.position.set(((right ? g.x : 100 - g.x) / 100) * L, (1 - g.y / 100) * H, right ? 0.004 : -0.004);
    pages[right ? room.p : room.p + 1].add(mesh);
    return { mesh, flicker: FLICKER[g.flicker ?? 'steady'], strength: g.strength ?? 0.8, i };
  });
}

function updateGlows(t) {
  for (const room of rooms) {
    for (const g of room.glows) {
      g.mesh.visible = room.reveal > 0.03;
      if (g.mesh.visible) g.mesh.material.uniforms.uI.value = room.reveal * g.strength * g.flicker(t, g.i);
    }
  }
}

/* ---------- spores in the upside down ---------- */

const sporeRoom = rooms.find((r) => r.scene.upside);
const SPORES = 80;
const sporeSeed = Array.from({ length: SPORES }, () => [Math.random(), Math.random(), Math.random(), Math.random() * 6.28]);
const sporeGeo = new THREE.BufferGeometry();
sporeGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SPORES * 3), 3));
const sporeDot = document.createElement('canvas');
sporeDot.width = sporeDot.height = 32;
{
  const c = sporeDot.getContext('2d');
  c.fillStyle = P.spore;
  for (let r = 15; r > 2; r -= 2) {
    c.globalAlpha = 0.12;
    c.beginPath();
    c.arc(16, 16, r, 0, Math.PI * 2);
    c.fill();
  }
}
const sporeTex = new THREE.CanvasTexture(sporeDot);
sporeTex.colorSpace = THREE.SRGBColorSpace;
const spores = new THREE.Points(
  sporeGeo,
  new THREE.PointsMaterial({ size: 0.028, map: sporeTex, transparent: true, depthWrite: false, opacity: 0 }),
);
spores.frustumCulled = false;
book.add(spores);

function updateSpores(t, phi) {
  const reveal = sporeRoom ? sporeRoom.reveal : 0;
  spores.visible = reveal > 0.05;
  if (!spores.visible) return;
  spores.material.opacity = reveal;
  const dA = dirOf(phi[sporeRoom.p]);
  const dB = dirOf(phi[sporeRoom.p + 1]);
  const pos = sporeGeo.attributes.position;
  sporeSeed.forEach(([u0, v0, y0, ph], i) => {
    const u = 0.05 + 0.9 * u0 + Math.sin(t * 0.12 + ph) * 0.015;
    const v = 0.05 + 0.9 * v0 + Math.cos(t * 0.1 + ph) * 0.015;
    const y = 0.02 + ((y0 + t * 0.006 * (0.5 + u0)) % 1) * 0.9 * H;
    pos.setXYZ(i, (dA[0] * u + dB[0] * v) * L, y, (dA[2] * u + dB[2] * v) * L);
  });
  pos.needsUpdate = true;
}

/* ---------- soft shadow under the book ---------- */

const shadow = new THREE.Mesh(
  new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
  new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(P.shadow) }, uOpacity: { value: 0.28 } },
    vertexShader: UV_VERT,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float d = length((vUv - 0.5) * 2.0);
        gl_FragColor = vec4(uColor, (1.0 - smoothstep(0.2, 1.0, d)) * uOpacity);
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
  }),
);
shadow.position.y = -0.003;
shadow.renderOrder = -2;
scene.add(shadow);

// Contact shadow: the book's real footprint on the table (spine, page corners, floor tips),
// with a soft rim. It changes shape as the pages fold.
const OUTLINE = 2 * N + 2;
const fanGeo = new THREE.BufferGeometry();
fanGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((1 + 2 * OUTLINE) * 3), 3));
{
  const alpha = new Float32Array(1 + 2 * OUTLINE).fill(1);
  alpha.fill(0, 1 + OUTLINE);
  fanGeo.setAttribute('alpha', new THREE.BufferAttribute(alpha, 1));
  const index = [];
  for (let j = 0; j < OUTLINE; j++) {
    const n = (j + 1) % OUTLINE;
    index.push(0, 1 + j, 1 + n);
    index.push(1 + j, 1 + OUTLINE + j, 1 + OUTLINE + n, 1 + j, 1 + OUTLINE + n, 1 + n);
  }
  fanGeo.setIndex(index);
}
const fanShadow = new THREE.Mesh(
  fanGeo,
  new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(P.shadow) }, uOpacity: { value: 0 } },
    vertexShader: /* glsl */ `
      attribute float alpha;
      varying float vAlpha;
      void main() { vAlpha = alpha; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vAlpha;
      void main() {
        gl_FragColor = vec4(uColor, smoothstep(0.0, 1.0, vAlpha) * uOpacity);
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  }),
);
fanShadow.frustumCulled = false;
fanShadow.renderOrder = -1;
scene.add(fanShadow);

function updateFanShadow(phi, tips, o) {
  const pts = [[0, 0]];
  for (let i = 0; i <= N; i++) {
    const d = dirOf(phi[i]);
    pts.push([d[0] * L, d[2] * L]);
    if (i < N) pts.push([tips[i][0], tips[i][2]]);
  }
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
  const cz = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  const pos = fanGeo.attributes.position;
  pos.setXYZ(0, cx, -0.002, cz);
  pts.forEach(([x, z], j) => {
    const dx = x - cx;
    const dz = z - cz;
    const len = Math.hypot(dx, dz) || 1;
    pos.setXYZ(1 + j, x, -0.002, z);
    pos.setXYZ(1 + OUTLINE + j, x + (dx / len) * 0.3, -0.002, z + (dz / len) * 0.3);
  });
  pos.needsUpdate = true;
  fanShadow.material.uniforms.uOpacity.value = 0.26 * o;
}

/* ---------- state and animation ---------- */

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const state = { open: 0, openT: 0, vOpen: 0, q: 0, qT: 0, vq: 0, dragging: false };
const CLOSED_ANGLE = 1.3;
const FLAT = 0.9; // a room shut to this angle (radians) has its pieces folded flat against its walls

/** Critically damped spring: eases in and out, never overshoots. Returns [value, velocity]. */
function damp(value, target, velocity, smoothTime, dt) {
  const omega = 2 / smoothTime;
  const x = omega * dt;
  const decay = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const change = value - target;
  const temp = (velocity + omega * change) * dt;
  return [target + (change + temp) * decay, (velocity - omega * temp) * decay];
}

function layout(t, dt) {
  const f = N - 1 - state.q;
  const o = smooth(state.open);
  const phi = pageAngles(f, o);
  pages.forEach((g, i) => {
    g.rotation.y = -phi[i];
  });

  const tips = [];
  for (const room of rooms) {
    const a = phi[room.p];
    const b = phi[room.p + 1];
    const tip = floorApex(a, b);
    tips.push(tip);
    const dA = dirOf(a);
    const dB = dirOf(b);
    const pos = room.floor.geometry.attributes.position;
    const pts = [[0, 0.001, 0], [dA[0] * L, 0.001, dA[2] * L], tip, [0, 0.001, 0], tip, [dB[0] * L, 0.001, dB[2] * L]];
    pts.forEach((pt, i) => pos.setXYZ(i, pt[0], pt[1], pt[2]));
    pos.needsUpdate = true;
    room.floor.geometry.computeVertexNormals();

    room.reveal = smooth(1 - Math.abs(room.p - f)) * smooth((o - 0.55) / 0.45);
    for (const m of room.mats) m.uniforms.uReveal.value = room.reveal;

    // Each floor half hinges on the bottom edge of its wall. A card glued to it at
    // distance d from the wall stays upright and parallel to the wall: as the half tilts
    // up by an angle t, the card moves in to d·cos(t) and rides up to d·sin(t), ending
    // flat against the wall when the room shuts. The tilt comes from the crease tip.
    // Pieces fold back against their wall while the room is still well open, as a
    // pop-up's do, instead of riding the floor up into the air or into the facing page.
    const pop = smooth((b - a - FLAT) / (RIGHT - FLAT));
    const inA = [-Math.sin(a), Math.cos(a)]; // into the room, square to the right wall
    const inB = [Math.sin(b), -Math.cos(b)]; // into the room, square to the left wall
    const reach = tip[0] * inA[0] + tip[2] * inA[1];
    const span = Math.hypot(reach, tip[1]) || 1;
    const cosT = reach / span;
    const sinT = tip[1] / span;
    for (const c of room.cards) {
      const wall = c.right ? dA : dB;
      const inward = c.right ? inA : inB;
      const d = c.depth * pop;
      const off = Math.max(d * cosT, c.lift);
      c.mesh.visible = b - a > 0.03;
      c.mesh.position.set(wall[0] * c.along + inward[0] * off, d * sinT + 0.002, wall[2] * c.along + inward[1] * off);
      c.mesh.rotation.y = c.right ? -a : Math.PI - b;
    }
  }
  updateFanShadow(phi, tips, o);

  updateLights(dt, t, lightsRoom.reveal);
  updateGlows(t);
  updateSpores(t, phi);

  // Camera: from a three-quarter view of the cover to looking into the focused room.
  const aspect = camera.aspect;
  const angle = lerp(CLOSED_ANGLE, focusAngle(phi, f), o);
  const dir = dirOf(angle);
  const dist = lerp(Math.max(3.4, 2.2 / aspect), Math.max(4.1, 4.3 / aspect), o);
  const elev = lerp(0.3, CAMERA_ELEVATION, o);
  const target = new THREE.Vector3(lerp(0.5, dir[0] * 0.5, o), lerp(0.5, 0.34, o), lerp(0, dir[2] * 0.5, o));
  camera.position.set(
    target.x + dir[0] * dist * Math.cos(elev),
    target.y + dist * Math.sin(elev),
    target.z + dir[2] * dist * Math.cos(elev),
  );
  camera.lookAt(target);

  // The soft blob only grounds the closed book; the footprint shadow takes over as it opens.
  shadow.position.set(0.5, -0.003, 0.03);
  shadow.scale.set(1.4, 1, 0.35);
  shadow.material.uniforms.uOpacity.value = 0.28 * (1 - o);
}

// How far above the middle of the screen the book sits (a share of the screen's height),
// so it stays clear of the room's name below it.
const LIFT = 0.08;

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.setViewOffset(w, h, 0, h * LIFT, w, h); // shifts the picture up; it also updates the projection
}
window.addEventListener('resize', resize);
resize();

/* ---------- UI ---------- */

const ui = {
  title: document.getElementById('title'),
  mood: document.getElementById('mood'),
  caption: document.getElementById('caption'),
  prev: document.getElementById('prev'),
  next: document.getElementById('next'),
};
const upsideLogical = SCENES.findIndex((s) => s.upside);

function openBook() {
  state.openT = 1;
  state.qT = 0;
}
function closeBook() {
  state.openT = 0;
  state.qT = 0;
}
function go(step) {
  if (state.openT === 0) {
    if (step > 0) openBook();
    return;
  }
  const q = Math.round(state.qT) + step;
  if (q < 0) closeBook();
  else state.qT = Math.min(N - 1, q);
}

ui.prev.addEventListener('click', () => go(-1));
ui.next.addEventListener('click', () => go(1));

window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') go(1);
  else if (e.key === 'ArrowLeft') go(-1);
  else if (e.key === 'Enter' && state.openT === 0) openBook();
  else if (e.key === 'Escape') closeBook();
});

let drag = null;
canvas.addEventListener('pointerdown', (e) => {
  drag = { x: e.clientX, q0: state.qT, moved: false };
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x;
  if (Math.abs(dx) > 6) drag.moved = true;
  if (drag.moved && state.openT === 1) {
    state.dragging = true;
    state.qT = Math.min(N - 1, Math.max(0, drag.q0 - dx / (window.innerWidth * 0.28)));
  }
});
function endDrag() {
  if (!drag) return;
  if (!drag.moved && state.openT === 0) openBook();
  if (state.dragging) state.qT = Math.round(state.qT);
  drag = null;
  state.dragging = false;
}
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

let shown = -1;
function updateUI() {
  const isOpen = state.openT === 1 && state.open > 0.8;
  const room = Math.round(state.qT);
  document.body.dataset.open = String(isOpen);
  document.body.dataset.upside = String(isOpen && Math.round(state.q) === upsideLogical);
  if (isOpen && room !== shown) {
    shown = room;
    ui.title.textContent = SCENES[room].title;
    ui.mood.textContent = SCENES[room].mood;
    ui.caption.classList.remove('is-in');
    void ui.caption.offsetWidth; // restart the fade
    ui.caption.classList.add('is-in');
  }
  if (!isOpen) shown = -1;
  ui.prev.setAttribute('aria-label', room === 0 ? 'Close the book' : 'Previous room');
  ui.next.disabled = room >= N - 1;
}

/* ---------- loop ---------- */

// Handy from the console while drawing rooms:
//   popup.jump(3)            snap to a room
//   popup.peek(0, 'right')   lay one drawing flat on screen ('right', 'left', 'floor' or a card number);
//                            popup.peek(0, 2, { x: 50, y: 0, zoom: 2 }) looks closer, popup.peek() puts it away
window.popup = {
  state,
  jump(room) {
    state.openT = state.open = 1;
    state.qT = state.q = room;
    state.vOpen = state.vq = 0;
  },
  peek(room, part, { x = 0, y = 0, zoom = 1 } = {}) {
    let view = document.getElementById('peek');
    if (room === undefined) {
      if (view) view.remove();
      return;
    }
    if (!view) {
      view = document.createElement('canvas');
      view.id = 'peek';
      document.body.append(view);
    }
    const sk = drawings[room][part];
    const n = sk.inkCanvas.width;
    view.width = view.height = n;
    const c = view.getContext('2d');
    const from = [(x / 100) * n, (y / 100) * n, n / zoom, n / zoom];
    c.fillStyle = P.paper;
    c.fillRect(0, 0, n, n);
    c.drawImage(sk.washCanvas, ...from, 0, 0, n, n);
    c.drawImage(sk.inkCanvas, ...from, 0, 0, n, n);
    if (sk.maskCanvas) {
      c.globalCompositeOperation = 'destination-in';
      c.drawImage(sk.maskCanvas, ...from, 0, 0, n, n);
    }
  },
};

renderer.compile(scene, camera); // build the shaders now rather than on the first frame
document.body.dataset.ready = 'true';
performance.mark('book-ready'); // performance.getEntriesByName('book-ready') says how long the drawing took
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const quick = reduceMotion ? 0.35 : 1;
  [state.open, state.vOpen] = damp(state.open, state.openT, state.vOpen, 0.5 * quick, dt);
  [state.q, state.vq] = damp(state.q, state.qT, state.vq, (state.dragging ? 0.07 : 0.38) * quick, dt);
  layout(now / 1000, dt);
  renderer.render(scene, camera);
  updateUI();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
