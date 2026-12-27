import {icon,sprite} from './assets/icons.js'
import {hasReef} from './play/save.js'
import {Sound} from './play/sound.js'
import {whale,breath} from './play/whales.js'
import {TAU,clamp,dice,glow,starShape,smooth} from './play/water.js'

const $=id=>document.getElementById(id)
const all=selector=>Array.from(document.querySelectorAll(selector))
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const round=(node,name)=>node.innerHTML=icon(name,Number(node.dataset.size)||22)
for(const el of all('[data-icon]'))round(el,el.dataset.icon)

function showSave(){
  let active=false
  try{active=hasReef(localStorage)}catch{}
  for(const el of all('.go span'))el.textContent=active?'Continue':'Play now'
  $('restart').hidden=!active
  $('saves').hidden=active
  $('privacy').textContent=active?'Reef saved on this device':'Free in your browser'
}
showSave()
window.addEventListener('pageshow',showSave)
window.addEventListener('storage',showSave)

const nav=$('nav-toggle'),links=$('links')
function menu(open){
  links.classList.toggle('open',open)
  nav.setAttribute('aria-expanded',String(open))
  nav.setAttribute('aria-label',open?'Close menu':'Show menu')
  round(nav,open?'close':'menu')
}
nav.onclick=()=>menu(!links.classList.contains('open'))
document.addEventListener('click',e=>{if(!nav.contains(e.target)&&links.classList.contains('open'))menu(false)})

const travel=[
  ['01-dulse','Bellwater','One bell starts a chorus.',
    'Plant a rose bell. Tap it twice as the rings meet, and a tiny sea bunny hatches. Dulse will keep playing even when you lift your finger.',
    'A sea bunny hatches next to a rose bell as a distant whale glides past.'],
  ['02-prism','Glass Narrows','Let a note split in two.',
    'A fan holds a note. A prism sends it down two paths at once. Try a clam for an echo or a ribbon of kelp to bend the wave into another habitat.',
    'A wave splits at a blue crystal and travels to a sun fan and an echo clam.'],
  ['03-current','The Listening Well','Move a single shell.',
    'Try a tight circle, a sprawling chain or a trail of shells for the school to follow. See the arrows change before you commit to a move.',
    'A shell in transit and gold arrows previewing a new path across eight corals.'],
  ['04-side-b','Station archive','Listen between notes.',
    'Each depth gives Mara another piece of a lost route. Return to the logbook to hear recordings, revisit clues and read about the creatures you’ve met.',
    'A bathymetric map, Mara’s notes and a cassette marked Side B at the Listening Well.'],
  ['05-willow','Nursery','Raise a Willow pearl.',
    'Graft an echo clam to ribbon kelp and the echo travels farther. Find all 15 lineages, let the nursery feed your garden and welcome visitors with gifts.',
    'A translucent pearl between ribbons of emerald kelp, with the two inherited behaviors listed in Care.'],
  ['06-chorus','The Sheltered Sea','Set the whole reef singing.',
    'Release a Chorus across three habitats. Tune individual corals and test your arrangement against twelve short scores in the Songbook.',
    'Six swimmers and a cascade of light among a large reef of hybrid corals.'],
  ['07-harbour','Hush Harbour','Play her home.',
    'The last call is written for the reef you raised. Follow the lights, then leave a little room for an answer. Your garden will still be yours to tend after the story ends.',
    'A ring of gold marks the next coral in the final phrase at Hush Harbour.']
]
let stop=0
const shotSrc=name=>'media/screenshots/'+name+'.webp'
function tour(n){
  stop=(n+travel.length)%travel.length
  const [src,location,heading,body,alt]=travel[stop]
  const num=String(stop+1).padStart(2,'0')
  $('station').textContent=num+'  /  '+location
  $('stop-title').textContent=heading
  $('detail').textContent=body
  $('position').textContent=stop+1+' / '+travel.length
  $('gallery-title').textContent=location
  $('shot').src=shotSrc(src)
  $('shot').alt=alt
  $('full').src=shotSrc(src)
  $('full').alt=alt
  for(const [i,b] of all('#steps button').entries())b.setAttribute('aria-current',String(i===stop))
}
for(const [i,v] of travel.entries()){
  const b=document.createElement('button')
  b.setAttribute('aria-label','Show screenshot '+(i+1)+' · '+v[1])
  b.setAttribute('aria-current',String(i===0))
  b.onclick=()=>tour(i)
  $('steps').append(b)
}
for(const b of all('[data-turn]'))b.onclick=()=>tour(stop+Number(b.dataset.turn))
for(const e of [$('gallery'),$('reef')]){
  e.addEventListener('keydown',ev=>{
    if(ev.key==='ArrowLeft'||ev.key==='ArrowRight'){
      ev.preventDefault()
      tour(stop+(ev.key==='ArrowLeft'?-1:1))
    }
  })
  let swipe
  e.addEventListener('touchstart',ev=>{swipe=ev.touches.length===1?ev.touches[0]:null},{passive:true})
  e.addEventListener('touchend',ev=>{
    const end=ev.changedTouches[0]
    if(!swipe||!end)return
    const dx=end.clientX-swipe.clientX,dy=end.clientY-swipe.clientY
    if(Math.abs(dx)>55&&Math.abs(dx)>1.7*Math.abs(dy)){
      if(ev.cancelable)ev.preventDefault()
      tour(stop+(dx<0?1:-1))
    }
    swipe=null
  },{passive:false})
}

const instructions=[
  [['Tap a coral','Send a ripple'],['Hold a coral','Keep playing in time'],['Plant','Preview, then place'],['Move','Pick a coral and its new spot, or drag it'],['Grow','Unlock upgrades']],
  [['Arrows','Pick a coral or aim a move'],['Space or Enter','Play or place. Hold for the beat.'],['1 to 4','Pulse, plant, move or care'],['5, 6 and Q','Grow, open the log or see goals'],['Tab and Esc','Focus controls, go back or pause']],
  [['Stick or D-pad','Move or aim'],['A and B','Play or confirm, go back'],['RT / Y / X','Cycle tools, grow, play Chorus'],['LB and RB','Focus controls in either direction'],['Menu','Pause for sound, timing and saves']]
]
function method(i){
  for(const btn of all('.choices button'))btn.setAttribute('aria-pressed',String(Number(btn.dataset.mode)===i))
  $('method').innerHTML=instructions[i].map(([button,desc])=>'<dt>'+button+'</dt><dd>'+desc+'</dd>').join('')
}
for(const b of all('.choices button'))b.onclick=()=>method(Number(b.dataset.mode))

const gallery=$('gallery'),trailer=$('trailer'),film=$('film'),dispatch=$('dispatch')
let returnFocus,quality=720,hashOpened=false,subtitles=true,changing=false
const audio=new Sound({music:35,effects:62,speech:0,captions:false,mute:true})
const sounder=$('sound')
function toggleSound(){
  const old=audio.settings.mute
  audio.settings.mute=!old
  if(old)audio.unlock()
  audio.apply()
  sounder.setAttribute('aria-pressed',String(old))
  round(sounder.querySelector('i'),old?'sound':'mute')
  sounder.querySelector('span').textContent=old?'Sound on':'Sound off'
  if(old)audio.fx('pop',.55,1.3)
}
sounder.onclick=toggleSound
function soundState(){
  audio.suspend(document.hidden,trailer.open||!dispatch.paused)
  if(document.hidden){
    film.pause()
    dispatch.pause()
  }
}
document.addEventListener('visibilitychange',soundState)
function show(which,from){
  returnFocus=from
  if(!which.open)which.showModal()
  if(which===gallery)tour(stop)
  if(which===trailer){
    dispatch.pause()
    soundState()
    film.play().catch(()=>{})
  }
}
$('enlarge').onclick=()=>show(gallery,$('enlarge'))
$('watch').onclick=ev=>{
  if(ev.ctrlKey||ev.metaKey||ev.shiftKey||ev.altKey)return
  ev.preventDefault()
  show(trailer,$('watch'))
}
for(const box of [trailer,gallery]){
  box.querySelector('[data-close]').onclick=()=>box.close()
  box.addEventListener('click',ev=>{
    if(ev.target!==box)return
    const {x,y,right,bottom}=box.getBoundingClientRect()
    if(ev.clientX<x||ev.clientY<y||ev.clientX>right||ev.clientY>bottom)box.close()
  })
  box.addEventListener('close',()=>{
    if(box===trailer)film.pause()
    if(hashOpened){history.replaceState(null,'',location.pathname+location.search);hashOpened=false}
    soundState()
    returnFocus?.focus({preventScroll:true})
  })
}
function captionMode(){
  const track=film.textTracks[0]
  if(track)track.mode=subtitles?'showing':'disabled'
  $('cc').setAttribute('aria-pressed',String(subtitles))
}
film.addEventListener('loadedmetadata',()=>{
  captionMode()
  changing=false
})
film.textTracks.addEventListener('change',()=>{
  if(!changing&&film.readyState&&film.textTracks.length){
    subtitles=film.textTracks[0].mode==='showing'
    $('cc').setAttribute('aria-pressed',String(subtitles))
  }
})
$('cc').onclick=()=>{subtitles=!subtitles;captionMode()}
$('quality').onclick=()=>{
  const time=film.currentTime,playing=!film.paused
  changing=true
  quality=quality===720?1080:720
  $('quality').innerHTML=quality+'p <span>⇄</span>'
  $('quality').title='Switch to '+(quality===720?1080:720)+'p'
  $('quality').setAttribute('aria-label',$('quality').title)
  film.src=quality===1080?'media/trailer.mp4':'media/trailer-720.mp4'
  film.addEventListener('loadedmetadata',()=>{
    if(time)film.currentTime=time
  },{once:true})
  film.load()
  if(playing)film.play().catch(()=>{})
}
if(location.hash==='#trailer'){hashOpened=true;show(trailer,$('watch'))}
const listen=$('listen'),meter=$('meter')
for(let i=0;i<59;i++){
  const bar=document.createElement('i')
  bar.style.height=22+74*Math.abs(Math.sin(i*4.26)*Math.cos(i*.14))+'%'
  meter.append(bar)
}
listen.onclick=()=>{
  if(dispatch.paused)dispatch.play().catch(()=>{})
  else dispatch.pause()
}
for(const action of ['play','pause','ended'])dispatch.addEventListener(action,()=>{
  const active=!dispatch.paused
  soundState()
  document.querySelector('.dial').classList.toggle('talking',active)
  listen.setAttribute('aria-label',(active?'Pause':'Play')+' Mara’s recording')
  round(listen,active?'pause':'play')
})
dispatch.ontimeupdate=()=>{
  const p=dispatch.currentTime/dispatch.duration
  for(let i=0;i<meter.children.length;i++)meter.children[i].classList.toggle('lit',p>0&&i<p*meter.children.length)
}
let knock=-9000,answerTimer
const cup=$('tap-cup')
cup.innerHTML=sprite(0,'relic')
cup.onclick=()=>{
  const now=performance.now()
  const prompt=$('cup-clue')
  clearTimeout(answerTimer)
  audio.fx('wood',.68,1.1)
  if(!reduce.matches)cup.animate([{rotate:'10deg'},{rotate:'25deg'},{rotate:'9deg'}],{duration:360})
  if(now-knock<4200){
    knock=-9000
    prompt.textContent='Two taps. Leave a little space…'
    answerTimer=setTimeout(()=>{
      prompt.textContent='Two taps came back.'
      audio.fx('wood',.51,.85)
      setTimeout(()=>audio.fx('wood',.51,.85),510)
    },1480)
  }else{
    knock=now
    prompt.textContent='One small knock…'
  }
}


// A visitor is concealed between the cliffs. Echoes return from its exact
// position. The button sends increasingly focused pings without aiming.
const ocean=$('ocean'),painting=$('painting'),sonar=$('sonar'),ping=$('ping')
const brush=sonar.getContext('2d')
const friend=new Image()
friend.src='assets/art/calf.webp'
const rnd=dice(256)
const motes=Array.from({length:55},()=>[rnd(),rnd(),rnd(),rnd()*TAU])
const stars=[[.539,.278],[.583,.235],[.604,.203],[.651,.178],[.72,.2],[.781,.17],[.838,.03],[.932,.072]]
let w=0,h=0,ox=0,oy=0,scale=1,spot,live=true,clock=0,last=0,idle=false,seq=0,revealed=-30
const waves=[]
function place(){
  w=sonar.clientWidth;h=sonar.clientHeight
  const ratio=Math.min(1.8,window.devicePixelRatio,Math.sqrt(2600000/(w*h)))
  sonar.width=w*ratio;sonar.height=h*ratio
  brush.setTransform(ratio,0,0,ratio,0,0)
  const [px,py]=getComputedStyle(painting).objectPosition.split(' ').map(parseFloat)
  scale=Math.max(w/1672,h/941)
  ox=(w-scale*1672)*px/100;oy=(h-scale*941)*py/100
  spot={x:clamp(ox+scale*995,w*.21,w*.78),y:clamp(oy+scale*484,h*.41,h*.58)}
  paint()
}
function wave(x,y,start,col,tiny=false){
  waves.push({x,y,start,col,tiny})
  if(waves.length>9)waves.shift()
}
function seek(x,y){
  if(!spot)return
  const dist=Math.hypot(x-spot.x,y-spot.y)
  const found=dist<Math.max(54,Math.min(w,h)*.13)||seq===2||clock-revealed<8
  let color=found?'#ffe59d':'#89f8ff'
  wave(x,y,clock,color)
  wave(spot.x,spot.y,clock+Math.min(.59,.07+dist/1020),color,true)
  audio.fx('glass',.56,[.25,.374,.501][seq],(x/w-.5)*1.2)
  seq++
  ping.classList.toggle('found',found)
  if(found){
    $('ping-text').textContent='A little whale answered!'
    ping.setAttribute('aria-label','Ping again. A little whale answered!')
    revealed=clock
    seq=0
    audio.fx('song',.64,1.12)
  }else{
    $('ping-text').textContent=seq===1?'An echo! Ping again':'Closer… once more'
    ping.setAttribute('aria-label',$('ping-text').textContent)
  }
  paint()
  startLoop()
}
sonar.addEventListener('click',e=>{
  const p=sonar.getBoundingClientRect()
  seek(e.clientX-p.left,e.clientY-p.top)
})
ping.onclick=()=>seek(Math.min(w*.9,spot.x+w*(.31-seq*.155)),spot.y+h*(.27-seq*.135))

function paint(){
  const c=brush
  c.clearRect(0,0,w,h)
  const t=reduce.matches?1:clock
  for(let i=0;i<motes.length;i++){
    const [x,y,s,a]=motes[i]
    const dx=(x*w+10*Math.sin(t*.16+a)+w)%w,dy=(y*h-t*(1+s*5.2)%h+h)%h
    const alpha=.28+.24*Math.sin(t*.92+a)
    const color=i%5===0?'#83fffd':'#ffdb7f'
    glow(c,dx,dy,8+s*5,color,alpha*.57)
    c.globalAlpha=alpha+.21;c.fillStyle=color
    c.beginPath();c.arc(dx,dy,.47+s*1.15,0,TAU);c.fill()
  }
  c.globalAlpha=1
  for(let j=0;j<stars.length;j++){
    const x=ox+stars[j][0]*1672*scale,y=oy+stars[j][1]*941*scale
    const bright=Math.max(0,Math.cos(t*1.79-j*.832))**6
    c.globalAlpha=bright*.7
    glow(c,x,y,28*scale,'#ffda77',.9)
    starShape(c,x,y,12*scale,'#fff6be',.15*j)
  }
  c.globalAlpha=1
  for(let i=waves.length-1;i>=0;i--){
    const {x,y,start,col,tiny}=waves[i]
    const p=(clock-start)/(tiny?1.9:1.53)
    if(p>=1){waves.splice(i,1);continue}
    if(p<0)continue
    const r=reduce.matches?(tiny?20:32):12+(1-(1-p)**1.55)*(tiny?60:Math.min(360,.6*w))
    c.globalAlpha=.87*(1-p)
    c.strokeStyle=col
    c.lineWidth=1.8
    for(const d of [r,r*.88]){
      c.beginPath();c.ellipse(x,y,d,d*.72,0,0,TAU);c.stroke()
    }
    glow(c,x,y,47,col,.67)
    starShape(c,x,y,tiny?13:7,col,.68)
    c.globalAlpha=1
  }
  const age=clock-revealed
  if(age>=0&&age<10&&friend.complete&&friend.naturalWidth){
    const v=reduce.matches?.38:smooth(age/10)
    const size=Math.min(w*.38,h*.54,358)
    const x=spot.x+(.39-v)*size*.95,y=spot.y+(.44-v)*size*.17+Math.cos(t*1.3)*size*.039
    const op=smooth(age/.73)*smooth((10-age)/1.9)
    c.save();c.globalAlpha=op
    glow(c,x,y,size*.76,'#67eeff',.51)
    c.translate(x,y);c.rotate(.035-.09*Math.cos(t*.81))
    whale(c,friend,size,t,true,!reduce.matches)
    c.restore()
    if(!reduce.matches)breath(c,x,y,size,age,op*.88)
  }else if(age>10&&ping.classList.contains('found')){
    $('ping-text').textContent='Ping the water'
    ping.setAttribute('aria-label','Ping the water again')
    ping.classList.remove('found')
  }
}
function loop(now) {
  if(document.hidden||!live||trailer.open||gallery.open){
    idle=true;last=0;return
  }
  if(!last||now-last>33){
    if(last)clock+=Math.min(.1,(now-last)/1000)
    last=now
    paint()
  }
  if(reduce.matches&&!waves.length&&clock-revealed>=10){idle=true;last=0;return}
  requestAnimationFrame(loop)
}
function startLoop(){if(idle){idle=false;requestAnimationFrame(loop)}}
new ResizeObserver(place).observe(ocean)
new IntersectionObserver(entries=>{live=entries[0].isIntersecting;startLoop()}).observe(ocean)
document.addEventListener('visibilitychange',startLoop)
for(const d of [gallery,trailer])d.addEventListener('close',startLoop)
reduce.addEventListener('change',()=>{place();startLoop()})
place()
requestAnimationFrame(loop)


// The site can be a controller launch screen, too. Begin on Play, let
// shoulders traverse the entire page and keep focus inside open dialogs.
let padIndex=-1,buttons=[],pollId=0,runPad=false
const padFocus=el=>{
  if(el){el.focus({preventScroll:true});el.scrollIntoView({block:'nearest',behavior:'instant'})}
}
function padPress(n){
  const box=document.querySelector('dialog[open]')
  const active=document.activeElement
  const list=[...(box||document.body).querySelectorAll('button:not(:disabled),a[href]')].filter(e=>e.offsetWidth&&e.offsetHeight&&!e.classList.contains('skip'))
  const at=list.indexOf(active)
  const move=by=>padFocus(at<0?document.querySelector('.go'):list[(at+by+list.length)%list.length])
  document.body.classList.add('pad')
  if(n===1){
    if(box)box.close()
    else if(links.classList.contains('open')){menu(false);padFocus(nav)}
    else padFocus(document.querySelector('.go'))
    return
  }
  if(n===4||n===5){move(n===4?-1:1);return}
  if(box===gallery&&(n===14||n===15)){tour(stop+(n===14?-1:1));return}
  if(box===trailer){
    if(n===14||n===15){
      if(film.duration)film.currentTime=clamp(film.currentTime+(n===14?-5:5),0,film.duration)
      return
    }
    if(n===2||n===9){
      if(film.paused)film.play().catch(()=>{})
      else film.pause()
      return
    }
  }
  if(n>=12&&n<=15)move(n===12||n===14?-1:1)
  else if(n===0)(at>=0?active:list[0])?.click()
  else if(n===9&&!box)document.querySelector('.go').click()
}
function poll(){
  let pad
  try{pad=navigator.getGamepads()[padIndex]}catch{}
  if(!pad||!pad.connected||pad.mapping!=='standard'){disconnect();return}
  const v=pad.buttons.map(o=>o.pressed||o.value>.55)
  const [x,y]=pad.axes
  if(Math.max(Math.abs(x),Math.abs(y))>.55)v[Math.abs(x)>Math.abs(y)?x<0?14:15:y<0?12:13]=true
  if(!document.hidden)v.forEach((down,n)=>{if(down&&!buttons[n])padPress(n)})
  buttons=v
  pollId=requestAnimationFrame(poll)
}
function connect(pad){
  if(!pad||!pad.connected||pad.mapping!=='standard'||runPad)return
  padIndex=pad.index;runPad=true
  document.body.classList.add('pad')
  if(!trailer.open&&!gallery.open)padFocus(document.querySelector('.go'))
  method(2)
  buttons=[]
  pollId=requestAnimationFrame(poll)
}
function disconnect(){
  runPad=false;padIndex=-1;buttons=[]
  document.body.classList.remove('pad')
  cancelAnimationFrame(pollId)
}
window.addEventListener('gamepadconnected',e=>connect(e.gamepad))
window.addEventListener('gamepaddisconnected',e=>{if(e.gamepad.index===padIndex)disconnect()})
try{connect(Array.from(navigator.getGamepads()).find(p=>p?.connected))}catch{}
window.addEventListener('pointerdown',()=>document.body.classList.remove('pad'))
window.addEventListener('keydown',e=>{
  document.body.classList.remove('pad')
  if(e.key==='Escape'&&links.classList.contains('open')){menu(false);nav.focus()}
})
