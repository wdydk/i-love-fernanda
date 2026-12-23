import * as THREE from 'three'
import { lily, stargazerTexture } from './lily.js'
import { rose, leaf } from './roses.js'
import { randomStream } from './petal.js'

const {sin,cos,PI} = Math
const TAU = 2 * PI, V = THREE.Vector3
const up = new V(0,1,0)

const material = (extra={}) => new THREE.MeshPhongMaterial({
  side:THREE.DoubleSide, vertexColors:true, specular:0x281b1c, shininess:24, ...extra
})

export function createFlowers(){
  const dome=new THREE.Group(), rng=randomStream(317)
  const [petals,organs]=lily(), green=leaf()
  const roses=[rose(0x671328,0xe38885),rose(0x751f35,0xf7a695),rose(0x74401e,0xffdfaf)]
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
      const az=TAU*i/n+phase+.08*(rng()-.5)
      const tilt=polar+.114*(rng()-.5)
      const scale=.914+.173*rng()
      if(type==='lily'){
        bloomMatrices.push(place(tilt,az,1.96+(.108*rng()),n===1?1.14:scale))
      }else if(type==='rose'){
        roseMatrices[(i%3+Math.round(phase*3))%3].push(place(tilt,az,1.60+.13*rng(),scale*1.08))
      }else foliage.push(place(tilt,az,1.44+.16*rng(),scale*.82))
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
