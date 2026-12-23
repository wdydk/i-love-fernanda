import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const {sin,cos,pow,PI,abs,max} = Math
const TAU = 2 * PI, V = THREE.Vector3, C = THREE.Color
const up = new V(0,1,0)
const cap = n => Math.min(1,max(0,n))
const smooth = (a,b,x) => {let k = cap((x-a)/(b-a)); return k*k*(3-2*k)}
function randomStream(seed) {
  return () => (seed = Math.imul(seed,1664525)+1013904223 >>> 0) / 4294967296
}

// Each petal is a curved sheet with a midrib, gently rippled edges and a rolled lip.
function sheet(rows, cols, sample) {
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

function stargazerTexture(){
  const W=384,H=640
  const canvas=document.createElement('canvas')
  canvas.width=W;canvas.height=H
  const ctx=canvas.getContext('2d')
  const img=ctx.createImageData(W,H)
  const rng=randomStream(55)
  for(let j=0;j<H;j++) for(let i=0;i<W;i++){
    const t=1-j/H, u=i*2/W-1, x=abs(u)
    const fine=sin(85*u+5*sin(5*t+u)+t*4)+.5*sin(224*u+11*t)
    const streak = .042*fine + .035*sin(u*26+5*t)+.028*(rng()-.5)
    const margin = .19 + .16*sin(t*4) + .57*pow(x,2.3)+.5*pow(t,4) + streak
    const pale = smooth(.28,1.0,margin)
    const rim = smooth(.81,1,x+streak*.2)
    const gold = smooth(.13,0,t) + .57*smooth(.44,0,t)*smooth(.21,0,x)
    const rib = Math.exp(-x*x*1500)*sin(PI*t)
    const v=(j*W+i)*4
    img.data[v]=195 + 67*pale + 12*rim + 12*gold + 35*streak + 30*rib
    img.data[v+1]=5 + 203*pale + 42*rim + 161*gold + 78*streak + 65*rib
    img.data[v+2]=86 + 147*pale + 29*rim + 22*gold + 97*streak + 46*rib
    img.data[v+3]=255
  }
  ctx.putImageData(img,0,0)
  for(let k=0;k<125;k++){
    const x=(.06+rng()*.78)*(k%2?1:-1)
    const t=.22+.49*rng()-.13*x*x
    const r=1.55+rng()*5.4
    ctx.fillStyle='rgba(117,0,53,'+(.36+.55*rng())+')'
    ctx.beginPath()
    ctx.ellipse((x+1)*W*.5,H*(1-t),r*.8,r*1.24,x*.22,0,TAU)
    ctx.fill()
    if(k%5===0) {
      ctx.fillStyle='#fff1d9'
      ctx.beginPath()
      ctx.arc((x+1)*W*.5-r*.45,H*(1-t)-r*.7,r*.7,0,TAU)
      ctx.fill()
    }
  }
  const map=new THREE.CanvasTexture(canvas)
  map.colorSpace=THREE.SRGBColorSpace
  return map
}

function lily() {
  const petals=[], organs=[]
  function paint(geo,hex){
    const p=geo.getAttribute('position'), colors=[],c=new C(hex)
    for(let i=0;i<p.count;i++){
      const light=.65+.46*smooth(0,.48,p.getY(i))
      colors.push(c.r*light,c.g*light,c.b*light)
    }
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
    organs.push(geo)
  }
  for(let k=0;k<6;k++){
    const inner=k%2
    const length=.868+.04*sin(k*3.44)
    const width=inner?.316:.26
    const g=sheet(22,14,(t,u)=>{
      const x=abs(u), arch=pow(sin(PI*t),.8), w=width*(.034+arch*(.84+.31*t))
      const curl=pow(t,4.5), edge=x*x
      const z=.015+length*(t-.1*sin(PI*t)-.06*curl)+.026*sin(k+t*3)*u
      const y=.41*sin(2.1*t+.04)+.09*inner*arch-(.27-.095*inner)*curl
        +arch*(.091*edge-.024*Math.exp(-x*x*70)+.021*x*sin(18*t+4*u+k))+.055*u*sin(t*5+k)
      const shade=(.50+.62*smooth(0,.6,t))*(1-.13*(1-inner)*arch+.08*cos(u*8+1))
      return [u*w+.058*sin(4*t+k)*t,y,z,new C(shade,shade,shade)]
    })
    petals.push(g.rotateY(k*TAU/6))
  }
  for(let k=0;k<=6;k++){
    const angle=TAU*(k+.27)/6, middle=k===6
    const h=middle?.716:.54+.052*cos(4*k)
    const pt=t=>{
      const d=middle?.045*t:.035+t*.099+.21*t*t
      return new V(d*sin(angle),h*(1.22*t-.22*t*t),d*cos(angle))
    }
    const tube=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([pt(0),pt(.4),pt(.75),pt(1)]),9,middle?.019:.012,6,false)
    paint(tube,middle?0xdde491:0xe7e395)
    const tip=pt(1)
    const head=new THREE.SphereGeometry(1,10,7).scale(middle?.046:.084,.036,.033)
    head.rotateZ(.36*sin(k*4)).rotateY(angle+.34).translate(...tip.toArray())
    paint(head,middle?0xff849f:0xcd601a)
  }
  return [mergeGeometries(petals),mergeGeometries(organs)]
}

function rose(base,lip){
  const petals=[]
  for(let k=0;k<18;k++){
    const q=k/17, inner=1-q, turn=2.39996*k+.13*sin(k*3.7)
    const span=1.5-.67*q
    const p=sheet(8,14,(t,u)=>{
      const theta=u*span+.43*inner*t+.06*sin(3*t+turn)
      const edge=pow(abs(u),2.6), arch=1-.22*edge
      const curl=smooth(.63,1,t)*(.12*q+.025)
      const r=(.018+.308*q*(.47+.53*t)+.062*t+curl)*arch
         +.06*u*(.45+inner)+.016*sin(4*t+turn)*q
      const y=(.48+.07*sin(PI*q)-.147*q*q)*(t*1.07-.07*t*t)*arch
        -.50*curl-.057*q*pow(t,5)*u+.014*sin(7*u+turn)*t*t+.017*sin(k*5)
      const tone=smooth(.55,1,t)*(.55+.32*q)+.13*smooth(.92,1,t)
      const color=new C(base).lerp(new C(lip),tone).multiplyScalar((.21+.74*t)*(1-.29*edge))
      return [sin(theta)*r,y,cos(theta)*r,color]
    })
    petals.push(p.rotateY(turn))
  }
  return mergeGeometries(petals)
}

function leaf(){
  return sheet(12,6,(t,u)=>{
    const v=pow(sin(t*PI),.76), x=abs(u)
    return [.21*u*v,.84*t-.38*t*t+.09*v*x,.78*t*t+.016*cos(18*t)*v*x,
      new C(0x08251b).lerp(new C(0x639356),t*.42+.18*(1-x)+.15*sin(26*t-2*x))]
  })
}

const material = (extra={}) => new THREE.MeshPhongMaterial({
  side:THREE.DoubleSide, vertexColors:true, specular:0x281b1c, shininess:24, ...extra
})

export function createFlowers(){
  const dome=new THREE.Group(), rng=randomStream(317)
  const [petals,organs]=lily(), green=leaf()
  const roses=[rose(0x781633,0xe4857e),rose(0x9f233b,0xffaa98),rose(0x945437,0xffd7a6)]
  const baseMaterial=material(), lilyMaterial=material({map:stargazerTexture(),specular:0x392329})
  const bloomMatrices=[], roseMatrices=[[],[],[]], foliage=[]
  function place(polar,az,radius,size){
    const axis=new V(sin(polar)*sin(az),cos(polar),sin(polar)*cos(az))
    const pos=axis.clone().multiplyScalar(radius)
    pos.y+=.49
    const q=new THREE.Quaternion().setFromUnitVectors(up,axis)
    q.multiply(new THREE.Quaternion().setFromAxisAngle(up,rng()*TAU))
    return new THREE.Matrix4().compose(pos,q,new V(size,size,size))
  }
  function ring(n,polar,phase,type){
    for(let i=0;i<n;i++){
      const az=TAU*i/n+phase
      const tilt=polar+.043*(rng()-.5)
      const scale=.95+.1*rng()
      if(type==='lily'){
        bloomMatrices.push(place(tilt,az,2.0+(.055*rng()),n===1?1.17:scale))
      }else if(type==='rose'){
        roseMatrices[(i%3+Math.round(phase*3))%3].push(place(tilt,az,1.65+.06*rng(),scale*1.16))
      }else foliage.push(place(tilt,az,1.395+.12*rng(),scale*.80))
    }
  }
  ring(1,0,0,'lily')
  ring(6,.772,0,'lily')
  ring(8,1.32,.34,'lily')
  ring(6,.46,PI/6,'rose')
  ring(6,.87,PI/6,'rose')
  ring(12,1.17,.015,'rose')
  ring(12,1.44,.25,'rose')
  for(let i=0;i<7;i++) ring(6+i*3,.28+i*.21,i*1.4,'leaf')
  function add(geometry,mat,transforms){
    const obj=new THREE.InstancedMesh(geometry,mat,transforms.length)
    transforms.forEach((x,i)=>obj.setMatrixAt(i,x))
    obj.castShadow=true;obj.receiveShadow=true
    dome.add(obj)
  }
  add(petals,lilyMaterial,bloomMatrices)
  add(organs,baseMaterial,bloomMatrices)
  roses.forEach((g,i)=>add(g,baseMaterial,roseMatrices[i]))
  add(green,baseMaterial,foliage)
  const core=new THREE.Mesh(new THREE.SphereGeometry(1.77,32,20,0,TAU,0,PI*.56),new THREE.MeshLambertMaterial({color:0x0d2715}))
  core.position.y=.49
  dome.add(core)
  return dome
}
