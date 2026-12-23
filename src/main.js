import { startMusic } from './music.js'
const $ = id => document.getElementById(id)
const song = $('song'), music = $('music'), canvas = $('bouquet')
const sky = $('sky')
let seed=19
const random=()=> (seed = Math.imul(seed,1664525)+1013904223>>>0)/4294967296
for (let j=0;j<175;j++){
  const star=document.createElement('i')
  const cross=j%12===0, size=cross?7+random()*11:.65+random()**3*2.6
  if(cross)star.className='cross'
  Object.assign(star.style,{
    top:random()*100+'%',left:random()*100+'%',height:size+'px',width:size+'px',
    animationDelay:-random()*7+'s'
  })
  star.style.setProperty('--color', ['#ffa7bc','#fff0d5','#ebaacc','#fef1fa'][j%4])
  star.style.setProperty('--speed', (1.7+random()*3.1)+'s')
  sky.append(star)
}

const lines = [
  '<i>def</i> <b>mi_promesa</b>():',
  '    hoy = <em>"te elijo"</em>',
  '    mañana = <em>"también"</em>',
  '',
  '    <i>while</i> mi_corazón.<b>lata</b>():',
  '        <b>amarte_más</b>() <strong>♥</strong>'
]
const code = $('code')
const tokens = lines.map(line=>{
  const row = document.createElement('div')
  row.innerHTML=line
  code.append(row)
  const walker=document.createTreeWalker(row,NodeFilter.SHOW_TEXT)
  const parts=[]
  while(walker.nextNode())parts.push({node:walker.currentNode,content:walker.currentNode.data})
  return {row,parts}
})
let typed=-1
function write(t){
  let count=Math.floor(4+t*8.25)
  if(count===typed || typed>=150&&count>150) return
  typed=count
  let cursor=tokens[0].row
  for(const {row,parts} of tokens){
    if(count>=0)cursor=row
    for(const {node,content} of parts){
      const str=content.slice(0,Math.max(0,count))
      if(node.data!==str)node.data=str
      count-=content.length
    }
    count--
    row.classList.remove('cursor')
  }
  cursor.classList.add('cursor')
}
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)')
let scene, start, pausedAt, frame, motion=!reduced.matches
let elapsed=0
function tick(time){
  if(start==null)start=time
  elapsed=motion ? Math.max(0,(time-start)/1000) : 22
  write(elapsed)
  scene?.render(elapsed,!motion)
  if(motion && (scene||elapsed<20))frame=requestAnimationFrame(tick)
}
function replay(){
  motion=true
  start=null
  scene?.reset()
  cancelAnimationFrame(frame)
  frame=requestAnimationFrame(tick)

}
$('replay').addEventListener('click',replay)
startMusic({clip:song,button:music,panel:$('player'),details:$('details'),replay:$('replay')})
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
    pausedAt=performance.now()
    cancelAnimationFrame(frame)
  }else if(pausedAt!=null){
    if(start!=null)start+=performance.now()-pausedAt
    pausedAt=null
    cancelAnimationFrame(frame)
    frame=requestAnimationFrame(tick)
  }
})
function fallback(){
  scene=null
  canvas.style.background='url(/ramo.webp) center/contain no-repeat'
  canvas.style.cursor='auto'
  canvas.setAttribute('aria-label','Ramo de lirios y rosas con una mariposa azul')
}
canvas.addEventListener('webglcontextlost',fallback)
write(motion?0:22)
try{
  const {createScene}=await import('./scene.js')
  scene=createScene(canvas)
  new ResizeObserver(()=>{
    scene?.resize()
    if(!motion)scene?.render(22,true)
  }).observe(canvas)
  if(!motion)canvas.addEventListener('pointermove',e=>{
    if(!motion&&e.buttons)scene?.render(22,true)
  })
}catch(e){console.warn(e);fallback()}
cancelAnimationFrame(frame)
frame=requestAnimationFrame(tick)
