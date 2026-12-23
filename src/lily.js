import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { sheet, smooth, randomStream } from './petal.js'

const {sin, cos, pow, PI, abs, exp} = Math
const TAU = 2 * PI, V = THREE.Vector3, C = THREE.Color

export function stargazerTexture(){
  const W=512,H=768, rng=randomStream(55)
  const canvas=document.createElement('canvas')
  canvas.width=W;canvas.height=H
  const ctx=canvas.getContext('2d')
  const img=ctx.createImageData(W,H)
  for(let j=0;j<H;j++) for(let i=0;i<W;i++){
    const t=1-j/H, u=i*2/W-1, x=abs(u)
    const v=u*(1+.085*sin(5*t))+.018*sin(8*t+u*5)
    const fine=sin(105*v+4*t)+.5*sin(242*v-7*t)+.5*sin(376*v+5*t)
    const streak=.024*fine+.044*sin(v*31+3*t)+.05*(rng()-.5)
    const pale=smooth(.03,.94,.13+.79*pow(x,1.91)+.51*pow(t,3)+streak+.047*sin(t*13+u))
    const rim=smooth(.72,1,x+streak*.56)
    const gold=smooth(.18,.045,t)+.52*smooth(.45,.09,t)*smooth(.23,.025,x)
    const rib=exp(-x*x*730)*sin(PI*t)
    const shade=exp(-pow(x-.065,2)*1100)*sin(PI*t)
    const p=(j*W+i)*4
    img.data[p]=204+55*pale+15*rim+15*gold+106*streak+36*rib-21*shade
    img.data[p+1]=15+191*pale+49*rim+170*gold+105*streak+85*rib-15*shade
    img.data[p+2]=89+139*pale+29*rim+31*gold+115*streak+59*rib-19*shade
    img.data[p+3]=255
  }
  ctx.putImageData(img,0,0)
  function fleck(x,y,r,h,angle,color){
    ctx.fillStyle=color
    ctx.beginPath()
    ctx.ellipse(x,y,r,h,angle,0,TAU)
    ctx.fill()
  }
  for(let k=0;k<167;k++){
    const u=(.06+rng()*.69)*(k%2?1:-1)
    const t=.19+.54*rng()-.21*u*u, x=(u+1)*W*.5,y=H*(1-t)
    const r=1.5+pow(rng(),2)*6.8, h=r*(1.2+rng()*.7)
    fleck(x,y,r,h,u*.31,'rgba(110,0,47,'+(.36+.55*rng())+')')
    fleck(x-r*.31,y-h*.63,r*.61,h*.44,u*.31,'rgba(255,179,197,.56)')
  }
  for(let k=0;k<18;k++){
    const x=(.19+.62*rng())*W,y=(.22+.54*rng())*H,r=3+rng()*7
    const drop=ctx.createRadialGradient(x-r*.35,y-r*.55,0,x,y,r)
    drop.addColorStop(0,'#fff')
    drop.addColorStop(.33,'#fff4f588')
    drop.addColorStop(.56,'#86003544')
    drop.addColorStop(.90,'#ffdee4bb')
    drop.addColorStop(1,'#b2235455')
    fleck(x,y,r,r,0,drop)
  }
  const map=new THREE.CanvasTexture(canvas)
  map.colorSpace=THREE.SRGBColorSpace
  return map
}

export function lily() {
  const petals=[], organs=[], rng=randomStream(107)
  function paint(geo,hex,roughness=0){
    const p=geo.getAttribute('position'), colors=[],c=new C(hex)
    for(let i=0;i<p.count;i++){
      const light=(.57+.53*smooth(0,.48,p.getY(i)))*(1+roughness*(rng()-.5))
      colors.push(c.r*light,c.g*light,c.b*light)
    }
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
    organs.push(geo)
  }
  for(let k=0;k<6;k++){
    const inner=k%2, phase=2.4*k
    const length=.877+.046*sin(k*3.44)
    const width=inner?.332:.272
    const turn=k*TAU/6+.052*sin(phase)
    function surface(t,u) {
      const x=abs(u), arch=pow(sin(PI*t),.86)
      const edge=x*x, wave=sin(22*t+phase+4*u)+.42*sin(41*t+u+phase)
      const w=width*(.017+arch*(.82+.35*t+.041*wave*edge))
      const curl=pow(t,4.4)
      const z=.015+length*(t-.095*sin(PI*t)-.085*curl)+arch*(.033*sin(phase+t*3)*u-.027*edge)
      const y=.418*sin(2.13*t+.04)+.12*inner*arch-(.259-.084*inner+.073*sin(phase))*curl
        +arch*(.089*edge-.026*exp(-x*x*67)+.028*edge*wave+.048*u*sin(t*4+phase))
        +.058*sin(phase+1)*t
      const shade=(.45+.65*smooth(0,.57,t))*(1-.09*(1-inner)*arch+.055*cos(u*8+1))
      return [u*w+.065*sin(3.6*t+k)*t,y,z,new C(shade,shade,shade)]
    }
    petals.push(sheet(26,18,surface).rotateY(turn))
    for(let j=0;j<3;j++){
      const [x,y,z]=surface(.4+rng()*.4,.95*(rng()-.5))
      const r=.006+.011*rng()
      paint(new THREE.SphereGeometry(r,6,5).translate(x,y+.002,z).rotateY(turn),0xffe5ef)
    }
  }
  for(let k=0;k<=6;k++){
    const angle=TAU*(k+.29)/6+.073*sin(3.4*k), middle=k===6
    const h=middle?.708:.554+.056*cos(4*k)
    const pt=t=>{
      const d=middle?.061*t:.024+t*.089+(.209+.036*sin(4*k))*t*t
      return new V(d*sin(angle)+.028*sin(t*PI+k)*t,h*(1.37*t-.37*t*t),d*cos(angle))
    }
    const tube=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([pt(0),pt(.4),pt(.75),pt(1)]),10,middle?.02:.012,6,false)
    paint(tube,middle?0xc8d98b:0xe7e69e)
    const tip=pt(1)
    if(middle){
      for(let i=0;i<3;i++){
        const a=i*TAU/3
        paint(new THREE.SphereGeometry(.029,8,5).translate(tip.x+.023*sin(a),tip.y,tip.z+.023*cos(a)),0xff9b9d)
      }
    } else {
      // Each pollen sac has a convex back and a darker longitudinal seam.
      for(const sign of [-1,1]){
        const sac=new THREE.SphereGeometry(1,9,7).scale(.095,.025,.018)
        const p=sac.getAttribute('position')
        for(let i=0;i<p.count;i++){
          const q=p.getX(i)/.095
          p.setY(i,p.getY(i)-.021*q*q)
          p.setZ(i,p.getZ(i)+sign*.014+.011*q*q)
        }
        sac.computeVertexNormals()
        sac.rotateZ(.48*sin(k*4)).rotateY(angle+.41*cos(k*5)).translate(...tip.toArray())
        paint(sac,sign<0?0xe98522:0xbd4a0f,.65)
      }
    }
  }
  return [mergeGeometries(petals),mergeGeometries(organs)]
}
