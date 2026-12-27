import { faces } from '../assets/icons.js'
import { sheet, clamp, TAU, glow } from './water.js'

// Shoulder, ear, fin and tail pivots in the two illustration atlases.
// Each hinged part is a rigid, clipped layer with a short overlap at the
// joint. The delayed stroke of a second fin keeps each species distinct.
// [pivot x, y, stroke, phase, mask, depth]
const joints=[
  [
    [176,245,.14,.93,'M142 87L140 237 181 250 Q221 206 285 180 L349 159 354 75Z',-1],
    [195,253,.16,0,'M176 244Q193 249 207 262L252 242 417 284 438 119 366 119 326 169 288 177Q225 199 176 244Z']
  ],
  [[777,286,.26,.1,'M767 274L768 295 790 307 803 330 815 350H900V208L856 211 832 218 799 259Z']],
  [[1247,260,.094,.45,'M1065 245L1172 227 1258 209 1325 221 1361 242 1460 264 1460 489H1054Z',-1,
    'M1056 221L1457 206 1453 244 1361 252 1353 258 1300 252 1232 245 1138 268 1065 282Z']],
  [[336,704,.18,-.75,'M297 709L348 724 370 708 H500V574 H273Z',-1,27]],
  [[609,775,.126,1.1,'M524 780Q568 775 593 776L648 779 641 694 519 676Z',-1,'M523 768L562 771 637 762 660 738 667 800 521 794Z']],
  [
    [1140,759,.23,.6,'M1084 735L1140 740 1167 767 1164 791 1151 864 1070 844Z',-1],
    [1222,768,-.21,0,'M1196 734L1184 771 1189 832 1204 891 1268 912 1340 912 1325 818 1292 799 1248 755Z',1,
      'M1169 709H1304V799H1237L1204 787 1174 777Z']
  ],
  [
    [196,196,.133,.82,'M164 195L203 214Q293 107 377 168L395 162 410 101 188 103Z',-1],
    [203,210,.12,0,'M187 205L204 222Q239 188 306 236L355 239 438 235 445 131 414 131 375 163 Q285 101 187 205Z']
  ],
  [
    [840,285,.21,-.52,'M836 267L830 308 980 300 975 192 870 207Z',-1,21]
  ],
  [
    [1349,147,.14,1.4,'M1308 157L1363 177 1509 178 1514 73 1346 68Z',-1,25]
  ],
  [
    [152,744,.198,.65,'M119 723L173 763 151 820 143 869 68 864 86 746Z',-1],
    [231,747,-.204,0,'M212 708L185 774 197 842 258 911 379 908 351 827 313 802 272 751Z',1,
      'M177 699H327V790H224L181 772Z']
  ],
  [
    [668,708,.173,.13,'M569 711Q625 702 683 722L678 686 655 644 661 551H550Z',-1,58]
  ],
  [
    [1225,690,.14,.45,'M1198 678Q1231 710 1249 736L1262 752 1271 768 1349 804 1480 741 1478 554 1370 568 1321 598 1272 603 1248 654Z',-1,55]
  ]
]
const eyes=[
  [153,288,13,14,'#faeac6'],[690,173,15,14,'#f49b88'],[1158,161,12,13,'#a6dace'],
  [110,797,16,15,'#efc8bb'],[702,696,20,21,'#ffb26f'],[1099,680,16,15,'#edc57f'],
  null,[591,229,14,14,'#f6e3c3'],[1080,213,15,14,'#bbbef2'],
  [115,670,17,12,'#ead39d'],[723,641,17,18,'#ffbb59'],[1164,564,11,10,'#ffbf70']
]
const tempos=[4.5,7.3,3.1,3.9,5.6,3.2,4.26,4.5,2.8,3.4,5.5,4.3]
const cache=new WeakMap()
function rig(pic,id){
  if(!cache.has(pic))cache.set(pic,[])
  const cast=cache.get(pic)
  if(cast[id])return cast[id]
  const [x,y,w,h]=faces[id]
  const torso=sheet(w,h),base=torso.getContext('2d')
  base.translate(-x,-y)
  base.drawImage(pic,0,0)
  const parts=joints[id].map(([u,v,tilt,shift,d,b,radius])=>{
    const ink=sheet(w,h),ctx=ink.getContext('2d')
    ctx.translate(-x,-y)
    const mask=new Path2D(d)
    ctx.clip(mask)
    ctx.drawImage(pic,0,0)
    base.save()
    base.globalCompositeOperation='destination-out'
    base.fill(mask)
    base.restore()
    // Leave a socket at the pivot so an upstroke never opens a crack.
    base.save()
    if(typeof radius==='string')base.clip(new Path2D(radius))
    else {
      base.beginPath();base.arc(u,v,radius||(id===0||id===6?24:37),0,TAU);base.clip()
    }
    base.drawImage(pic,0,0)
    base.restore()
    return {ink,u,v,tilt,shift,behind:b===-1}
  })
  cast[id]={torso,parts}
  return cast[id]
}
function eyelid(c,t,id) {
  if(!eyes[id])return
  const p=(t+.55+id*2.341)%(4.4+id%3*.95)
  if(p>.23)return
  const [x,y,w,h,col]=eyes[id]
  const shut=Math.sin(p*Math.PI/.23)
  c.save()
  c.translate(x,y)
  c.rotate(-.23)
  c.fillStyle=col
  c.beginPath();c.ellipse(0,0,w*1.14,h*1.1,0,0,TAU)
  c.clip()
  c.fillRect(-w*1.2,-h*1.2,w*2.4,h*2.45*shut)
  const line=h*(shut*1.49-1.46)
  c.beginPath();c.moveTo(-w,line);c.quadraticCurveTo(0,line-h*.8,w,line)
  c.lineWidth=4.2;c.strokeStyle='#3f2440';c.stroke()
  c.restore()
}
export function creature(c,art,id,x,y,width,right,angle,t,speed=0,cue=0,animate=true,bank=0) {
  const [sx,sy,sw,sh]=faces[id]
  const pic=id<6?art.drifters:art.voyagers
  if(!pic)return
  const unit=width/sw
  c.save()
  c.translate(x,y);c.rotate(angle)
  c.scale((right?-1:1)*unit*(1-.27*bank),unit)
  c.translate(-sx-sw/2,-sy-sh/2)
  if(!animate) {
    c.drawImage(pic,sx,sy,sw,sh,sx,sy,sw,sh)
    c.restore();return
  }
  const {torso,parts}=rig(pic,id)
  const phase=t*tempos[id]+1.13*id
  const stroke=p=>{
    const drive=(.59+Math.min(1,speed/280)*.58)*Math.sin(phase+p.shift)
    let turn=drive*p.tilt
    if((id===0||id===6)&&!p.shift)turn+=.174*cue
    c.save()
    c.translate(p.u,p.v);c.rotate(turn)
    c.drawImage(p.ink,sx-p.u,sy-p.v)
    c.restore()
  }
  for(const p of parts)if(p.behind)stroke(p)
  c.drawImage(torso,sx,sy)
  for(const p of parts)if(!p.behind)stroke(p)
  eyelid(c,t,id)
  if(cue && eyes[id]) {
    const [u,v]=eyes[id]
    glow(c,u-9,v+sw*.067,sw*.13,'#ffb26e',clamp(cue,0,1)*.75)
  }
  c.restore()
}
