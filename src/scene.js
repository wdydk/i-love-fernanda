import * as THREE from 'three'
import {createPaper} from './paper.js'
import {createFlowers} from './flowers.js'
import {createButterfly, flight} from './butterfly.js'
import {createPixels} from './pixels.js'
import {randomStream} from './petal.js'

const {sin, cos, min, max, exp} = Math
const ease = (a,b,t) => THREE.MathUtils.smoothstep(t,a,b)

// A few smaller sparks stay airborne, continuing after the flowers have formed.
function glitter(){
  const n=540, rng=randomStream(334)
  const xyz=new THREE.BufferAttribute(new Float32Array(n*3),3)
  const colors=new THREE.BufferAttribute(new Float32Array(n*3),3)
  const spark=Array.from({length:n},(_,i)=>{
    const tint=new THREE.Color([0xffafcf,0xffecbb,0x7adbff,0xcbefff][i%4])
    colors.setXYZ(i,tint.r,tint.g,tint.b)
    return [rng(),rng()*6.283,rng()]
  })
  const geo=new THREE.BufferGeometry()
  geo.setAttribute('position',xyz.setUsage(THREE.DynamicDrawUsage))
  geo.setAttribute('color',colors)
  const mat=new THREE.PointsMaterial({
    vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,
    depthWrite:false,opacity:.67,sizeAttenuation:false
  })
  const cloud=new THREE.Points(geo,mat), p=new THREE.Vector3()
  cloud.frustumCulled=false
  function draw(time,units,zoom){
    const intro=1-ease(5.2,6.25,time), count=Math.floor(80+(n-80)*intro)
    for(let i=0;i<count;i++){
      const [seed,angle,r]=spark[i], t=(time*.92+seed)%1
      flight(max(0,time-t*(.61+.48*intro)),p,zoom)
      const spread=r*(.08+t*(.22+.16*intro))
      xyz.setXYZ(i,p.x+spread*cos(angle),p.y+spread*sin(angle)-t*t*.33,-.6)
    }
    mat.size=max(1.18,units/54)
    mat.opacity=.53+.15*intro
    geo.setDrawRange(0,count)
    xyz.needsUpdate=true
  }
  return {cloud,draw}
}

export function createScene(canvas){
  const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})
  renderer.autoClear=false
  renderer.setClearColor(0x000000,0)
  const scene=new THREE.Scene()
  const camera=new THREE.OrthographicCamera(-3,3,3,-3,.1,55)
  const bouquet=new THREE.Group(), flowers=createFlowers(), pixels=createPixels()
  flowers.position.y=.18
  flowers.scale.setScalar(.87)
  bouquet.add(createPaper(),flowers)
  scene.add(bouquet)
  scene.add(new THREE.HemisphereLight(0xfffaff,0xffc6ce,1.14))
  const sun = new THREE.DirectionalLight(0xfff8ee,2.58)
  sun.position.set(-3.2,5.2,5.6)
  const rim = new THREE.DirectionalLight(0xffe1f0,1.76)
  rim.position.set(3.5,4,-3)
  scene.add(sun,rim)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=THREE.PCFShadowMap
  sun.castShadow=true
  sun.shadow.mapSize.set(1024,1024)
  Object.assign(sun.shadow.camera,{left:-3,right:3,top:3,bottom:-3,near:2,far:15})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias=-.00025
  sun.shadow.normalBias=.012
  sun.shadow.intensity=.93
  bouquet.traverse(m=>{if(m.isMesh)m.receiveShadow=true})

  const sky=new THREE.Scene(), hoverCam=camera.clone()
  const butterfly=createButterfly(), dust=glitter()
  hoverCam.position.z=8
  sky.add(butterfly.group,dust.cloud,new THREE.HemisphereLight(0xfffaff,0xcac7ff,2))

  let w,h,units,invalidated=true
  function resize(){
    w=canvas.clientWidth; h=canvas.clientHeight
    if(!w||!h) return
    const ratio=min(2.4,window.devicePixelRatio||1,1200/max(w,h))
    renderer.setPixelRatio(ratio)
    renderer.setSize(w,h,false)
    units=min(w/5.76,h/6.68)
    hoverCam.top=h/(2*units);hoverCam.bottom=-hoverCam.top
    hoverCam.right=w/(2*units);hoverCam.left=-hoverCam.right
    hoverCam.updateProjectionMatrix()
    pixels.resize(w,h,units,ratio)
    invalidated=true
  }
  resize()
  let spin=0, offset=0, last=0, zoom=0, held=false, dragTime=-10, velocity=0
  function render(t,still=false){
    if(!units)return
    const dt=max(0,min(.6,t-last))
    last=t
    if(!held) {
      const speed=(.27+.27*(1-ease(12,16,t)))*ease(5.15,6.48,t)
      spin+=dt*speed*ease(0,1.8,t-dragTime)
      offset+=dt*velocity
      velocity*=exp(-dt*4.7)
    }
    const approach=ease(7.45,10.15,t)*(1-ease(12.05,14.7,t))
    zoom+=((held?0:approach*ease(.4,1.8,t-dragTime))-zoom)*(1-exp(-dt*18))
    const angle=.278+zoom*1.197
    const focus=.32+zoom*.765
    const scale=units*(1+zoom*1.52)
    camera.position.set(0,focus+sin(angle)*12,cos(angle)*12)
    camera.lookAt(0,focus,0)
    camera.top=h/(2*scale);camera.bottom=-camera.top
    camera.right=w/(2*scale);camera.left=-camera.right
    camera.updateProjectionMatrix()
    const rotation=(still?0:spin)+offset
    const changed=invalidated||rotation!==bouquet.rotation.y||zoom>0||t>5.15
    bouquet.rotation.y=rotation
    pixels.draw(renderer,scene,camera,t,changed)
    invalidated=false
    // Separate projection keeps the butterfly attached to the top of
    // the flowers, including throughout the overhead close-up.
    dust.cloud.visible=!still
    if(!still)dust.draw(t,units,zoom)
    butterfly.update(still?6.18:t,zoom)
    renderer.clearDepth()
    renderer.render(sky,hoverCam)
    canvas.parentNode.style.setProperty('--close',zoom.toFixed(3))
  }
  let pointerX=0, prev=0
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary)return
    canvas.setPointerCapture(e.pointerId)
    pointerX=e.clientX;prev=e.timeStamp
    held=true;velocity=0
    dragTime=last
  })
  canvas.addEventListener('pointermove',e=>{
    if(!held||!e.isPrimary)return
    const dx=(e.clientX-pointerX)/units*.75
    offset+=dx
    velocity=max(-6,min(6,dx*1000/max(10,e.timeStamp-prev)))
    pointerX=e.clientX
    prev=e.timeStamp
    dragTime=last
  })
  canvas.addEventListener('lostpointercapture',()=>{held=false;dragTime=last})
  function reset(){invalidated=true;zoom=0;spin=0;last=0;offset=0;velocity=0;dragTime=-10}
  return {render,reset,resize}
}
