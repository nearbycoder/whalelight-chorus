// Camera, cross-dissolves and hand-set closing titles. The press cut
// bypasses this editor entirely. There are no simulated play screens.
import {mkdir,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {chromium} from 'playwright'
import {serve} from '../scripts/serve.mjs'
import {card,shots,length,rate} from './timeline.mjs'

const folder=resolve(process.env.REEL||'test-results/film')
const proof=process.argv.includes('--proof')
const frames=[36,159,222,273,340,394,442,482,519,561,584,607,652,681,747,781,875,963,1002,1050,1122,1165,1199,1241,1290,1378,1449,1496,1520,1549,1574,1593,1660]
await mkdir(folder+'/proof',{recursive:true})
const {server,base}=await serve()
const b=await chromium.launch()
try {
  const p=await b.newPage()
  p.on('pageerror',e=>console.error(e))
  await p.route(base+'editor/**',async route=>{
    const file=route.request().url().slice((base+'editor/').length)
    if(file==='desk')return route.fulfill({contentType:'text/html',
      body:'<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="../assets/base.css"><canvas width="1920" height="1080"></canvas>'})
    if(!/^[a-z]+\/[0-9]{4}\.jpg$/.test(file))return route.abort()
    await route.fulfill({path:folder+'/raw/'+file,headers:{'Cache-Control':'no-store'}})
  })
  await p.goto(base+'editor/desk')
  await p.evaluate(async({card,shots,length,rate})=>{
    await Promise.all(['570 132px Fraunces','italic 510 148px Fraunces','820 30px Nunito'].map(f=>document.fonts.load(f)))
    const screen=document.querySelector('canvas'),c=screen.getContext('2d',{alpha:false})
    const {width:w,height:h}=screen
    c.imageSmoothingQuality='high'
    const clamp=v=>Math.max(0,Math.min(1,v))
    const ease=v=>{const u=clamp(v);return u*u*(3-2*u)}
    function shine(x,y,r,fill){
      c.save()
      c.fillStyle=fill
      c.beginPath()
      c.moveTo(x,y-r)
      for(const [a,b] of [[1,-1],[1,1],[-1,1],[-1,-1]]){
        c.quadraticCurveTo(x+r*.115*a,y+r*.115*b,x+r*.78*a*(a===b?0:1),y+r*b*(a===b?1:0))
      }
      c.fill()
      c.restore()
    }
    function text(t,style,color,y,tracking=0){
      c.textAlign='center'
      c.font=style
      c.letterSpacing=tracking+'px'
      c.fillStyle=color
      c.fillText(t,0,y)
      c.letterSpacing='0px'
    }
    function mark(t){
      const weight=ease(t/.68)
      c.save()
      c.fillStyle='rgba(0,14,36,'+.8*weight+')';c.fillRect(0,0,w,h)
      c.translate(w/2,512)
      const z=.973+.034*ease(t/6)
      c.scale(z,z)
      c.lineCap='round';c.lineJoin='round'
      c.globalAlpha=ease(t/.63)
      const halo=c.createRadialGradient(0,-238,22,0,-238,435)
      halo.addColorStop(0,'#1e99b454');halo.addColorStop(1,'#1e78a200')
      c.fillStyle=halo;c.fillRect(-480,-690,960,902)
      for(let i=0;i<26;i++) {
        const a=i*2.399+t*.021
        const x=650*Math.cos(a)*(1+i%4*.087), y=314*Math.sin(a)*(1+i%9*.067)
        const r=2.5+4*(.5+.5*Math.sin(4.2*i+t*2))
        shine(x,y,r,'#ffe9a8ba')
      }
      c.save()
      c.translate(0,-256)
      c.scale(1.1,1.1)
      c.strokeStyle='#ffda8c';c.lineWidth=2.3
      c.beginPath();c.moveTo(-258,0)
      c.bezierCurveTo(-201,-7,-173,26,-116,0)
      c.bezierCurveTo(-94,-10,-74,-11,-63,0)
      c.moveTo(63,0)
      c.bezierCurveTo(74,-11,94,-10,116,0)
      c.bezierCurveTo(173,26,201,-7,258,0)
      c.stroke()
      for(const x of [-258,258])shine(x,0,8,'#ffe5a3')
      c.fillStyle='#ffda8c'
      c.fill(new Path2D('M-2 36C-6 1 -52 17 -58 -35 C-32 -34 -11 -30 0 -7C11 -30 32 -34 58 -35C52 17 6 1 2 36Z'))
      shine(0,-43,17+2*Math.sin(t*2),'#fff7dc')
      c.strokeStyle='#9bf4e1';c.lineWidth=3.5
      for(const line of ['M-41 29q10 -9 20 0t20 0t20 0t20 0','M-28 44q7 -6 14 0t14 0t14 0t14 0'])c.stroke(new Path2D(line))
      c.restore()
      c.globalAlpha=ease((t-.16)/.62)
      c.shadowColor='#001d35';c.shadowBlur=36;c.shadowOffsetY=5
      text('Whalelight','570 166px Fraunces','#fff4da',-2+14*(1-c.globalAlpha),-4)
      c.globalAlpha=ease((t-.29)/.62)
      text('Chorus','italic 510 168px Fraunces','#ffda8e',166+16*(1-c.globalAlpha),-4)
      c.globalAlpha=ease((t-1.07)/.83)
      text('PLAY FREE IN YOUR BROWSER','820 26px Nunito','#b3faed',285,5.8)
      c.restore()
    }
    async function draw(shot,i,alpha){
      const n=i-shot.start+shot.inPoint
      const image=new Image()
      image.src=shot.source+'/'+String(n).padStart(4,'0')+'.jpg'
      await image.decode()
      const u=clamp((i-shot.start)/(shot.end-shot.start))
      const f=.38*u+.62*ease(u)
      const [x,y,z]=shot.from.map((v,j)=>v+(shot.to[j]-v)*f)
      const border=1/(2*z)
      const left=Math.min(1-2*border,Math.max(0,x-border))
      const top=Math.min(1-2*border,Math.max(0,y-border))
      c.globalAlpha=alpha
      c.drawImage(image,left*image.width,top*image.height,image.width/z,image.height/z,0,0,w,h)
      c.globalAlpha=1
    }
    window.exportFrame=async i=>{
      const s=shots.findIndex(v=>i>=v.start&&i<v.end)
      const part=shots[s]
      const cross=part.dissolve&&i-part.start<part.dissolve
      if(cross)await draw(shots[s-1],i,1)
      await draw(part,i,cross?ease((i-part.start+.5)/part.dissolve):1)
      if(i>=card)mark((i-card)/rate)
      if(i>length-17){
        c.fillStyle='rgba(0,11,25,'+ease((i-length+17)/16)+')';c.fillRect(0,0,w,h)
      }
      return screen.toDataURL('image/jpeg',.99).split(',')[1]
    }
  },{card,shots,length,rate})
  const output=proof?null:spawn('ffmpeg',['-nostdin','-y','-v','error','-framerate',String(rate),'-f','image2pipe','-c:v','mjpeg','-i','pipe:0',
    '-vf','scale=1920:1080:in_color_matrix=bt601:out_color_matrix=bt709:out_range=tv,format=yuv444p',
    '-c:v','libx264','-threads','6','-preset','veryfast','-crf','9','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
    '-an',folder+'/edit.mkv'],{stdio:['pipe','ignore','inherit']})
  const started=Date.now()
  for(const i of proof?frames:Array.from({length},(_,i)=>i)){
    const bytes=Buffer.from(await p.evaluate(n=>window.exportFrame(n),i),'base64')
    if(proof)await writeFile(folder+'/proof/'+String(i).padStart(4,'0')+'.jpg',bytes)
    else if(!output.stdin.write(bytes))await once(output.stdin,'drain')
    if(!proof&&i%150===0)console.log('Frame',i,'/',length,Math.round((Date.now()-started)/1000)+' seconds')
  }
  if(output){
    output.stdin.end()
    const [code]=await once(output,'close')
    if(code)throw Error('Master encode failed')
  }
}finally{await b.close();server.close()}
