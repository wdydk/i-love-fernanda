import * as THREE from 'three'
import {createPaper} from './paper.js'
import {createFlowers} from './flowers.js'
import {createButterfly} from './butterfly.js'

const {sin, cos, min, max, PI, exp} = Math
const ease = (a,b,t) => THREE.MathUtils.smoothstep(t,a,b)
const rgb = h => new THREE.Color(h)

// A fine trail of light follows the butterfly while the bouquet takes shape.
function glitter(butterfly) {
  const n=3950, geo=new THREE.BufferGeometry(), pos=new Float32Array(n*3), palette=new Float32Array(n*3)
  const points=new THREE.BufferAttribute(pos,3)
  points.setUsage(THREE.DynamicDrawUsage)
  geo.setAttribute('position',points)
  geo.setAttribute('color',new THREE.BufferAttribute(palette,3))
  const random=Array.from({length:n},()=>[Math.random(),Math.random()*Math.PI*2,Math.random(),Math.random()])
  const colors=[0xff96c2,0xffedcb,0xffcad7,0xffffff,0x76ccff,0xff82a7].map(rgb)
  for(let i=0;i<n;i++) colors[i%6].toArray(palette,i*3)
  const mat=new THREE.PointsMaterial({transparent:true,blending:THREE.AdditiveBlending,vertexColors:true,depthWrite:false,opacity:.75,size:1.5,sizeAttenuation:false})
  const cloud=new THREE.Points(geo,mat)
  cloud.frustumCulled=false
  const path=Array.from({length:37},()=>new THREE.Vector3())
  function draw(t,level,width) {
    const intro=1-ease(3,3.65,t), count=Math.round(155+intro*(n-155))
    const trail=1.1+intro*.54
    for(let j=path.length-1;j>=0;j--){
      butterfly.update(max(0,t-j*trail/(path.length-1)))
      path[j].copy(butterfly.group.position)
    }
    for(let i=0;i<count;i++){
      const [a,angle,r,k]=random[i], v=(a+t*.78)%1
      if(i<min(1850,155+intro*1695)){
        const j=v*35, b=j|0, p=path[b], q=path[b+1], f=j-b
        const w=(.05+v*.47)*r*(1+.9*intro)
        pos[3*i]=p.x+(q.x-p.x)*f+cos(angle)*w
        pos[3*i+1]=p.y+(q.y-p.y)*f+sin(angle)*w-v*v*.46
        pos[3*i+2]=p.z+(q.z-p.z)*f+.05
      }else{
        const radius=level<.46 ? .35+max(0,level+1.82)*.83 : 2.15*Math.sqrt(max(0,1-((level-.46)/2.58)**2))
        const d=radius*(.65+.62*r)+.52*v
        pos[3*i]=d*cos(angle+t*.5)
        pos[3*i+1]=level+v*(k-.35)*1.55
        pos[3*i+2]=d*sin(angle+t*.5)
      }
    }
    mat.size=max(1.1,width/440)
    mat.opacity=.48+.32*intro
    geo.setDrawRange(0,count)
    points.needsUpdate=true
  }
  return {cloud,draw}
}

export function createScene(canvas){
  const renderer = new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})
  const scene=new THREE.Scene()
  const camera=new THREE.OrthographicCamera(-3,3,3,-3,.1,55)
  const bouquet=new THREE.Group(), paper=createPaper(), flowers=createFlowers()
  const butterfly=createButterfly(), dust=glitter(butterfly)
  bouquet.add(paper,flowers)
  scene.add(bouquet,butterfly.group,dust.cloud)
  scene.add(new THREE.HemisphereLight(0xfffaff,0xffced4,1.47))
  const sun = new THREE.DirectionalLight(0xfff5ea,2.14)
  sun.position.set(-3.2,4.4,5.6)
  const rim = new THREE.DirectionalLight(0xffcee9,1.6)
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
  sun.shadow.intensity=.95
  const cutoff=new THREE.Plane(new THREE.Vector3(0,-1,0),-4)
  renderer.localClippingEnabled=true
  // A dotted texture catches the light on the flowers and the paper.
  const grain={value:1}
  function stipple(shader){
    shader.uniforms.density=grain
    shader.fragmentShader='uniform float density;\n'+shader.fragmentShader.replace(
      '#include <dithering_fragment>',
      `vec2 grid = gl_FragCoord.xy / density;
       float dotLight = 1.0-smoothstep(.05,.52,length(fract(grid+vec2(.23,.18))-.5));
       vec2 id = floor(grid);
       float noise = fract(52.982 * fract(dot(id, vec2(.06711, .005837))));
       gl_FragColor.rgb *= .913 + .175 * dotLight + .104 * noise;
       gl_FragColor.rgb += .041 * dotLight * smoothstep(.29, .97,noise);`
    )
  }
  bouquet.traverse(m=>{
    if(!m.isMesh) return
    m.material.clippingPlanes=[cutoff]
    m.material.clipShadows=true
    m.material.onBeforeCompile=stipple
    m.receiveShadow=true
  })
  let w,h,units,ratio
  function resize(){
    w=canvas.clientWidth; h=canvas.clientHeight
    if(!w||!h) return
    ratio=min(2.4,window.devicePixelRatio||1,1100/max(w,h))
    renderer.setPixelRatio(ratio)
    renderer.setSize(w,h,false)
    units=min(w/5.78,h/6.35)
    grain.value=max(2, Math.round(units*ratio/39))
  }
  resize()
  let spin=0, offset=0, last=0, zoom=0, held=false, dragTime=-10, velocity=0
  function render(t,still=false){
    const dt=max(0,min(.6,t-last))
    last=t
    if(!held) {
      const speed=.33+.33*(1-ease(4,6,t))+.20*(1-ease(13,14,t))*ease(6,8,t)
      spin+=dt*speed*ease(0,1.8,t-dragTime)
      offset+=dt*velocity
      velocity*=exp(-dt*4.7)
    }
    const approach=ease(6.1,8.96,t)*(1-ease(11.34,13.48,t))
    zoom += ((held ? 0 : approach * ease(.4,1.8,t-dragTime)) - zoom) * (1 - exp(-dt*18))
    const angle=.265+zoom*1.21
    const focus=.088+zoom*.42
    const scale=units*(1+zoom*1.8)
    camera.position.set(0,focus+sin(angle)*12,cos(angle)*12)
    camera.lookAt(0,focus,0)
    camera.top=h/(2*scale);camera.bottom=-camera.top
    camera.right=w/(2*scale);camera.left=-camera.right
    camera.updateProjectionMatrix()
    cutoff.constant=t<.7?-3.1:t<2.32?-2.92+3.62*(t-.7)/1.62:.7+2.62*(t-2.32)/.91
    flowers.visible=t>2.31
    flowers.position.y=.18; flowers.scale.setScalar(.22+.65*ease(2.31,3.19,t))
    bouquet.rotation.y=(still?0:spin-2.67)+offset
    bouquet.visible=t>.7
    butterfly.group.visible=true
    dust.cloud.visible=!still
    if(!still) dust.draw(t,cutoff.constant,units*5.78)
    else butterfly.update(5.3)
    renderer.render(scene,camera)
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
  function reset(){zoom=0;spin=0;last=0;offset=0;velocity=0;dragTime=-10}
  return {render,reset,resize}
}
