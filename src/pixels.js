import * as THREE from 'three'
import { flight } from './butterfly.js'
import { randomStream } from './petal.js'

// A 256-colour palette: sixteen hand-picked ramps with sixteen steps each.
// Precompute the best match in a 5-bit RGB cube for a single lookup per pixel.
function palette() {
  const ramps = [
    [0x26111c,0x9b0036,0xff6b9e],[0x390c22,0xcd064d,0xff96b8],
    [0x45122b,0xb12259,0xffcfdf],[0x210f20,0x843650,0xf494ac],
    [0x200e16,0x864152,0xf6b7ce],[0x261620,0xa15469,0xffcbd8],
    [0x30101d,0xb15c69,0xffd3ce],[0x27111c,0x7a2839,0xf7898c],
    [0x231314,0x894747,0xffb5a5],[0x200e11,0x904c35,0xf8b087],
    [0x1b1516,0x855740,0xffddac],[0x201a13,0x81684c,0xffedc8],
    [0x35180a,0xb3460c,0xf5a540],[0x142011,0x7a853e,0xfff8ac],
    [0x05140f,0x163e23,0x77a94d],[0x271c26,0xc19b9d,0xfffbff]
  ]
  const colors = []
  for(const ramp of ramps) for(let i=0;i<16;i++){
    const j=i<8?0:1, f=j?(i-8)/7:i/8
    colors.push([16,8,0].map(k=>Math.round((ramp[j]>>k&255)*(1-f)+(ramp[j+1]>>k&255)*f)))
  }
  const pixels=new Uint8Array(32*32*32*4)
  for(let i=0;i<32768;i++){
    const r=(i&31)*255/31, g=(i>>5&31)*255/31,b=(i>>10)*255/31
    let best=1e6, choice
    for(let j=0;j<colors.length;j++){
      const c=colors[j]
      const d=(r-c[0])**2 + 1.28*(g-c[1])**2 + .81*(b-c[2])**2
      if(d<best){best=d;choice=c}
    }
    pixels.set(choice,4*i)
    pixels[4*i+3]=255
  }
  const lut=new THREE.DataTexture(pixels,1024,32)
  lut.needsUpdate=true
  return lut
}

// Each square has a destination on the 3D render. The first sweep wraps the
// stems, the second paints the lower flowers, the third fills in the crown.
function choreography(cols,rows,span) {
  const rng=randomStream(228), v=new THREE.Vector3()
  const count=cols*rows
  const timing=new Float32Array(4*count)
  const uv=new Float32Array(3*count)
  for(let i=0;i<count;i++){
    const u=((i%cols)+.5)/cols, w=(Math.floor(i/cols)+.5)/rows
    const x=(u-.5)*span.x, y=(w-.5)*span.y
    const seed=rng(), arc=y+.16*x*x+.12*Math.sin(4*x+2*y)+.24*(seed-.5)
    let start
    if(y<.02+.12*Math.sin(3*x)+.15*seed){
      start=.21+1.72*Math.max(0,(y+3.08)/3.25)+.045*x
    } else if(arc<1.46) {
      start=2.65-.335*x+.11*y+.045*Math.sin(6*x)
    } else {
      start=4.43+.326*x+.11*(y-1.6)+.045*Math.sin(7*x)
    }
    start=Math.max(.025,start+.24*(rng()-.5))
    flight(start,v)
    const duration=.34+.31*rng()+.065*Math.hypot(x-v.x,y-v.y)
    timing.set([v.x,v.y,start,duration],i*4)
    uv.set([u,w,seed],i*3)
  }
  const tex=new THREE.DataTexture(timing,cols,rows,THREE.RGBAFormat,THREE.FloatType)
  tex.needsUpdate=true
  return {tex,uv}
}

const fragment = `
  uniform sampler2D image, colors, timings;
  uniform float time;
  uniform vec2 grid;
  varying vec2 coord;
  void main(){
    vec2 cell = floor(coord * grid);
    vec2 center = (cell+.5) / grid;
    vec4 c = texture2D(image,center);
    if(c.a < .33 || dot(c.rgb,c.rgb)<.000001) discard;
    float glow = .0;
    if(time<6.5){
      vec4 motion = texture2D(timings,center);
      float age = time - motion.z - motion.w;
      if(age < 0.) discard;
      glow = .72 * (1.-smoothstep(0.,.25,age));
    }
    vec3 srgb = linearToOutputTexel(vec4(c.rgb/max(c.a,.5),1.)).rgb;
    // Small ordered variations separate the petal folds and preserve
    // the sparkle of the reference's digital print at any screen density.
    vec2 bit = mod(cell,2.);
    float checker = mod(bit.x+bit.y,2.)-.5;
    float rand = fract(52.982 * fract(dot(cell, vec2(.06711,.005837))))-.5;
    float d = checker*.033 + rand*.074;
    vec3 key=floor(clamp(srgb + d,0.,1.)*31.+.5);
    vec2 uv=vec2(key.r+32.*key.g+.5,key.b+.5)/vec2(1024.,32.);
    vec3 col=texture2D(colors,uv).rgb;
    col = mix(col,vec3(1.,.87,.91),glow);
    gl_FragColor=vec4(col,1.);
  }
`

const vertex = `
  uniform sampler2D image, timings;
  uniform float time, dotSize;
  uniform vec2 span;
  varying vec4 tint;
  void main(){
    vec2 uv = position.xy;
    vec4 motion=texture2D(timings,uv);
    float p = (time-motion.z)/motion.w;
    float seed=position.z;
    vec4 c=texture2D(image,uv);
    if(p<0. || p>=1. || c.a<.33 || dot(c.rgb,c.rgb)<.000001){
      gl_Position=vec4(3.,3.,0.,1.);
      gl_PointSize=1.;
      return;
    }
    vec2 dest=(uv-.5)*span;
    vec2 xy=mix(motion.xy,dest,p*p*(3.-2.*p));
    float phase=seed*125.;
    float radius=sin(3.14159*p)*(.12+.58*seed);
    xy+=radius*vec2(cos(phase+p*4.),sin(phase+p*4.)+.18);
    gl_Position=vec4(2.*xy/span,0.,1.);
    gl_PointSize=max(1.,dotSize*(.45+seed*.45+.35*p));
    vec3 petal=sqrt(c.rgb);
    vec3 light=mix(vec3(.30,.81,1.),vec3(1.,.78,.9),smoothstep(.04,.49,p));
    tint=vec4(mix(light,petal,.48*p),(.24+.60*seed)*smoothstep(0.,.23,p));
  }
`

export function createPixels(){
  const target=new THREE.WebGLRenderTarget(1,1,{minFilter:THREE.LinearFilter})
  const plane=new THREE.Scene(), camera=new THREE.Camera()
  const uniforms={
    image:{value:target.texture},colors:{value:palette()},timings:{value:null},
    grid:{value:new THREE.Vector2()},span:{value:new THREE.Vector2()},
    time:{value:0},dotSize:{value:1}
  }
  const base=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
    uniforms,depthWrite:false,depthTest:false,fragmentShader:fragment,
    vertexShader:'varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}'
  }))
  const specks=new THREE.Points(new THREE.BufferGeometry(),new THREE.ShaderMaterial({
    uniforms,depthWrite:false,depthTest:false,transparent:true,vertexShader:vertex,
    fragmentShader:'varying vec4 tint;void main(){gl_FragColor=tint;}'
  }))
  base.frustumCulled=specks.frustumCulled=false
  plane.add(base,specks)
  function resize(width,height,scale,dpr){
    const cols=Math.round(width*43/scale), rows=Math.round(height*43/scale)
    const grid=uniforms.grid.value
    uniforms.dotSize.value=scale*dpr/43
    if(grid.x===cols && grid.y===rows) return
    grid.set(cols,rows)
    const span=uniforms.span.value.set(width/scale,height/scale)
    target.setSize(cols*2,rows*2)
    const {tex,uv}=choreography(cols,rows,span)
    uniforms.timings.value?.dispose()
    uniforms.timings.value=tex
    specks.geometry.dispose()
    specks.geometry=new THREE.BufferGeometry()
    specks.geometry.setAttribute('position',new THREE.BufferAttribute(uv,3))
  }
  function draw(renderer,scene,view,time,changed) {
    if(changed){
      renderer.setRenderTarget(target)
      renderer.clear()
      renderer.render(scene,view)
      renderer.setRenderTarget(null)
    }
    uniforms.time.value=time
    specks.visible=time<6.5
    renderer.clear()
    renderer.render(plane,camera)
  }
  return {resize,draw}
}
