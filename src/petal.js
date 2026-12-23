import * as THREE from 'three'

const cap = n => Math.min(1,Math.max(0,n))
export const smooth = (a,b,x) => {let k = cap((x-a)/(b-a)); return k*k*(3-2*k)}
export function randomStream(seed) {
  return () => (seed = Math.imul(seed,1664525)+1013904223 >>> 0) / 4294967296
}

// Each petal is a curved sheet with a midrib, gently rippled edges and a rolled lip.
export function sheet(rows, cols, sample) {
  const xyz=[], colors=[], uv=[], index=[]
  for(let j=0;j<=rows;j++) for(let i=0;i<=cols;i++){
    const t=j/rows, u=i/cols
    const [x,y,z,colour]=sample(t,2*u-1)
    xyz.push(x,y,z)
    colors.push(colour.r,colour.g,colour.b)
    uv.push(u,t)
    if (i && j) {
      const d=j*(cols+1)+i,c=d-1,b=d-cols-1,a=b-1
      index.push(a,b,c,c,b,d)
    }
  }
  const geom=new THREE.BufferGeometry()
  geom.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3))
  geom.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
  geom.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
  geom.setIndex(index)
  geom.computeVertexNormals()
  return geom
}
