// Stereo mix from the live cue sheets. The score breathes between lines.
// Film rate matches the game, so sample times need no speed compensation.
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {spawnSync} from 'node:child_process'
import {length,rate,voices,shots} from './timeline.mjs'

const reel=resolve(process.env.REEL||'test-results/film')
const hz=48000
const seconds=length/rate
const frames=Math.round(seconds*hz)
const music=new Float32Array(frames*2)
const sea=new Float32Array(music.length)
const vocal=new Float32Array(music.length)
const effects=new Float32Array(music.length)
const out=new Float32Array(music.length)
const files=new Map()
const db=n=>10**(n/20)
const clamp=x=>Math.min(1,Math.max(0,x))
const ease=x=>{const u=clamp(x);return u*u*(3-2*u)}
function ff(args,input){
  const r=spawnSync('ffmpeg',['-v','error','-nostdin','-y',...args],{input,maxBuffer:128*1024*1024})
  if(r.status)throw Error(r.stderr.toString())
  return r.stdout
}
function source(file){
  if(!files.has(file)){
    const raw=ff(['-i',file+'.mp3','-ac','2','-ar',String(hz),'-f','f32le','pipe:1'])
    files.set(file,new Float32Array(raw.buffer,raw.byteOffset,raw.byteLength/4))
  }
  return files.get(file)
}
function play(track,file,at,{offset=0,volume=1,rate=1,duration,fade=.012,tail=.08,pan=0,end,release=false}={}){
  const s=source(file)
  const stop=Math.min(seconds,end||seconds,at+(duration||(s.length*.5/hz-offset)/rate))
  const right=volume*Math.sqrt(1+pan),left=volume*Math.sqrt(1-pan)
  for(let i=Math.max(0,Math.floor(at*hz));i<Math.floor(stop*hz);i++){
    const t=i/hz-at,p=Math.max(0,(offset+t*rate)*hz)
    const a=Math.floor(p)*2,b=Math.min(s.length-2,a+2),f=p-Math.floor(p)
    if(a+1>=s.length)break
    const remain=stop-i/hz
    const leg=release?Math.exp(-9.8*clamp(1-remain/tail)):ease(remain/tail)
    const g=Math.min(1,Math.max(0,t/fade))*leg
    track[2*i]+=g*left*(s[a]+f*(s[b]-s[a]))
    track[2*i+1]+=g*right*(s[a+1]+f*(s[b+1]-s[a+1]))
  }
}

for(const [name,t] of voices){
  play(vocal,'trailer/audio/'+name,t,{volume:db(({north:1.65,dulse:.25,garden:.28,echo:1.35})[name])})
}
play(music,'assets/music/homeward',0,{volume:db(2.15),tail:1.1})
play(sea,'assets/fx/current',-.25,{volume:db(-10),tail:4.6})
play(sea,'assets/fx/current',30,{volume:db(-14),fade:4.5,tail:5.2})
play(sea,'assets/fx/song',.05,{volume:db(-5),duration:5.02,fade:.26,tail:1.48,pan:.11})
play(sea,'assets/fx/song',4.27,{volume:db(-11.3),offset:5.26,duration:2.66,fade:.12,tail:1.14,pan:-.27})
// A little air from the hydrophone as the route fragment flips over.
play(sea,'assets/fx/tide',37.53,{volume:db(-2.4),rate:.82})

let count=0
for(const [i,shot] of shots.entries()){
  const sourceEvents=JSON.parse(readFileSync(reel+'/raw/'+shot.source+'/cues.json','utf8'))
  for(const cue of sourceEvents){
    const at=(shot.start-shot.inPoint)/rate+cue.t
    const line=shot.end/rate
    const whale=cue.file==='fx/song'
    if(at<shot.start/rate-.0001 || at>line-.0001+((whale&&shot.start===1279)?.4:0))continue
    let adjust=({
      'fx/plant':4.5,'fx/hatch':9,'fx/pop':6,'fx/glass':-4.5,
      'fx/wood':-1.9,'fx/harp':-3.5,'fx/tide':1.5,'fx/song':-7
    })[cue.file]??0
    if(shot.source==='tape'&&!whale)adjust-=7
    if(shot.source==='title')adjust-=10
    if(shot.source==='answer'&&whale)adjust=1.15
    if(['vault','press'].includes(shot.source))adjust-=2.5
    const end=shot.source==='answer'&&whale?52.6:line+(whale?.26:.67)
    play(effects,'assets/'+cue.file,at,{...cue,
      volume:cue.volume*db(adjust),release:!!cue.duration,
      tail:whale?1.52:cue.tail||.1,end})
    count++
  }
}

const lines=[
  [.6,4.32],[6.21,9.05],[10.43,13.34],[14.16,16.65],
  [17.64,20.23],[20.85,22.98],[24.16,26.02],[26.73,29.64],
  [31.08,32.54],[33.29,35.35],[36.83,40.38],[40.73,42.03],
  [43.16,43.77],[44.53,47.27]
]
for(let i=0;i<frames;i++){
  const t=i/hz
  let duck=0
  for(const [a,b] of lines){
    if(t>a-.25&&t<b+.58)duck=Math.max(duck,ease((t-a+.25)/.214)*ease((b+.58-t)/.58))
  }
  const rise=1-ease((t-7.8)/3.8)
  const veil=ease((t-36)/4)*ease((48-t)/.6)
  const score=db(rise*4.7-duck*4.4-veil*2.3)
  const water=db(-duck*3.5)
  const foley=db(-duck*2.2)
  const close=ease((seconds-t)/1.23)
  for(let side=0;side<2;side++){
    const j=2*i+side
    out[j]=close*(vocal[j]+music[j]*score+effects[j]*foley+sea[j]*water)
  }
}
const pcm=['-f','f32le','-ac','2','-ar',String(hz),'-i','pipe:0']
const master='acompressor=threshold=0.46:ratio=2.2:attack=7:release=170:makeup=1.03,alimiter=limit=0.811:attack=4:release=90:level=false:latency=true'
ff([...pcm,'-af',master,'-c:a','pcm_s24le','-map_metadata','-1',reel+'/mix.wav'],Buffer.from(out.buffer))
if(process.argv.includes('--stems'))for(const [key,buf] of Object.entries({vocal,effects,sea,music})){
  ff([...pcm,'-c:a','pcm_s24le',reel+'/'+key+'.wav'],Buffer.from(buf.buffer))
}
console.log('Mixed',count,'game cues,',voices.length,'narration stems and the Homeward score over',seconds,'seconds.')
