import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { sheet, smooth, randomStream } from './petal.js'

const { sin, cos, abs, PI, exp, sqrt } = Math

export function rose(base, lip) {
  const petals = [], rng = randomStream(base)
  const dark = new THREE.Color(base), pink = new THREE.Color(lip)
  const rim = pink.clone().lerp(new THREE.Color(0xffe5cb), .31)
  for (let i = 0; i < 19; i++) {
    const q = i / 18, core = 1 - q
    const rotation = i * 2.399963 + .18 * rng()
    const span = 1.109 + .69 * core ** 2 + .1 * rng()
    const length = .46 + .074 * sin(q * PI) - .069 * q ** 2 + .033 * rng()
    const bend = .035 + .096 * q + .015 * rng()
    const skew = .035 * (rng() - .5)
    const phase = 6.28 * rng()
    const petal = sheet(9, 14, (t, u) => {
      // The two edges of each petal sit at different radii, so one
      // tucks into the spiral while the other fans out over its neighbour.
      const x = abs(u), flank = x ** 2.6
      const a = rotation + u * span * (.78 + .22 * sqrt(t)) + t * (.14 + .62 * core)
      const body = .024 + .315 * q ** 1.11
      const wave = (.009 * sin(8 * u + phase) + .005 * cos(15 * u - phase)) * (.36 + q)
      const roll = smooth(.57 + .12 * flank, 1, t)
      const curl = bend * roll * (1 - .82 * flank)
      const seam = .019 * sin(4 * u + phase) * q
      const r = (body * (.08 + .92 * sin(t * 1.92)) + curl
        + t * (u * (.034 + .028 * q) + seam - .037 * q * flank + wave * roll))
      const notch = .013 * exp(-90 * (u - skew * 9) ** 2)
      const y = length * (t * (1.15 - .15 * t)) * (1 - .22 * flank)
        - bend * (.12 + .39 * q) * t ** 9 + t ** 3 * (wave + u * skew - notch)
      // Pale rolled edges catch light, with deeper colour at the
      // base, in the trapped folds and under the adjacent petal.
      const exposed = smooth(.56 - q * .08, .99, t)
      const contact = (1 - .46 * flank) * (.44 + .56 * smooth(.02, .41, q + .09))
      const tone = dark.clone().lerp(pink, (.47 + .31 * q) * exposed)
        .lerp(rim, .59 * t ** 16)
      tone.multiplyScalar((.19 + .76 * exposed + .11 * t) * contact * (.98 + .045 * sin(u * 21 + phase)))
      return [sin(a) * r, y, cos(a) * r, tone]
    })
    petals.push(petal)
  }
  return mergeGeometries(petals)
}

export function leaf() {
  const shadow = new THREE.Color(0x061e14), green = new THREE.Color(0x357544)
  const vein = new THREE.Color(0x7f9b4f)
  return sheet(12, 8, (t, u) => {
    const x = abs(u), arch = sin(PI * t) ** .8
    const veinWave = cos(8 * PI * t - 3 * x)
    const width = .205 * arch * (1.2 - .45 * t) * (1 + .055 * veinWave)
    const fold = .091 * x ** 1.4 + .044 * u * sin(5 * t) + .012 * veinWave * x
    const color = shadow.clone().lerp(green, .1 + .58 * t + .18 * veinWave * x)
      .lerp(vein, .32 * (1 - x) ** 14 + .08 * x ** 7)
      .multiplyScalar(.35 + .71 * smooth(.08, .94, t))
    return [width * u + .048 * t ** 2, .88 * t - .43 * t ** 2 + arch * fold,
      .78 * t ** 1.9 - .06 * u * arch, color]
  })
}
