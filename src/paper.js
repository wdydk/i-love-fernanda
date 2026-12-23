import * as THREE from 'three';

const { sin, cos, PI } = Math;
const tau = PI * 2;
const neck = -1.82;
const blend = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);

// Sample the cloth and paper as strips, keeping all pieces of a material in one draw.
function surfaces() {
  const positions = [], colors = [], indices = [];
  function strip(cols, rows, sample) {
    const base = positions.length / 3;
    for (let row = 0; row <= rows; row++) {
      for (let col = 0; col <= cols; col++) {
        const [x, y, z, color] = sample(col / cols, row / rows);
        positions.push(x, y, z);
        colors.push(color.r, color.g, color.b);
        if (row && col) {
          const i = base + row * (cols + 1) + col;
          const j = i - cols - 1;
          indices.push(j - 1, j, i, j - 1, i, i - 1);
        }
      }
    }
  }
  function mesh(specular, shininess) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const material = new THREE.MeshPhongMaterial({
      vertexColors: true, side: THREE.DoubleSide, specular, shininess,
    });
    return new THREE.Mesh(geometry, material);
  }
  return { strip, mesh };
}

function wrap() {
  const paper = surfaces();
  // The pleats continue through the narrow waist into the fluted skirt.
  paper.strip(144, 12, (u, t) => {
    const a = tau * u;
    const pleat = .66 * sin(13 * a + t) + .34 * sin(19 * a - t);
    const r = .347 + .318 * t ** 1.52 + pleat * (.016 + .053 * t);
    const color = blend(0x8c354d, 0xf691ac, t).multiplyScalar(.79 + .19 * pleat - .36 * (1 - t) ** 4);
    return [r * sin(a), neck - t * (.8 + .042 * sin(7 * a) + .022 * pleat), r * cos(a), color];
  });

  // An inner liner hides the gap between the folds and the stems.
  const cone = h => .316 + h * (.573 + .084 * h);
  paper.strip(96, 9, (u, t) => {
    const a = u * tau;
    const h = t * (2.2 + .04 * sin(6 * a));
    const r = cone(h);
    return [r * sin(a), neck + h, r * cos(a), blend(0x832944, 0xe38da3, t * t)];
  });

  // Two offset sets of sheets, each overlapping its neighbour on one side.
  for (let layer = 0; layer < 2; layer++) {
    for (let k = 0; k < 5; k++) {
      const center = tau * (k + .5 * layer) / 5 + .32;
      const sheet = (u, t, border = 0) => {
        const tip = 1 - Math.abs(2 * u - 1);
        const h = t * (2.08 - .16 * layer + .652 * tip + .045 * sin(8 * center));
        const a = center + (u - .5) * (1.86 - .24 * t) + (1 - t) * (.14 - .37 * layer);
        const fold = .021 * sin(4 * PI * u + center) + .013 * sin(9 * PI * u - t * 1.6);
        const r = cone(h) + t * (.032 + layer * .128 + .101 * u + fold + border);
        // Darken the hidden side of the overlap and the pinch behind the ribbon.
        const lap = 1 - (tau / 5) / (1.86 - .24 * t);
        const occlusion = Math.exp(-Math.max(0, u - lap) * 14);
        const shade = .67 + t * .25 + fold * 4.2 - .27 * occlusion - .25 * (1 - t) ** 7;
        const color = border
          ? new THREE.Color(0xffd7dc)
          : blend(layer ? 0xb94f6f : 0xcc6b82, layer ? 0xf59bb3 : 0xffb5c1, t ** 2)
            .multiplyScalar(shade);
        return [r * sin(a), neck + h, r * cos(a), color];
      };
      paper.strip(32, 14, sheet);
      paper.strip(32, 1, (u, t) => sheet(u, .986 + .014 * t, .003));
      paper.strip(1, 14, (u, t) => sheet(.993 + .007 * u, t, .004));
    }
  }
  return paper.mesh(0x211319, 21);
}

function bow() {
  const satin = surfaces();
  const silk = (v, light) => blend(0xe8c3af, 0xfff7eb, light)
    .multiplyScalar(1 - .1 * Math.abs(v) ** 4);
  satin.strip(64, 10, (u, t) => {
    const a = u * tau, v = 2 * t - 1;
    const r = .393 + .014 * sin(PI * t) + .007 * sin(4 * a + v) - .061 * v ** 8 * (1 - .44 * v);
    return [r * sin(a), neck + .107 * v + .017 * sin(3 * a), r * cos(a), silk(v, t)];
  });
  for (const s of [-1, 1]) {
    // The return of each loop twists towards the camera.
    satin.strip(42, 10, (t, u) => {
      const v = 2 * u - 1, arch = sin(PI * t), swing = sin(tau * t);
      const w = .052 + .061 * arch;
      const angle = .48 + .36 * swing;
      const puff = .021 * (1 - v * v) + .008 * sin(PI * 2 * v) * (1 - arch);
      const x = .055 + (.667 + .039 * s) * arch;
      const y = neck + .028 + (.154 + .04 * s) * arch + .163 * swing;
      const z = .414 + .093 * t - .116 * swing + .03 * arch;
      return [s * (x - .032 * v * arch), y + w * v * cos(angle),
        z + w * v * sin(angle) - puff * cos(PI * t), silk(v, .1 + .9 * arch).multiplyScalar(.58 + .43 * arch)];
    });

    // Hanging tails with a small fishtail cut.
    satin.strip(10, 26, (u, q) => {
      const v = 2 * u - 1;
      const t = q * (1 - .118 * (1 - Math.abs(v)));
      const w = .062 + .044 * t;
      const x = .035 + (.325 + s * .058) * t + .066 * sin(t * PI);
      const z = .418 + .22 * t + .067 * sin(t * PI);
      return [s * (x + w * v), neck - (.692 - s * .047) * t + w * v * .38,
        z + w * v * sin(5 * t - 1) * .84 + .023 * (1 - v * v), silk(v, sin(PI * t)).multiplyScalar(.96 - .44 * (1 - t) ** 5)];
    });
  }
  // A softly gathered central knot.
  satin.strip(28, 16, (u, t) => {
    const a = tau * u, v = 2 * t - 1;
    const r = Math.max(0, 1 - v ** 4) ** .35 * (1 + .064 * sin(6 * a + v));
    return [.129 * r * sin(a) + .012 * v, neck + .124 * v, .48 + .115 * r * cos(a), silk(v, .76)];
  });
  return satin.mesh(0x9b8b80, 35);
}

export function createPaper() {
  const group = new THREE.Group();
  group.add(wrap(), bow());
  return group;
}
