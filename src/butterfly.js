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

// Projected world coordinates, at half-second intervals, in the same
// reference frame as the squares the wings release.
const sweep = new THREE.CatmullRomCurve3([
  [-2.03,-.45],[-2.2,-1.10],[-.48,-1.52],[1.51,-.83],[2.19,.45],
  [1.23,.90],[-.41,1.10],[-1.99,1.19],[-1.29,2.01],[.20,2.52],
  [1.52,2.19],[1.91,2.02]
].map(([x,y])=>new THREE.Vector3(x,y,0)),false,'catmullrom',.41)

// Once the last petals have formed, hover in front of the crown. There
// is no wraparound or return to the entrance point.
export function flight(t, out, close=0){
  const tt = Math.max(0,t-5.5)
  if(t<5.5) sweep.getPoint(t/5.5, out)
  else {
    const x = 1.91*Math.cos(.84*tt) + .13*Math.sin(2.7*tt)
    const height = 2.735-.16*x*x + .103*Math.sin(2.31*tt)
    out.set(x*(1-.24*close),height*(1-close)+close*(2.13-.14*x*x),0)
  }
  out.y += .078*Math.sin(t*6.74)+.021*Math.sin(t*24)
  // Leave space for the tips of the fully extended wings on tall screens.
  if(out.y>2.74) out.y=2.74+.064*Math.tanh((out.y-2.74)/.064)
  out.x += .048*Math.sin(t*4.81)
  return out
}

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

  const ahead = new THREE.Vector3()
  function update(t, close=0) {
    flight(t,group.position,close)
    flight(t+.12,ahead,close)
    const beat = Math.sin(23*t+1.05*Math.sin(t*3.65))
    const lift = .48+(.63+.09*Math.sin(3*t))*beat
    wings[0].rotation.y = -lift
    wings[1].rotation.y = lift
    wingMat.color.setRGB(.94+beat*.10,1.09+beat*.10,1.25)
    const turn = -1.14*Math.tanh(7*(ahead.x-group.position.x))
    group.rotation.set(
      -.29-.23*Math.cos(2.11*t)+.07*beat,
      .32*Math.cos(t*2.21)+.12*Math.sin(6*t),
      turn+.17*Math.sin(t*2.68),
      'ZXY')
    group.scale.setScalar(1.04+.062*Math.sin(t*2.45))
  }
  update(0)
  return {group,update}
}
