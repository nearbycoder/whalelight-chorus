// Composited underwater set. Rays through a periodic rippled surface are
// accumulated in a small tiled irradiance map, reused at two moving depths.
export const TAU=Math.PI*2
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export const mix=(x,y,t)=>x+(y-x)*t
export const smooth=t=>{t=clamp(t,0,1); return t*t*(3-2*t)}
export function dice(seed=7423) {
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
export function sheet(w,h=w) {
  const c=document.createElement('canvas')
  c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h))
  return c
}
const glows=new Map()
export function glow(ctx,x,y,r,col,opacity=1) {
  if(r<=0 || opacity<=0)return
  let tex=glows.get(col)
  if(!tex){
    tex=sheet(144)
    const c=tex.getContext('2d'),g=c.createRadialGradient(72,72,0,72,72,72)
    for(const [stop,alpha] of [[0,'ff'],[.13,'ce'],[.32,'75'],[.56,'30'],[.8,'0e'],[1,'00']])
      g.addColorStop(stop,col+alpha)
    c.fillStyle=g;c.fillRect(0,0,144,144)
    glows.set(col,tex)
  }
  const a=ctx.globalAlpha
  ctx.globalAlpha=a*clamp(opacity,0,1)
  ctx.drawImage(tex,x-r,y-r,r*2,r*2)
  ctx.globalAlpha=a
}
export function starShape(c,x,y,r,fill,tilt=0) {
  c.save();c.translate(x,y);c.rotate(tilt)
  c.beginPath();c.moveTo(0,-r)
  for(let j=0;j<4;j++){
    c.quadraticCurveTo(.1*r,-.1*r,r*.72,0)
    c.rotate(Math.PI/2)
  }
  c.fillStyle=fill;c.fill();c.restore()
}
function refraction(seed) {
  const size=192, w=sheet(size), ctx=w.getContext('2d')
  const data=ctx.createImageData(size,size), hits=new Float32Array(size*size)
  const noise=dice(seed)
  const waves=Array.from({length:8},(_,i)=>{
    const dx=1+Math.floor(noise()*4),dy=(1+Math.floor(noise()*4))*(i%2===0?1:-1)
    return {dx,dy,phi:TAU*noise(),amp:1.6/Math.sqrt(dx*dx+dy*dy)}
  })
  for(let x=0;x<size;x+=.5) for(let y=0;y<size;y+=.5) {
    let u=x,v=y
    for(const wv of waves) {
      const h=wv.amp*Math.cos((wv.dx*x+wv.dy*y)*TAU/size+wv.phi)
      u+=wv.dx*h*2.8;v+=wv.dy*h*2.8
    }
    const col=Math.floor(u),row=Math.floor(v),fx=u-col,fy=v-row
    const i=(col+size)%size,j=(row+size)%size,k=(i+1)%size,l=(j+1)%size
    hits[i+j*size]+=(1-fx)*(1-fy)
    hits[k+j*size]+=fx*(1-fy)
    hits[i+l*size]+=(1-fx)*fy
    hits[k+l*size]+=fx*fy
  }
  for(let i=0;i<hits.length;i++){
    const a=i*4
    data.data[a]=146; data.data[a+1]=239; data.data[a+2]=255
    data.data[a+3]=clamp((hits[i]-4.5)*18,0,210)
  }
  ctx.putImageData(data,0,0)
  return w
}

export class Water {
  constructor(art){
    this.art=art
    const rnd=dice()
    this.dust=Array.from({length:208},(_,i)=>({x:rnd(),y:rnd(),s:.1+rnd()*.9,f:TAU*rnd(),gold:i%6===0}))
    this.rays=Array.from({length:13},(_,i)=>({x:rnd()*.31-.14,p:rnd()*TAU,w:.008+rnd()*.052,a:.025+(i%5)*.014}))
    this.flock=Array.from({length:48},(_,i)=>({x:rnd(),y:rnd()-.5,s:.6+rnd()*.8,p:rnd()*TAU,q:i%3}))
    this.maps=[refraction(7),refraction(1169)]
    this.scene=-1
    this.back=sheet(2,2)
    this.garden=sheet(2,2)
    this.lit=sheet(2,2)
  }
  bake(w,h,d,ratio) {
    this.scene=d
    this.expensive=0
    this.lightTime=-1
    const pic=this.backdrop(d)
    this.painting=pic
    const bg=this.back, front=this.garden
    bg.width=front.width=Math.floor(w*ratio)
    bg.height=front.height=Math.floor(h*ratio)
    const c=bg.getContext('2d'),f=front.getContext('2d')
    c.scale(ratio,ratio);f.scale(ratio,ratio)
    // Keep the arches and cliff silhouettes in frame in either orientation.
    const natural=pic.width/pic.height
    const dw=Math.max(w,Math.min(h*natural,w*1.65)),dh=Math.max(h,Math.min(w/natural,h*1.2))
    c.drawImage(pic,(w-dw)*.5,(h-dh)*.24,dw,dh)
    c.globalCompositeOperation='source-over'
    const hue=['#00224919','#047f8830','#492e9c32','#24147718','#73186436','#117ca520','#20338714','#08645212'][d]
    c.fillStyle=hue;c.fillRect(0,0,w,h)
    const veil=c.createRadialGradient(.5*w,.48*h,.08*h,.5*w,.46*h,.65*Math.hypot(w,h))
    veil.addColorStop(0,'#00132f0a');veil.addColorStop(.52,'#0116391d');veil.addColorStop(1,'#000e2da6')
    c.fillStyle=veil;c.fillRect(0,0,w,h)
    const fade=c.createLinearGradient(0,0,0,h)
    fade.addColorStop(0,'#000e2d8f');fade.addColorStop(.24,'#00153300')
    fade.addColorStop(.68,'#00092d06');fade.addColorStop(1,'#000d27ad')
    c.fillStyle=fade;c.fillRect(0,0,w,h)
    const dim=clamp(h*.84,w*.3,h*1.1)
    f.globalAlpha=d===3||d===4?.6:1
    f.drawImage(this.art.fringe,-w*.01,h-dim,w*1.02,dim)
    f.globalAlpha=1
    const ground=f.createLinearGradient(0,h*.82,0,h)
    ground.addColorStop(0,'#000e2700')
    ground.addColorStop(1,'#000e2795')
    f.fillStyle=ground
    f.fillRect(0,h*.82,w,h*.18)
  }
  backdrop(d){return (d>=6?this.art.cradle:d>=3?this.art.cavern:null)||this.art.lagoon}
  light(c,w,h,d,tm,opts) {
    c.save()
    c.globalCompositeOperation='screen'
    const sx=d<3?.69:d<6?.15:.58
    const inclination=d>=3&&d<6?.42:-.48
    for(const r of this.rays){
      const x=w*(sx+r.x+.017*Math.sin(tm*.15+r.p))
      const width=w*r.w*.74
      const slit=inclination+Math.sin(tm*.13+r.p)*.08
      c.save();c.translate(x,-4);c.transform(1,0,slit,1,0,0)
      const g=c.createLinearGradient(0,0,0,h*.91)
      g.addColorStop(0,'#b5fdff');g.addColorStop(.42,'#64e7ee88');g.addColorStop(1,'#60dafa00')
      c.globalAlpha=r.a*(.74+.26*Math.sin(tm*.33+r.p))
      c.fillStyle=g;c.beginPath();c.moveTo(-width/2,0);c.lineTo(width/2,0)
      c.lineTo(width*1.45,h*.91);c.lineTo(-width*.91,h*.91);c.fill();c.restore()
    }
    if(opts.quality!==0) {
      for(let j=0;j<2;j++) {
        c.save()
        const size=Math.max(w/2,420)*(1+j*.27)
        const step=size*(.38+.025*Math.cos(tm*.24+j))
        const x0=(Math.sin(tm*.13+j)*.13+.2)*size
        const y0=step*(.56+.25*Math.cos(tm*.18+j))
        c.globalAlpha=(opts.dim?.035:.062)*(d===4?.55:1)
        c.transform(1,0,-.29,1,0,0)
        for(let x=-size+x0;x<w+h*.29;x+=size)
          for(let y=-step+y0;y<h;y+=step)c.drawImage(this.maps[j],x,y,size+.6,step+.6)
        c.restore()
      }
    }
    c.restore()
  }
  paint(c,w,h,d,t,opts,shift,ratio) {
    const low=opts.quality===0,tm=opts.still?0:t
    if(this.scene!==d || this.painting!==this.backdrop(d) || this.back.width!==Math.floor(w*ratio) || this.back.height!==Math.floor(h*ratio)) this.bake(w,h,d,ratio)
    // On software canvases, full-frame screen blends can exceed the frame
    // budget. Reuse the slow light field at sea depth. No foreground,
    // swimmer, wave or beat ornament goes into this lower-frequency pass.
    if(low||opts.quality===1&&this.expensive>=6){
      const surface=this.lit, density=Math.min(ratio,Math.sqrt(670000/(w*h)))
      if(this.lightTime<0||tm<this.lightTime||tm-this.lightTime>=.084||opts.dim!==this.dim){
        const cols=Math.floor(w*density),rows=Math.floor(h*density)
        if(surface.width!==cols||surface.height!==rows){surface.width=cols;surface.height=rows}
        const brush=surface.getContext('2d',{alpha:false})
        brush.setTransform(cols/w,0,0,rows/h,0,0)
        brush.drawImage(this.back,0,0,w,h)
        this.light(brush,w,h,d,tm,opts)
        this.lightTime=tm
        this.dim=opts.dim
      }
      c.drawImage(surface,0,0,w,h)
    }else{
      const now=performance.now()
      c.drawImage(this.back,0,0,w,h)
      this.light(c,w,h,d,tm,opts)
      const took=performance.now()-now
      this.expensive=Math.max(0,this.expensive+(took>8?1:-1))
    }
    this.shoals(c,w,h,d,tm,low)
    const deep=d===3||d===4
    if(deep || d===1 || d===5) {
      for(let i=0;i<(low?3:7);i++){
        const x=(.08+((i*.39+.08*Math.sin(tm*.07+i))%.9))*w
        const y=h*(1.18-((i*.133+tm*.016)%1.3))
        const r=clamp(h*(.026+.015*(i%3)),12,64)
        c.save();c.translate(x,y);c.rotate(.12*Math.sin(tm*.65+i));c.globalAlpha=.14+.04*(i%3)
        glow(c,0,0,r*2.9,'#5bf9ff',.65)
        c.drawImage(this.art.drifters,1048,50,417,446,-r*.52,-r*.54,r*1.04,r*1.1)
        c.restore()
      }
    }
    c.save()
    c.globalCompositeOperation='screen'
    for(let i=0;i<(low?67:opts.quality===2?208:145);i++) {
      const p=this.dust[i]
      const x=((p.x*1.08+1.08+Math.sin(p.f+tm*.27)*.013+tm*.003*p.s)%1.08-.04)*w+shift*p.s*7
      const y=(1.08-(p.y*1.16+tm*.012*p.s)%1.16)*h
      const r=.36+p.s*p.s*1.18
      const a=(.32+.15*Math.sin(tm*1.18+p.f)+.11*Math.cos(tm*2.7+p.f))*p.s+.2
      if(p.gold){
        glow(c,x,y,r*6,'#ffc56c',a*.64)
        if(i%12===0){c.globalAlpha=a;starShape(c,x,y,2.9*r,'#ffdb8a');c.globalAlpha=1;continue}
      }
      c.globalAlpha=a
      c.fillStyle=p.gold?'#ffde94':'#8afaff'
      c.beginPath();c.arc(x,y,r,0,TAU);c.fill()
      c.globalAlpha=1
    }
    c.restore()
  }
  shoals(c,w,h,d,t,low) {
    c.save()
    const mobile=w<600
    for(let i=0;i<(low?19:mobile?30:48);i++){
      const f=this.flock[i], j=f.q
      const x0=(t*(.025+.008*j)+j*.51+.17)%1.6
      const x=(x0-.46+f.x*.31+.017*Math.sin(t*.8+f.p))*w
      const y=(.21+j*.23+f.y*(.07+f.x*.1)+Math.sin(t*.36+j+f.x)*.06+.006*Math.sin(t*2+f.p))*h
      const len=clamp(w*.012,6,18)*f.s
      const dir=j===1?-1:1
      c.save();c.translate(j===1?w-x:x,y)
      c.rotate(.13*Math.sin(t*.59+f.p))
      c.scale(dir*len,len)
      const s=Math.cos(t*7+f.p)*.16
      c.fillStyle=j===1?'#43bdc9':j===2?'#042c55':'#041b40'
      c.globalAlpha=(j===1?.19:.42)*(d===3?.7:1)
      c.beginPath();c.moveTo(.54,0);c.quadraticCurveTo(.14,-.29,-.29,-.034)
      c.lineTo(-.57,-.17+s);c.lineTo(-.52,.17+s);c.lineTo(-.29,.036)
      c.quadraticCurveTo(.16,.27,.54,0);c.fill()
      if(i%4===0){
        c.fillStyle='#a5e8d7';c.fillRect(.19,-.053,.09,.05)
      }
      c.restore()
    }
    c.restore()
  }
  foreground(c,w,h,d,t,opts) {
    c.save()
    // Articulated ribbons flex from their rooted ends. Curves grow narrower
    // as they turn away from the ice-blue surface light.
    const tm=opts.still?1:t
    for(const side of [1,-1]){
      c.save()
      if(side<0){c.translate(w,0);c.scale(-1,1)}
      const width=Math.min(h,w*.85)
      for(let i=0;i<6;i++){
        const x=width*(.013+i*.023), y=h*.97, base=.16+.21*((i*9+2)%7)/7
        const height=h*(base-i*.009)*(side===1?1:.88)
        const phase=tm*.48+side*3+i*9.78
        const wave=Math.sin(phase)*width*.023
        c.save();c.translate(x,y)
        c.globalAlpha=d===3||d===4?.44:.74
        c.beginPath();c.moveTo(0,0)
        c.bezierCurveTo(-width*.06,height*-.53,width*.045+wave,height*-.62,wave*1.6,-height)
        c.bezierCurveTo(width*.09+wave,height*-.65,-width*.05,height*-.43,width*.021,0)
        const color=c.createLinearGradient(0,0,0,-height)
        color.addColorStop(0,'#031a39');color.addColorStop(.7,i%2===0?'#076579':'#0a3d57')
        color.addColorStop(1,'#138990')
        c.fillStyle=color;c.fill();c.lineWidth=.8;c.strokeStyle='#40b6b777';c.stroke()
        c.restore()
      }
      c.restore()
    }
    c.drawImage(this.garden,0,0,w,h)
    c.restore()
  }
}
