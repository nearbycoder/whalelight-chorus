import { measureField, onScreen } from './layout.js'
import {whale,breath,farWhale} from './whales.js'
import {creature} from './swimmers.js'
import { F, E, polyp, fin, slot } from './core.js'
import { species, habitats, guests } from './atlas.js'
import { petals, lineages } from '../assets/icons.js'
import { nameOfPair } from './story.js'
import { TAU, Water, glow, clamp, mix, smooth, dice, starShape } from './water.js'

// Bellwater only needs the first five paintings. Preload the next set as
// the player approaches it. Resume and import can jump straight to a depth.
export async function artwork(depth=7){
  const opening=['lagoon','garden','fringe','pilgrim','drifters']
  const coast=['voyagers','lineage0','lineage1','lineage2']
  const art={},pending=new Map()
  const load=(name,priority)=>{
    if(art[name])return
    if(!pending.has(name)){
      const src=new Image()
      src.fetchPriority=priority
      src.src=new URL('../assets/art/'+name+'.webp',import.meta.url)
      const job=src.decode().then(()=>{art[name]=src}).finally(()=>pending.delete(name))
      pending.set(name,job)
    }
    return pending.get(name)
  }
  const more=d=>[...(d>=1?coast:[]),...(d>=3?['cavern']:[]),...(d>=6?['cradle','calf']:[])]
  art.warm=d=>{
    // Temporary failures are retried on the next discovery or descent.
    for(const name of more(d+1))load(name,'low')?.catch(()=>{})
  }
  await Promise.all([...opening,...more(depth)].map(name=>load(name,'auto')))
  return art
}
const palette=['#ffe5a0','#98f7f7','#ffaea9','#f7adff','#77e7fb','#c6f4ea','#ffdd81']
const mixPoint=(a,b,t)=>({x:mix(a.x,b.x,t),y:mix(a.y,b.y,t)})
function arc(c,x,y,r,color,width=1,a=0,b=TAU){
  if(r<=0)return
  c.beginPath();c.arc(x,y,r,a,b);c.strokeStyle=color;c.lineWidth=width;c.stroke()
}
function fill(c,x,y,r,color){
  c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=color;c.fill()
}
function tag(c,txt,x,y,color='#ffeda5',f=13){
  c.save()
  c.font='800 '+f+'px Nunito, sans-serif'
  c.textBaseline='middle';c.textAlign='center'
  const size=c.measureText(txt).width+17
  c.fillStyle='#041a37e8'
  c.beginPath();c.roundRect(x-size/2,y-f*.9,size,f*1.8,f);c.fill()
  c.fillStyle=color;c.fillText(txt,x,y+.8)
  c.restore()
}
function flower(c,art,t,x,y,size,tilt=0,mate=-1) {
  const pair=mate>=0?nameOfPair(t,mate):-1
  const id=pair>=0&&art['lineage'+Math.floor(pair/6)]?pair:-1
  const [sx,sy,sw,sh]=id>=0?lineages[id]:petals[t]
  const sheet=id>=0?art['lineage'+Math.floor(id/6)]:art.garden
  const sc=size/Math.max(sw,sh)
  c.save();c.translate(x,y);c.rotate(tilt)
  c.drawImage(sheet,sx,sy,sw,sh,-sw*sc/2,-sh*sc,sw*sc,sh*sc)
  c.restore()
}
function curve(a,b,s) {
  const dx=b.x-a.x,dy=b.y-a.y
  const bend=s*.16
  return {x:(a.x+b.x)/2-bend*dy,y:(a.y+b.y)/2+bend*dx}
}
function quad(a,h,b,t) { return mixPoint(mixPoint(a,h,t),mixPoint(h,b,t),t) }
function line(c,a,h,b,color,width,style) {
  c.beginPath();c.moveTo(a.x,a.y);c.quadraticCurveTo(h.x,h.y,b.x,b.y)
  c.lineWidth=width;c.strokeStyle=color
  if(style)c.setLineDash(style)
  c.stroke()
  if(style)c.setLineDash([])
}

export class Scene {
  constructor(canvas,art,settings) {
    this.canvas=canvas
    this.c=canvas.getContext('2d',{alpha:false})
    this.art=art
    this.opts=settings
    this.water=new Water(art)
    this.rng=dice(126)
    this.xShift=0
    this.clear()
    this.resize()
  }
  clear(){
    this.waves=[];this.rings=[];this.drops=[];this.rewards=[];this.swimmers=[]
    this.bump=new Float32Array(F.MAX_CORAL).fill(-9)
    this.born=new Float32Array(F.MAX_CORAL).fill(-9)
    this.feedTime=new Float32Array(F.MAX_CORAL).fill(-9)
    this.hatched=new Float32Array(F.MAX_SCHOOL).fill(-9)
    this.chorusTime=-50
    this.listenTime=-50
    this.whaleTime=-500
    this.welcomeTime=-500
    this.callTime=-500
    this.t=0
    this.stillTime=0
    this.lastT=0
    this.preview=null;this.previewKey=''
    this.focusPoint=null
    this.currentStage=-1
    this.hover=-1
    this.guestPoint=null;this.starPoint=null
    this.points=[]
    this.shake=0
  }
  resize(){
    const canvas=this.canvas
    const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight
    const limit=[1,1.6,2][this.opts.quality]
    this.ratio=Math.min(devicePixelRatio||1, limit, Math.sqrt((this.opts.quality===2?5200000:3200000)/(w*h)))
    // Resizing clears the bitmap. Keep it visible until the next paint,
    // even while the phone's browser bars are moving.
    this.pixelWidth=Math.round(w*this.ratio);this.pixelHeight=Math.round(h*this.ratio)
    const safe=getComputedStyle(document.getElementById('safe'))
    const edges=['paddingTop','paddingBottom','paddingLeft','paddingRight'].map(prop=>parseFloat(safe[prop])||0)
    Object.assign(this,measureField(w,h,...edges))
    this.water.scene=-1
    this.swimmers=[]
    this.previewKey=''
  }
  xy(x,y){return onScreen(this,x,y)}
  world(x,y){
    const r=this.rect,dx=(x-r.x)/r.width,dy=(y-r.y)/r.height
    return {x:Math.round(clamp(this.portrait?dy:dx,0,1)*900),
      y:Math.round(clamp(this.portrait?dx:dy,0,1)*520)}
  }
  at(r,i){const k=polyp(i);return this.xy(r.s[k+F.PX],r.s[k+F.PY])}
  size(r,i) {
    const s=r.s, count=s[F.SIZE], level=i>=0&&i<count?s[polyp(i)+F.LEVEL]:1
    const factor=count<=1?(this.short?1.62:this.small?1.83:1.76):count<=3?1.22:count<=6?1.08:1
    const spacing=count>=10?Math.min(1,this.unit/.53):1
    const scale=clamp(this.unit*86,this.short?35:this.small?43:54,this.short?67:this.small?80:109)
    return Math.max(30,scale*Math.max(.77,spacing))*factor*(.93+.051*level)
  }
  hit(r,x,y,extra=0) {
    let id=-1,best=Infinity
    for(let i=0;i<r.s[F.SIZE];i++) {
      const p=this.at(r,i)
      const d=Math.hypot(p.x-x,p.y-y)
      if(d<best && d<=Math.max(25,this.size(r,i)*.53)+extra) {id=i;best=d}
    }
    return id
  }
  setClock(seconds){this.t=seconds}
  burst(p,count,color,force=1) {
    if(this.opts.still)return
    count=Math.floor(count*(this.opts.quality===0?.44:1))
    for(let i=0;i<count;i++) {
      const a=this.rng()*TAU, v=(24+this.rng()*88)*force
      this.drops.push({x:p.x,y:p.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-20,
        start:this.t,duration:.52+this.rng()*.9, size:.85+this.rng()*2.7, color:i%4===0?'#ffe799':color,kind:i%6})
    }
    if(this.drops.length>300)this.drops.splice(0,this.drops.length-300)
  }
  react(r,type,a,b,d,e,f,hop) {
    const t=this.t, s=r.s
    if(type===E.wave) {
      const q=slot(a)
      const path=r.path(q)
      if(path.nodes.length>1) {
        this.waves.push({start:t+f/20,source:b, nodes:path.nodes,
          duration:Math.max(...path.nodes.map(node=>node.delay))/20+.55})
        if(this.waves.length>22)this.waves.shift()
      }
    }
    if(type===E.sound && a<s[F.SIZE]) {
      const p=this.at(r,a),col=species[s[polyp(a)+F.TYPE]][2], size=this.size(r,a)
      const strong=e===1||e===6||e===3
      const hush=(t-this.bump[a])<.18
      this.bump[a]=t
      if(hush&&e===5 && b){
        const old=this.rewards.find(v=>v.n===a&&t-v.start<.18)
        if(old){old.value+=b;old.twin=true}
        this.burst(p,14,'#ffdc77',1.15)
        this.rings.push({n:a,start:t,color:'#fff1a4',max:size*1.45,bright:false,duration:1.3})
      }
      if(!hush || e===6 || e===1) {
        this.burst(p,strong?12:4,col,strong?1:.65)
        const bright=(e===1||e===6)&&!hop&&!f
        const chord=e===3&&!hop&&!f
        this.rings.push({n:a,start:t,color:f?'#ecbcff':bright?'#ffe7a0':chord?'#ffd3ff':col,
          max:bright?Math.max(92,Math.min(this.unit*r.q('reach',a),size*2.7)):size*(chord?1.91:1.04),
          bright,chord,duration:bright?1.55:chord?1.62:1.01})
        if(this.rings.length>48)this.rings.shift()
        if(b && this.opts.numbers) {
          const old=this.rewards.find(v=>v.n===a&&t-v.start<.52)
          if(old){old.value+=b;old.food+=d}
          else if(strong||this.rewards.length<5)this.rewards.push({n:a,start:t,value:b,food:d,strong})
        }
      }
    }
    if(type===E.feed || type===E.graft || type===E.plant || type===E.move) {
      const p=this.at(r,a)
      if(type===E.plant)this.born[a]=t
      else this.feedTime[a]=t
      this.burst(p,type===E.feed?20:30,type===E.graft?'#ffc5fe':'#91ffee',1.3)
    }
    if(type===E.hatch) {
      this.burst(this.at(r,b),46,'#ffec9f',1.45)
      this.hatched[a]=t
      this.swimmers[a]=null
    }
    if(type===E.tap && b>0) {
      this.listenTime=t
      this.burst(this.at(r,a),b===2?18:10,'#ffedac',1.25)
      const m=this.rewards.find(v=>v.n===a&&t-v.start<.52)
      if(m){m.value+=d;m.sync=b;m.strong=true;m.streak=e;m.start=t}
    }
    if(type===E.chorus) this.chorusTime=t
    if(type===E.welcome) {this.welcomeTime=t;this.guest=a}
    if(type===E.home) this.whaleTime=t
    if(type===E.reply) this.callTime=t
    if(type===E.catch) this.burst(this.at(r,a),25,'#ffdc77',1.35)
    if(type===E.retry) this.shake=t+.25
    if(type===E.performed){
      this.burst(this.at(r,b),52,'#ffdf99',1.6)
      this.chorusTime=t
    }
  }

  draw(r,ui,seconds) {
    if(this.canvas.width!==this.pixelWidth)this.canvas.width=this.pixelWidth
    if(this.canvas.height!==this.pixelHeight)this.canvas.height=this.pixelHeight
    this.setClock(seconds)
    const dt=clamp(this.t-this.lastT,0,.065)
    this.lastT=this.t
    if(!this.opts.still)this.stillTime+=dt
    const c=this.c,w=this.w,h=this.h,s=r.s,d=s[F.DEPTH],t=this.stillTime
    const count=s[F.SIZE]
    this.points=Array.from({length:count},(_,i)=>this.at(r,i))
    c.setTransform(this.ratio,0,0,this.ratio,0,0)
    c.lineCap='round';c.lineJoin='round'
    this.water.paint(c,w,h,d,t,this.opts,this.xShift,this.ratio)
    this.pilgrims(r,ui)
    this.water.foreground(c,w,h,d,t,this.opts)
    if(d!==this.currentStage){this.currentStage=d;this.previewKey=''}
    if(ui.cinematic)return
    const info=ui.tool==='move'||ui.tool==='plant'||ui.tool==='care'
    if(!ui.zen && (info||ui.zones) && count)this.zones(r)
    if(this.t-this.chorusTime<2.3 && !this.opts.dim) {
      const amount=Math.sin(Math.PI*(this.t-this.chorusTime)/2.3)
      glow(c,w*.5,h*.45,w*.65,'#478184',amount*.19)
    }
    if(!ui.zen && !s[F.CALL_READY]) this.drawPreview(r,ui)
    const elapsed=this.t
    this.waves=this.waves.filter(v=>elapsed-v.start<v.duration)
    this.rings=this.rings.filter(v=>elapsed-v.start<v.duration)
    this.rewards=this.rewards.filter(v=>elapsed-v.start<1.24)
    if(!this.opts.still)for(const wave of this.waves)this.bridges(r,wave)
    for(const item of this.rings)this.ring(r,item)
    if(count===0) {
      const p=this.xy(450,275)
      this.seed(r,p,0,true,true)
    }
    for(let i=0;i<count;i++) {
      const isGhost=ui.aim?.i===i && ui.tool==='move'
      if(isGhost)c.globalAlpha=.32
      this.drawCoral(r,i,ui)
      c.globalAlpha=1
    }
    if(!ui.zen && ui.aim && count && (ui.tool==='plant'||ui.tool==='move')){
      const p=this.xy(ui.aim.x,ui.aim.y)
      this.seed(r,p,ui.aim.t,ui.valid,false,ui.aim.mate-1)
    }
    this.swim(r,dt)
    this.visitor(r)
    this.particles(c)
    if(!ui.zen) {
      const performing=s[F.CALL_READY]===1
      if(ui.candidates && ui.tool==='pulse' && !performing)this.candidates(r,ui)
      if(performing)this.phrase(r,ui)
      else if(ui.tool==='pulse' && count) this.beat(r,ui)
      if(!performing&&s[F.STAR])this.sunDrop(r)
      if(!performing && this.opts.numbers && !info) this.floats(r)
      if(!performing && ui.tool==='care' && count)for(let i=0;i<count;i++){
        const p=this.points[i]
        tag(c,'Lv '+s[polyp(i)+F.LEVEL],p.x,p.y+this.size(r,i)*.45,'#a7ffdc',12)
      }
      if(count && ui.keyboard && ui.index>=0 && ui.index<count&&!ui.aim){
        const p=this.points[ui.index]
        c.setLineDash([4,5]);arc(c,p.x,p.y,this.size(r,ui.index)*.63+7,'#fff9d5',2);c.setLineDash([])
      }
    }
  }
  zones(r) {
    const c=this.c,R=this.rect,vertical=this.portrait
    c.save()
    for(let i=0;i<3;i++) {
      const x=vertical?R.x:R.x+i*R.width/3,y=vertical?R.y+i*R.height/3:R.y
      const w=vertical?R.width:R.width/3,h=vertical?R.height/3:R.height
      const [name,,color]=habitats[i]
      if(i===r.s[F.CURRENT]||r.s[F.SHORE]>0) {
        const grad=c.createLinearGradient(x,y,x+w,y+h)
        grad.addColorStop(0,color+'00');grad.addColorStop(.5,color+'18');grad.addColorStop(1,color+'00')
        c.fillStyle=grad;c.fillRect(x,y,w,h)
      }
      if(i>0) {
        c.beginPath();c.moveTo(x,y);c.lineTo(x+(vertical?w:0),y+(vertical?0:h))
        c.strokeStyle=color+'58';c.lineWidth=1;c.setLineDash([3,7]);c.stroke();c.setLineDash([])
      }
      if(vertical){c.save();c.translate(14,y+h/2);c.rotate(-Math.PI/2);tag(c,name,0,0,color,11);c.restore()}
      else if(!this.short)tag(c,name,x+w/2,y-20,color,12)
    }
    c.restore()
  }
  drawPreview(r,ui) {
    const item=ui.aim || (ui.hover>=0&&ui.hover<r.s[F.SIZE] ? r.coral(ui.hover)
      :(ui.keyboard||ui.touch)&&ui.index>=0&&ui.index<r.s[F.SIZE]?r.coral(ui.index):null)
    if(!item || (ui.aim && !ui.valid)) return
    const key=[item.i,item.x,item.y,item.t,item.mate,r.s[F.SIZE],r.s[F.MOVES],r.s[F.SHIFTS],
      r.s[F.CURRENT],r.s[F.BLESSING],r.s[F.SPENT],r.s[F.SHORE]>0,ui.revision,
      r.s[F.BEAT]>=12&&r.q('timing',item.i)===2].join('.')
    if(key!==this.previewKey) { this.preview=r.route(item);this.previewKey=key }
    const route=this.preview
    if(!route)return
    const c=this.c,p=this.xy(item.x,item.y),isAim=!!ui.aim
    c.save()
    if(isAim) {
      const rx=route.power*this.rect.width/(this.portrait?520:900)
      const ry=route.power*this.rect.height/(this.portrait?900:520)
      c.beginPath();c.ellipse(p.x,p.y,rx,ry,0,0,TAU)
      c.fillStyle='#73fff70b';c.fill();c.strokeStyle='#bafaff83';c.lineWidth=1.25;c.setLineDash([2,8]);c.stroke()
    }
    c.setLineDash([])
    const points=route.nodes.map(node=>node.n===item.i?p:this.points[node.n])
    for(let j=1;j<route.nodes.length;j++) {
      const node=route.nodes[j],a=points[node.parent],b=points[j]
      if(!a||!b)continue
      const h=curve(a,b,j%2?-1:1),color=isAim?'#ffeca4eb':'#c4f8ff9e'
      line(c,a,h,b,color,isAim?2:1.5,[3,7])
      const pin=quad(a,h,b,.55),head=quad(a,h,b,.56)
      c.save();c.translate(pin.x,pin.y);c.rotate(Math.atan2(head.y-pin.y,head.x-pin.x))
      c.beginPath();c.moveTo(-5,-4);c.lineTo(2,0);c.lineTo(-5,4);c.strokeStyle=color;c.lineWidth=2.2;c.stroke();c.restore()
      if(isAim) {
        const r0=Math.max(16,this.size(r,node.n)*.5)
        arc(c,b.x,b.y,r0,'#ffe9a385',1.3)
      }
    }
    c.restore()
  }
  bridges(r,wave) {
    const c=this.c, age=this.t-wave.start
    if(age<0)return
    const crowded=this.waves.length>7, main=wave.source===1||wave.source===6
    const solo=main||wave.source===3
    const color=palette[wave.source]||'#a8dfff'
    c.save();c.globalCompositeOperation='screen'
    for(let j=1;j<wave.nodes.length;j++) {
      const n=wave.nodes[j],from=wave.nodes[n.parent]
      const f=(age*20-from.delay)/Math.max(1,n.delay-from.delay)
      if(f<0 || f>1.52)continue
      const a=this.points[from.n],b=this.points[n.n]
      if(!a||!b)continue
      const h=curve(a,b,j%2?-1:1)
      c.globalAlpha=(main?.95:solo?.83:crowded?.4:.66)*clamp((1.5-f)*2,0,1)
      if(this.opts.dim)c.globalAlpha*=.66
      line(c,a,h,b,color+'66',solo?1.7:1)
      const pos=quad(a,h,b,Math.min(1,f))
      const first=clamp(f-(solo?.36:.27),0,1)
      const prev=quad(a,h,b,first)
      const mid=quad(a,h,b,(first+Math.min(1,f))*.5)
      const m={x:2*mid.x-(pos.x+prev.x)*.5,y:2*mid.y-(pos.y+prev.y)*.5}
      if(!crowded||main) {
        line(c,prev,m,pos,color+'37',solo?10:7)
        glow(c,pos.x,pos.y,solo?32:24,color,.7)
      }
      line(c,prev,m,pos,color,main?3.1:solo?2.45:1.8)
      fill(c,pos.x,pos.y,main?4.5:solo?3.7:2.4,'#fffbe8')
      if(solo&&(!crowded||main)&&this.opts.quality!==0&&!this.opts.dim) {
        starShape(c,pos.x,pos.y,main?10:7,'#fffbe9',age*3)
        // Two stray motes peel away from the leading light.
        for(let k=0;k<3;k++){
          const t=f-.109*k-.18
          if(t<0||t>1)continue
          const q=quad(a,h,b,t)
          const a0=j*4.7+k*1.6+t*3,v=4+k*2.7
          fill(c,q.x+Math.cos(a0)*v,q.y+Math.sin(a0)*v,1.79-.35*k,k===0?'#fff0ae':color)
        }
      }
    }
    c.restore()
  }
  ring(r,v) {
    const p=this.points[v.n]
    if(!p)return
    const prog=(this.t-v.start)/v.duration,c=this.c
    const rad=this.opts.still?this.size(r,v.n)*.53:(10+v.max*(1-(1-prog)**1.4))
    c.save()
    c.globalAlpha=(v.bright?.98:v.chord?.84:this.rings.length>14?.32:.54)*(1-prog)**1.44*(this.opts.dim?.57:1)
    arc(c,p.x,p.y,rad,v.color,v.bright||v.chord?2:1.25)
    if(v.bright||v.chord){
      arc(c,p.x,p.y,rad*.96,v.color+'65',1.3)
      arc(c,p.x,p.y,rad*.84,v.color+'75',1)
      for(let j=0;j<5;j++){
        const a=j*TAU/5+prog*(v.chord?1.85:.53)
        const x=p.x+Math.cos(a)*rad,y=p.y+Math.sin(a)*rad
        if(this.opts.quality&& !this.opts.dim)glow(c,x,y,18,v.color,.82)
        starShape(c,x,y,v.chord?7.2:6.7,v.chord?'#fff7c2':v.color)
      }
    }
    c.restore()
  }
  seed(r,p,t,valid,first,mate=-1) {
    const c=this.c,tm=this.stillTime,wave=Math.sin(tm*2.2)
    const scale=this.size(r,r.s[F.SIZE])
    c.save()
    glow(c,p.x,p.y,scale*1.48,valid?'#ffb567':'#ff4545',first?.39:.24)
    c.globalAlpha=valid?(first?.98:.72):.4
    flower(c,this.art,t,p.x,p.y+scale*.39,scale*(first?1:.95),.038*Math.sin(tm),mate)
    c.globalAlpha=1
    const ring=scale*.61+wave*3, color=valid?'#ffe59c':'#ffa299'
    if(first){
      arc(c,p.x,p.y,ring+8,'#ffdfa63c',1.5)
      for(let j=0;j<10;j++){
        const a=j*TAU/10+tm*.22,r0=ring+(j%2?15:0)
        starShape(c,p.x+Math.cos(a)*r0,p.y+Math.sin(a)*r0,(j%2?3.7:6.7)+wave,'#ffe6a4',a)
      }
    }
    c.lineDashOffset=-tm*11;c.setLineDash([3,8]);arc(c,p.x,p.y,ring,color,1.5);c.setLineDash([])
    if(!first) {
      fill(c,p.x+ring*.7,p.y-ring*.66,12,'#072b47')
      tag(c,valid?'+':'×',p.x+ring*.7,p.y-ring*.66,color,14)
    }
    c.restore()
  }
  drawCoral(r,i,ui){
    const c=this.c, t=this.stillTime, p=this.points[i], k=polyp(i), s=r.s
    const hitAge=this.t-this.bump[i], plantAge=this.t-this.born[i]
    const level=s[k+F.LEVEL],type=s[k+F.TYPE],mate=s[k+F.MATE]-1
    const color=species[type][2]
    const kick=hitAge>1||this.opts.still?0:Math.exp(-hitAge*4.7)*Math.sin(hitAge*16)
    const land=plantAge>1||this.opts.still?1:1-Math.cos(plantAge*12)*Math.exp(-plantAge*6)*.95
    const gleam=Math.max(0,1-hitAge/.75)
    const size=Math.max(3,this.size(r,i)*land*(1+kick*.15))
    const aim=ui.hover===i&&!ui.zen, press=(ui.tool==='move'||ui.tool==='care')&&ui.index===i
    const x=p.x,y=p.y+Math.sin(t*.95+i*9)*size*.019
    const anchor=y+size*(type===4?.47:.39)
    const tilt=.045*Math.sin(t*.79+i*2.14) + kick*.07
    c.save()
    if(s[F.CALL_READY] && s[F.MELODY+s[F.CALL_INDEX]]!==i)c.globalAlpha*=.66
    glow(c,x,y,size*.97,color,(aim?.34:.23)+gleam*(this.opts.dim?.08:.39))
    if(aim || press || this.t-this.feedTime[i]<1.25)arc(c,x,y,size*.56,'#edfbefb0',1.8)
    // Root threads, nacre sphere and a constellation around a mature plant.
    const base=size*.17
    c.save();c.translate(x,anchor-1);c.scale(1,.31)
    glow(c,0,0,base*2.15,'#051831',.61)
    c.restore()
    const tentacles=this.opts.quality===0?3:5
    for(let j=0;j<tentacles;j++){
      const dir=(j-(tentacles-1)*.5)*base*(tentacles===3?.66:.37)
      const phase=t*1.79+i+j*.6, len=base*(.87+.22*Math.sin(i+j*4.8))*(1+kick*.53)
      const dx=dir+Math.sin(phase)*len*.43
      c.beginPath();c.moveTo(x+dir*.54,anchor-base*.24)
      c.bezierCurveTo(x+dir*.65+Math.cos(phase)*len*.32,anchor+len*.52,x+dx,anchor+len*.79,x+dx,anchor+len)
      c.lineWidth=Math.max(.7,size*.011);c.strokeStyle=color+'ae';c.stroke()
      fill(c,x+dx,anchor+len,Math.max(.93,base*.073),color)
      if(gleam>.12)glow(c,x+dx,anchor+len,base*.46,'#fff3af',gleam*.53)
    }
    if(type===0 || type===4 || level>3) {
      for(let j=0;j<4;j++){
        const sign=j%2===0?1:-1, h=size*(.25+(j%3)*.11)
        const dx=size*(.19+j*.065)*sign, tip=Math.sin(t*1.28+i+j)*size*.062
        c.beginPath();c.moveTo(x,anchor-4)
        c.bezierCurveTo(x+dx*.93,anchor-h*.16,x+dx+tip*.6,anchor-h*.4,x+dx+tip,anchor-h)
        c.lineWidth=1.1;c.strokeStyle=color+'b8';c.stroke()
        fill(c,x+dx+tip,anchor-h,1.5,color)
      }
    }
    if(mate>=0)glow(c,x+size*.17,y,size*.85,species[mate][2],.36)
    flower(c,this.art,type,x,anchor,size,tilt,mate)
    if(!this.opts.dim && gleam>0) {
      c.save();c.globalCompositeOperation='screen'
      glow(c,x,y,size*.69,'#ffd07d',gleam*.72);c.restore()
    }
    if(level>=3){
      for(let j=0;j<level-2;j++){
        const a=t*.46+TAU*j/(level-2)+i
        starShape(c,x+Math.cos(a)*size*.49,y+Math.sin(a)*size*.38,size*.055,'#fff5b3',a)
      }
    }
    c.restore()
  }
  swim(r,dt) {
    const c=this.c, s=r.s, t=this.stillTime
    for(let i=0;i<s[F.SHOAL];i++){
      const k=fin(i), host=s[k+F.HOST], target=this.points[host]
      if(!target)continue
      const src=this.points[s[k+F.FROM]]||target
      const a=t*(.73+.08*(i%4))+i*2.39
      const length=this.size(r,host)*.705
      const size=clamp(length*.82,25,this.short?34:72)*(i===1?.76:1)
      const travel=s[k+F.TRANSIT]
      const fraction=this.opts.still?1:smooth(1-travel/30)
      const guide=curve(src,target,i%2?1.2:-1.2)
      const pos=quad(src,guide,target,fraction)
      const phase=a*(i===2?4.2:5.1),spring=length*(travel?.12:.048)
      let destx=pos.x+length*Math.cos(a)+spring*Math.sin(phase)*.54
      let desty=pos.y-length*(.37+Math.sin(a)*.62)+spring*Math.cos(phase)
      for(let j=0;j<i;j++){
        const other=this.swimmers[j]
        if(!other)continue
        const dx=destx-other.x,dy=desty-other.y,d=Math.hypot(dx,dy)
        if(d>0&&d<size*1.13){destx+=dx/d*(size*1.13-d);desty+=dy/d*(size*1.13-d)}
      }
      destx=clamp(destx,size*.6,this.w-size*.6)
      desty=clamp(desty,this.rect.y-size*.52,this.h-57-size*.5)
      let v=this.swimmers[i]
      if(!v) {
        v=this.swimmers[i]={x:target.x,y:target.y,vx:0,vy:-50,angle:0,
          right:destx>target.x,age:0,turn:-1,trail:[]}
      }
      v.age+=dt
      if(this.opts.still) {v.x=destx;v.y=desty;v.angle=0}
      else {
        const sub=Math.ceil(dt*120)||1
        for(let j=0;j<sub;j++){
          const delta=dt/sub
          v.vx+=(107*(destx-v.x)-17*v.vx)*delta
          v.vy+=(107*(desty-v.y)-17*v.vy)*delta
          v.x+=v.vx*delta;v.y+=v.vy*delta
        }
        if(Math.abs(v.vx)>(travel?18:12)&&v.right!==(v.vx>0)&&v.age-v.turn>.34) {
          v.turn=v.age;v.right=v.vx>0
        }
        v.angle=mix(v.angle,(v.right?1:-1)*clamp(v.vy*.005,-.38,.38),1-Math.exp(-dt*8))
        if(!v.trail.length||t-v.trail[0].time>.055)v.trail.unshift({x:v.x,y:v.y,time:t})
        if(v.trail.length>10)v.trail.pop()
      }
      c.save()
      for(let m=1;m<v.trail.length;m++) {
        const p=v.trail[m]
        if(Math.hypot(p.x-v.x,p.y-v.y)<size*.32)continue
        fill(c,p.x,p.y,2*(1-m/11),'#aeeeff88')
      }
      const prog=1-s[k+F.CYCLE]/(s[k+F.SCHOOL_PERIOD]||1)
      const birth=this.opts.still?5:this.t-this.hatched[i]
      const w=size*(this.opts.still?1:Math.min(1,.28+v.age*1.9))*(1+.026*Math.sin(a*5))*(1+.26*Math.sin(Math.PI*clamp(birth/2,0,1)))
      glow(c,v.x,v.y,w*1.24,i===0?'#ffe89d':'#abfdff',.37)
      const cue=clamp((this.t-this.listenTime)/.74,0,1)
      const bank=Math.max(0,1-(v.age-v.turn)/.2)
      creature(c,this.art,i,v.x,v.y,w,v.right,v.angle,t,Math.hypot(v.vx,v.vy),
        Math.sin(cue*Math.PI),!this.opts.still&&(i===0||this.opts.quality>0),bank)
      if(birth<1.43){
        // A pearly egg opens around the emerging swimmer.
        const opening=clamp((birth-.77)/.66,0,1)
        const rad=w*(.72+.6*opening)
        c.globalAlpha=(1-opening)*.88
        for(let j=0;j<6;j++){
          const start=j*TAU/6+birth*.65
          arc(c,v.x,v.y,rad,'#fff7bd',1.8,start,start+TAU/6*(1-opening))
          starShape(c,v.x+rad*Math.cos(start),v.y+rad*Math.sin(start),3.7+2*opening,'#ffea9f',start)
        }
        arc(c,v.x,v.y,rad*.87,'#fffce2',2.9,3.61,4.24)
      }else if(prog>.52 && !s[F.CALL_READY]) {
        const rad=w*.67
        arc(c,v.x,v.y,rad,'#e8ffe8ba',1.6,-TAU/4,prog*TAU-TAU/4)
        if(prog>.9)starShape(c,v.x+rad*Math.cos(prog*TAU-TAU/4),v.y+rad*Math.sin(prog*TAU-TAU/4),5,'#fff6b5')
      }
      c.restore()
    }
  }
  visitor(r){
    const c=this.c, t=this.stillTime,s=r.s
    this.guestPoint=null
    if(!s[F.VISITOR] && this.t-this.welcomeTime>4)return
    const which=(s[F.VISITOR]||this.guest)-1
    if(which<0)return
    const enter=1-smooth((520-s[F.INVITE])/65)
    const exit=s[F.VISITOR]?0:smooth((this.t-this.welcomeTime)/4)
    const width=clamp(this.w*.105,62,155)
    const x=this.w-width*(.82+Math.sin(t*.42)*.11)+enter*width*2-exit*this.w*1.2
    const y=this.h*(.36+.054*Math.sin(.75*t))
    if(s[F.VISITOR])this.guestPoint={x,y,radius:width*.48}
    c.save();c.globalAlpha=.88
    glow(c,x,y,width*1.45,'#ffe090',.39)
    creature(c,this.art,guests[which][1],x,y,width*(which===4?.69:1),false,.12*Math.sin(t),t,88,0,!this.opts.still)
    for(let j=0;j<4;j++) {
      const a=j*TAU/4+t*.51
      starShape(c,x+Math.cos(a)*width*.66,y+Math.sin(a)*width*.63,5,'#ffdf8d',a)
    }
    c.restore()
  }
  particles(c) {
    this.drops=this.drops.filter(p=>this.t-p.start<p.duration)
    if(this.opts.still)return
    c.save()
    for(const p of this.drops){
      const age=this.t-p.start, a=age/p.duration,d=(1-Math.exp(-2*age))*.5
      const x=p.x+p.vx*d,y=p.y+p.vy*d-age*age*17
      c.globalAlpha=1-a
      const rad=(1-a*.65)*p.size
      if(p.kind===0)starShape(c,x,y,rad*2.4,p.color,a*TAU)
      else if(p.kind===1)arc(c,x,y,rad*1.42,'#e2ffffc7',1)
      else fill(c,x,y,rad*.73,p.color)
    }
    c.restore()
  }
  floats(r){
    const c=this.c
    for(const v of this.rewards){
      const age=this.t-v.start,p=this.points[v.n]
      if(!p||age<0) continue
      const k=this.size(r,v.n), small=this.small||this.short
      const floor=this.short?62:this.small?151:126
      const y=Math.max(floor,p.y-k*.45-(this.opts.still?12:age*(small?20:38)))
      const font=v.strong?(small?15:18):(small?12:14)
      c.save()
      c.globalAlpha=clamp((1.23-age)*3,0,1)*(v.strong?1:.79)
      c.textAlign='center';c.textBaseline='middle'
      c.font='850 '+font+'px Nunito, sans-serif'
      c.lineWidth=3.5;c.strokeStyle='#061a36c9'
      const text='+'+v.value.toLocaleString('en-US')
      c.strokeText(text,p.x,y);c.fillStyle='#fff1ab';c.fillText(text,p.x,y)
      if(v.sync||v.twin) {
        const str=(v.sync===2?'Perfect':v.sync?'Sync':'Twin')+(v.streak>1?' · '+v.streak:'')
        c.font='850 '+(font-2)+'px Nunito, sans-serif'
        c.strokeText(str,p.x,y-font-3);c.fillStyle='#a5fff4';c.fillText(str,p.x,y-font-3)
      }
      c.restore()
    }
  }
  candidates(r,ui){
    const c=this.c,t=this.stillTime
    for(let i=0;i<r.s[F.SIZE];i++){
      if(!(ui.candidates & (1<<i)))continue
      const p=this.points[i],base=this.size(r,i)
      const x=p.x-base*.31,y=p.y-base*.31
      const lit=i===ui.hover||i===ui.index
      const rad=clamp(base*.17,9,13)+(lit?1.3:0)
      fill(c,x,y,rad,'#032d42ee')
      arc(c,x,y,rad,'#8dffdc',1.25)
      starShape(c,x,y,rad*(.79+Math.sin(t*3)*.094),'#a0ffe7')
    }
  }
  beat(r,ui){
    const c=this.c,s=r.s,n=s[F.LAST_ROOT],p=this.points[n]
    if(!p||s[F.LAST]<0)return
    const ticks=s[F.CLOCK]-s[F.LAST]
    if(ticks>F.INTERVAL*4&&!s[F.RELAX])return
    const fraction=(ticks%F.INTERVAL)/F.INTERVAL
    const radius=Math.max(25,this.size(r,n)*.6)
    const can=r.q('timing',n)>0
    const tint=can?'#ffe08e':'#a0effe'
    c.save()
    c.globalAlpha=can?1:.68
    arc(c,p.x,p.y,radius,tint,can?1.8:1)
    if(!this.opts.still) {
      const r0=radius*(1.86-.86*fraction)
      arc(c,p.x,p.y,r0,tint+'c9',1.4,-Math.PI*.5+fraction*TAU,Math.PI*1.5)
      for(let j=0;j<4;j++) {
        const a=j*Math.PI*.5
        starShape(c,p.x+Math.cos(a)*r0,p.y+Math.sin(a)*r0,can?6.3:4.1,tint)
      }
    } else arc(c,p.x,p.y,radius+4,tint+'c0',2,-Math.PI*.5,fraction*TAU-Math.PI*.5)
    if(s[F.SYNCS]<1 || this.opts.contrast) {
      tag(c,can?'Tap now':'Wait',p.x,p.y+radius+14,tint,this.short?11:13)
    }
    c.restore()
  }
  sunDrop(r){
    const i=r.s[F.STAR]-1,p=this.points[i],radius=this.size(r,i)*.41
    if(!p)return
    const x=p.x+radius*.79,y=p.y-radius*.82+Math.sin(this.stillTime*3)*3
    this.starPoint={x,y}
    const c=this.c
    glow(c,x,y,33,'#ffba41',.91)
    arc(c,x,y,14,'#ffda87cc',1)
    starShape(c,x,y,12,'#ffffcf',this.stillTime*.44)
  }
  phrase(r) {
    const c=this.c,s=r.s,idx=s[F.CALL_INDEX]
    if(idx>=9||s[F.SILENCE])return
    const n=s[F.MELODY+idx],p=this.points[n],rad=this.size(r,n)*.61
    const a=this.stillTime
    c.save()
    glow(c,p.x,p.y,rad*2.3,'#ffca64',.46)
    const col=this.shake>this.t?'#ffa98a':'#fff59e'
    arc(c,p.x,p.y,rad,col,2.5)
    arc(c,p.x,p.y,rad+5+3*Math.sin(a*3),col+'9a',1.5)
    for(let j=0;j<6;j++) {
      const t=a*.48+TAU*j/6
      starShape(c,p.x+(rad+6)*Math.cos(t),p.y+(rad+6)*Math.sin(t),5,col,t)
    }
    tag(c,'Play  '+(1+idx),p.x,p.y-rad-16,col,14)
    c.restore()
  }
  pilgrims(r,ui) {
    const d=r.s[F.DEPTH],w=this.w,h=this.h,c=this.c,t=this.t
    const endingAge=t-this.whaleTime
    const story=d===7 && endingAge<23
    const rare=d===7 && !story&&(this.stillTime%82)<29
    const glimmer=d>=1&&d<7&&((this.stillTime+62)%130)<21
    const opening=d===0&&this.t<=19
    const reply=t-this.callTime<5.5
    if(!story&&!rare&&!glimmer&&!opening&&!reply&&!ui.cinematic)return
    const detailed=story||rare||ui.cinematic
    const span=story?23:rare?29:opening?19:reply?5.5:21
    let phase=story?endingAge/span:rare?(this.stillTime%82)/span:opening?this.t/span:reply?(t-this.callTime)/span:((this.stillTime+62)%130)/span
    if(this.opts.still)phase=.48
    if(opening)phase=.23+phase*.77
    const width=Math.min(w*(this.portrait?(story?.978:1.15):.79),h*1.65)
    const size=story||ui.cinematic?width*.98:width
    const sway=this.stillTime*.65
    const x=story?mix(w+size*.48,w*.5,smooth(phase*2.8))-smooth((phase-.65)*2.7)*w*1.08:
      w+size*.6-(w+size*1.23)*phase
    const y=h*(story?(this.portrait?.404:.43):rare?.34:opening?.34:.41)+Math.sin(sway)*Math.min(17,h*.025)
    const op=story||ui.cinematic?1:rare?.52:reply?.62:opening?.74:.48
    c.save()
    c.globalAlpha=op*(opening?clamp(1-(t-4.6)/13,0,1):1)
    if(!detailed)glow(c,x-size*.05,y-size*.08,size*.69,'#25c6e4',.32)
    if(story||ui.cinematic) {
      c.fillStyle='#00264f44';c.fillRect(0,0,w,h)
      glow(c,x-size*.04,y,size*.79,'#57dadc',.28)
    }
    c.save()
    const pitch=-.04+Math.sin(sway*.73)*.057
    c.translate(x,y);c.rotate(pitch)
    if(detailed)whale(c,this.art.pilgrim,size,this.stillTime,false,!this.opts.still)
    else farWhale(c,this.art.pilgrim,size,this.stillTime,!this.opts.still)
    c.restore()
    if(detailed&&this.art.calf){
      if(!this.opts.still)breath(c,x,y-size*.22*pitch,size,this.stillTime,op*.85)
      const z=size*(this.portrait?.55:.44)
      const cx=x+size*.08+Math.cos(sway*.8)*.098*size
      const cy=y+size*(this.portrait?.34:.202)+Math.sin(sway+.2)*Math.min(h*.023,size*.033)
      c.save();c.translate(cx,cy);c.rotate(.12*Math.cos(sway*.91))
      whale(c,this.art.calf,z,this.stillTime,true,!this.opts.still)
      c.restore()
    }
    c.restore()
  }
}
