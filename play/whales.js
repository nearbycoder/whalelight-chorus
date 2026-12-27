import { TAU, sheet, clamp, glow, starShape } from './water.js'

// Measured pivots in the original 1774 × 887 art. The torso is rigid.
// Flukes sweep vertically behind the narrow tail stock. Each pectoral fin
// rotates at the shoulder with a smaller, delayed, stabilising stroke.
const dam={
  eye:[453,384,27,14],hinge:[1280,366],
  tail:[1202,0,572,500],body:[15,163,1323,420],
  silhouette:'M0 0H1400V562H935 Q760 564 562 553 Q423 549 315 534 L0 550Z',
  back:[428,528,320,280],backPivot:[514,535],
  rear:'M451 537Q519 549 570 549L739 759V810H439Z',
  arm:[658,415,504,470],armPivot:[738,468],
  near:'M675 457Q705 426 764 437 C819 441 841 479 872 485 Q899 500 915 540L951 563 1160 790 1153 888 735 880 720 534Q718 503 682 479Z',
  join:'M692 471 Q763 436 854 484 L911 548 Q831 558 724 552 Q719 500 692 471',
  stars:[[269,328],[389,275],[568,384],[638,327],[765,301],[878,273],[936,384],[1002,314],[1134,306],[1271,354]]
}
const calf={
  eye:[555,397,44,27],hinge:[1174,445],
  tail:[1090,53,562,551],body:[211,196,1025,485],
  silhouette:'M0 0H1300V661H928 Q809 634 667 629 Q565 615 474 598 L0 570Z',
  back:[486,592,272,204],backPivot:[575,607],
  rear:'M502 600L652 619 750 732V780H486Z',
  arm:[682,450,360,344],armPivot:[765,535],
  near:'M706 510Q727 470 787 483C835 490 830 516 870 530Q923 540 935 604L988 656 1038 707V785L767 782 746 589Q694 556 706 510Z',
  join:'M730 539L757 503 858 538 933 620 Q860 634 754 628Z',
  stars:[[375,345],[559,278],[717,316],[868,395],[951,370],[1053,391],[1148,420]]
}
const cache=new WeakMap()
function layer(img,rect,clip,fade=null) {
  const [x,y,w,h]=rect,tex=sheet(w,h),ctx=tex.getContext('2d')
  ctx.translate(-x,-y)
  if(clip)ctx.clip(new Path2D(clip))
  ctx.drawImage(img,0,0)
  if(fade){
    const ink=ctx.createLinearGradient(fade[0],0,fade[1],0)
    ink.addColorStop(0,'#0000');ink.addColorStop(1,'#000')
    ctx.globalCompositeOperation='destination-in'
    ctx.fillStyle=ink;ctx.fillRect(x,y,w,h)
  }
  return {tex,x,y}
}
function parts(pic,m) {
  if(cache.has(pic))return cache.get(pic)
  const px=m.hinge[0]
  const result={
    rear:layer(pic,m.back,m.rear),
    tail:layer(pic,m.tail,null,[px-70,px+7]),
    body:layer(pic,m.body,m.silhouette,[px+52,px+11]),
    near:layer(pic,m.arm,m.near)
  }
  cache.set(pic,result)
  return result
}
function swing(c,part,[u,v],angle){
  c.save()
  c.translate(u,v);c.rotate(angle)
  c.drawImage(part.tex,part.x-u,part.y-v)
  c.restore()
}
function blink(c,m,t,small) {
  const age=(t+(small?2.7:1.9))%(small?5.8:8.25)
  const [x,y,w,h]=m.eye
  if(age<.39){
    const k=Math.sin(Math.PI*age/.39)**1.4
    const base=small?'#80a5ee':'#1a4c96'
    c.save()
    c.translate(x,y);c.rotate(small?.02:-.14)
    c.beginPath();c.moveTo(-w,h)
    c.quadraticCurveTo(-w*.78,-h*2,w*.1,-h*1.8);c.quadraticCurveTo(w*.78,-h*1.5,w,h*.81)
    c.quadraticCurveTo(0,h*(k*3.1-2.26),-w,h);c.fillStyle=base;c.fill()
    c.beginPath();c.moveTo(-w,h);c.quadraticCurveTo(0,h*(k*3.1-2.26),w,h*.81)
    c.lineWidth=3.3;c.strokeStyle='#04163d';c.stroke()
    c.restore()
  }
}

export function whale(c,pic,size,t,small=false,moving=true){
  const m=small?calf:dam
  const phase=moving?t*(small?2.32:1.15)+(small?1.12:0):0
  const partsNow=parts(pic,m)
  const {body,rear,near,tail}=partsNow
  const drift=moving?Math.cos(phase+.42):0
  c.save()
  c.scale(size/1774,size/1774)
  c.translate(-887,-443.5)
  swing(c,rear,m.backPivot,drift*(small?.15:.09))
  swing(c,tail,m.hinge,Math.sin(phase)*(small?.19:.136))
  c.drawImage(body.tex,body.x,body.y)
  // Fill the crescent under a lifted flipper, behind the shoulder joint.
  const fold=c.createLinearGradient(m.armPivot[0],m.armPivot[1],m.armPivot[0]+24,m.armPivot[1]+110)
  fold.addColorStop(0,small?'#4886b2':'#10366f')
  fold.addColorStop(.57,small?'#73afc8':'#305f96')
  fold.addColorStop(1,small?'#f0dcbd':'#b3cedb')
  c.fillStyle=fold;c.fill(new Path2D(m.join))
  swing(c,near,m.armPivot,-drift*(small?.18:.102))
  if(moving)blink(c,m,t,small)
  for(const [i,pt] of m.stars.entries()) {
    if(i===m.stars.length-1)continue
    const [x,y]=pt
    const pulse=(.5+.5*Math.sin(t*1.65-.84*i))**4
    glow(c,x,y,48,'#ffbc4f',.5*pulse)
    if(pulse>.14){
      c.save();c.globalAlpha*=pulse
      starShape(c,x,y,12,'#ffffcd',.2)
      c.restore()
    }
  }
  c.restore()
}

// Air rises from the whale's crown. Successive bubbles separate as the
// swimmer moves on. The trail catches the light, then disperses.
export function breath(c,x,y,size,time,strength){
  if(!strength)return
  c.save()
  const phase=time%7.3
  for(let i=0;i<15;i++){
    const age=phase-i*.075
    if(age<0||age>3.6)continue
    const bx=x+size*(-.222+Math.sin(i*3.14+.5)*.009+age*.065+age*Math.cos(i*7+age*2)*.013)
    const by=y-size*(.113+age*(.071+(i%4)*.008)+.004*age*age)
    const radius=clamp(size*.0038,1.7,7)*(.52+i%5*.23)
    c.globalAlpha=strength*(1-age/3.6)*Math.min(1,age*3)
    c.beginPath();c.arc(bx,by,radius,0,TAU)
    c.lineWidth=.9;c.strokeStyle='#82f3ffb5';c.stroke()
    c.beginPath();c.arc(bx-radius*.38,by-radius*.39,radius*.29,0,TAU)
    c.fillStyle='#fff7cf';c.fill()
  }
  c.restore()
}

// The distant whale is the same rig in blue backlight. Composite its
// whole silhouette once so the overlapping joints do not show through.
const veils=new WeakMap()
export function farWhale(c,pic,size,t,move) {
  let tex=veils.get(pic)
  const frame=move?Math.round(t*24):0
  if(!tex) {
    tex=sheet(992,526)
    veils.set(pic,tex)
  }
  if(tex.frame!==frame) {
    const u=tex.getContext('2d')
    const {body,near,rear,tail}=parts(pic,dam),phase=frame/24*1.06
    u.save()
    u.clearRect(0,0,tex.width,tex.height)
    u.translate(18,23);u.scale(.54,.54)
    swing(u,rear,dam.backPivot,.104*Math.cos(phase))
    swing(u,tail,dam.hinge,.17*Math.sin(phase))
    u.drawImage(body.tex,body.x,body.y)
    u.fillStyle='#0d447f';u.fill(new Path2D(dam.join))
    swing(u,near,dam.armPivot,-.109*Math.cos(phase+.36))
    const shade=u.createLinearGradient(0,200,60,758)
    shade.addColorStop(0,'#053765')
    shade.addColorStop(.46,'#021a42')
    shade.addColorStop(.7,'#043261')
    shade.addColorStop(1,'#002252')
    u.globalCompositeOperation='source-in'
    u.fillStyle=shade;u.fillRect(-50,-50,1910,1050)
    u.globalCompositeOperation='source-atop'
    // One faint string of lights, later recognizable on her back.
    for(let i=0;i<dam.stars.length-1;i++) {
      const [x,y]=dam.stars[i]
      const f=(.5+.5*Math.cos(phase*1.9-.61*i))**3
      glow(u,x,y,54,'#7ae9ff',.24*f)
      u.fillStyle='rgba(171,238,249,'+(.12+f*.55)+')'
      u.beginPath();u.arc(x,y,3.3+f*2.1,0,TAU);u.fill()
    }
    u.restore()
    tex.frame=frame
  }
  c.drawImage(tex,-size*.518,-size*.275,size*1.036,size*.55)
}
