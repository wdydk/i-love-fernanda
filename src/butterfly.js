import * as THREE from 'three';

// One right wing pair, painted from the root to the outer margin. The two
// wings share their veins, but have different highlights and rows of spots.
function morphoTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 460;
  canvas.height = 540;
  const c = canvas.getContext('2d');
  const hind = new Path2D('M 5 262 C 95 254 210 194 347 224 Q 372 268 338 329 Q 338 359 309 383 Q 301 418 268 421 Q 250 457 217 449 Q 199 479 167 468 Q 150 492 121 476 Q 79 487 58 432 Q 17 389 5 262 Z');
  const fore = new Path2D('M 5 249 C 64 128 228 27 385 27 C 442 27 458 56 437 123 Q 439 155 418 172 Q 420 192 396 207 Q 386 232 360 235 Q 336 260 306 253 Q 287 274 253 264 C 211 285 80 290 5 278 Z');
  function stroke(p, color, width) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke(p);
  }
  function spot(x, y, rx, ry, angle, color) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
  }
  function paint(path, x, y, veins, spots) {
    c.save();
    c.clip(path);
    const blue = c.createRadialGradient(x, y, 3, x, y, 300);
    ['#a1faff','#44ddff','#15adff','#1372f0','#2344c0','#151a43'].forEach((col, i) => blue.addColorStop(i / 5, col));
    c.fillStyle = blue;
    c.fillRect(0, 0, 460, 540);
    for (const v of veins) {
      const vein = new Path2D(v);
      stroke(vein, '#122c8f2f', 12);
      c.translate(0, 2);
      stroke(vein, '#90faff7b', 3.4);
      c.translate(0, -2);
      stroke(vein, '#041843a0', 2.6);
    }
    stroke(path, '#04113755', 88);
    stroke(path, '#040f37a0', 65);
    stroke(path, '#0a1024', 41);
    stroke(path, '#62748d', 4);
    spots.forEach(([x, y, angle], i) => {
      const r = 0.85 + 0.22 * Math.cos(i * 2.5);
      spot(x, y, r * 6, r * 10, angle, '#d7faff');
      spot(x + 2, y - 1, r * 3, r * 6, angle, '#fffff7');
    });
    c.restore();
  }
  paint(hind, 133, 326, [
    'M 14 274 Q 91 373 123 474',
    'M 14 274 Q 162 294 158 359 Q 162 410 165 469',
    'M 158 359 Q 201 400 219 456',
    'M 158 359 Q 191 324 178 281 L 59 272',
    'M 171 338 Q 226 362 270 427',
    'M 178 308 Q 272 348 311 384',
    'M 175 273 Q 297 292 341 332',
  ], [[98,454,-0.6],[141,464,1.62],[191,450,1.5],[239,428,1.1],[282,396,0.92],[318,348,0.5],[339,297,0.35]]);
  stroke(fore, '#0c174945', 10);
  paint(fore, 207, 185, [
    'M 9 263 Q 133 110 256 86 L 380 27',
    'M 16 264 C 158 112 178 168 222 131 L 256 86 Q 324 52 436 65',
    'M 241 108 Q 323 73 441 120',
    'M 222 131 Q 332 115 428 176',
    'M 16 266 C 101 243 151 202 225 194 L 222 131',
    'M 225 168 Q 295 154 404 207',
    'M 225 194 Q 321 199 364 242',
    'M 15 270 Q 167 221 313 258',
    'M 16 271 Q 121 258 253 268',
  ], [[332,49,1.25],[376,44,1.6],[409,49,2.1],[430,77,-0.3],[424,141,0.5],[398,186,0.64],[369,218,1.06],[326,237,1.39],[273,249,1.5]]);
  spot(385, 95, 9, 16, 0.7, '#c6f6ffeb');
  spot(365, 117, 5, 10, 0.9, '#c6f6ffcc');
  spot(349, 131, 3, 6, 0.95, '#c6f6ffbc');

  // Fine scales that remain fixed as the wings move.
  const data = c.getImageData(0, 0, canvas.width, canvas.height);
  const pixels = data.data;
  let seed = 11;
  for (let i = 0; i < pixels.length; i += 4) {
    if (!pixels[i + 3]) continue;
    seed = (1664525 * seed + 1013904223) >>> 0;
    const shine = 0.84 + seed / 4294967296 * 0.32;
    pixels[i] *= shine;
    pixels[i + 1] *= shine;
    pixels[i + 2] *= shine;
  }
  c.putImageData(data, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Projected x, y and depth in half-second steps. A single introductory
// sweep is followed by a continuous circuit over and behind the flowers.
const route = [
  [-2.15,-1.12,1.8], [-2.50,-0.34,1.7], [-1.42,-1.52,1.9],
  [1.74,-0.48,1.45], [1.58,1.09,1.6], [-0.94,1.78,2.05],
  [-2.04,1.87,1.08], [-1.26,1.94,1.94], [-0.18,2.40,1.91],
  [0.69,2.55,1.48], [1.35,2.43,1.37], [1.87,2.63,0.31],
  [2.21,2.33,-0.12], [2.31,2.40,-0.61], [2.15,2.34,-1.23],
  [1.96,2.12,-1.62], [1.72,2.08,-2.04], [1.52,1.94,-2.26],
  [1.17,1.87,-2.7], [0.68,1.79,-2.81], [0.12,1.75,-2.95],
  [-0.54,1.65,-2.76], [-1.21,1.93,-2.64], [-1.61,2.05,-2.39],
  [-1.90,2.09,-1.66], [-2.19,1.86,-1.12], [-2.31,1.71,0.23],
  [-1.98,2.20,0.94], [-1.62,2.23,1.26], [-1.03,2.12,1.85],
  [-0.33,2.35,1.99], [0.13,2.18,2.03], [0.42,2.10,2.12],
  [0.77,2.19,2.08], [1.16,2.33,1.94], [1.52,2.21,1.80],
  [1.14,2.38,1.62], [-0.94,1.78,2.05], [-2.04,1.87,1.08],
  [-1.26,1.94,1.94],
];
const path = new THREE.CatmullRomCurve3(route.map(([x,y,z]) =>
  new THREE.Vector3(x, (y + z * 0.225) / 0.974, z)
), false, 'catmullrom', 0.42);

// Anticipate turns instead of flipping orientation at a change of direction.
const directions = [
  0.68,-0.62,-1.46,-1.18,0.87,1.48,0.24,-1.37,-1.12,-1.42,
  -1.39,-0.78,-0.96,-0.14,0.66,0.82,0.97,1.12,1.17,1.38,
  1.25,1.12,1.06,1.20,1.41,1.08,0.21,-0.74,-1.16,-1.27,
  -1.36,-0.92,-0.78,-1.17,-1.38,-0.23,0.92,1.48,0.24,-1.37,
];

export function createButterfly() {
  const group = new THREE.Group();
  const wingMat = new THREE.MeshBasicMaterial({
    map: morphoTexture(), alphaTest: 0.4, side: THREE.DoubleSide,
  });
  const wingGeo = new THREE.PlaneGeometry(0.46, 0.54, 10, 10);
  wingGeo.translate(0.23, 0, 0);
  const p = wingGeo.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    p.setZ(i, x * (0.35 * x + 0.33 * y - 0.18));
  }
  const wings = [1, -1].map(sign => {
    const wing = new THREE.Mesh(wingGeo, wingMat);
    wing.scale.x = sign;
    wing.position.set(sign * 0.007, 0.023, 0);
    group.add(wing);
    return wing;
  });

  const velvet = new THREE.MeshPhongMaterial({color: 0x191525, specular: 0x7498b2, shininess: 25});
  const jet = new THREE.MeshBasicMaterial({color: 0x111222});
  const sphere = new THREE.SphereGeometry(1, 12, 10);
  function body(x, y, z, r, length, material = velvet) {
    const piece = new THREE.Mesh(sphere, material);
    piece.scale.set(r, length, r);
    piece.position.set(x, y, z);
    group.add(piece);
  }
  body(0, -0.094, 0, 0.023, 0.126);
  body(0, 0.039, 0, 0.037, 0.082);
  body(0, 0.124, 0, 0.031, 0.035);
  for (const sign of [1, -1]) {
    const end = new THREE.Vector3(sign * 0.102, 0.281, 0.04);
    const feeler = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(sign * 0.008, 0.138, 0),
      new THREE.Vector3(sign * 0.026, 0.237, 0.075),
      end,
    );
    group.add(new THREE.Mesh(new THREE.TubeGeometry(feeler, 10, 0.004, 5), velvet));
    body(sign * 0.021, 0.127, 0.011, 0.014, 0.019, jet);
    body(end.x, end.y, end.z, 0.007, 0.008);
  }

  const facing = new THREE.CubicInterpolant(directions.map((_, i) => i / 2), directions, 1);
  function update(seconds) {
    const t = seconds < 3 ? seconds : 3 + (seconds - 3) % 16;
    const u = t * 2 / (route.length - 1);
    path.getPoint(u, group.position);
    const wave = Math.PI * t / 8;
    const flap = wave * 66 + 0.92 * Math.sin(wave * 9);
    const beat = Math.sin(flap);
    const gliding = 0.5 + 0.5 * Math.cos(wave * 11);
    const lift = 0.42 + (0.84 - gliding * 0.40) * beat;
    wings[0].rotation.y = -lift;
    wings[1].rotation.y = lift;
    wingMat.color.setRGB(0.75 + beat * 0.2, 0.90 + beat * 0.19, 1.12);
    group.position.y += 0.058 * Math.sin(wave * 17) - 0.019 * beat;
    group.position.x += 0.031 * Math.cos(wave * 14);
    group.rotation.set(
      -0.28 - 0.19 * Math.cos(wave * 9) + 0.055 * beat,
      0.38 * Math.cos(wave * 7) + 0.14 * Math.sin(wave * 17),
      facing.evaluate(t)[0] + 0.15 * Math.sin(wave * 8),
      'ZXY',
    );
  }
  update(0);
  return {group, update};
}
