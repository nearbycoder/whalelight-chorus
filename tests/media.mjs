// Optional release checks. Requires ffmpeg and ffprobe on PATH.
import assert from 'node:assert/strict'
import {execFileSync,spawnSync} from 'node:child_process'
import {readFileSync,readdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {length,rate} from '../trailer/timeline.mjs'

const cwd=fileURLToPath(new URL('../',import.meta.url))
const opts={cwd,encoding:'utf8',maxBuffer:4*1024*1024}
const release=JSON.parse(readFileSync(cwd+'release.json'))
const probe=file=>JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-show_format','-of','json',file],opts))
const files=(dir,ext)=>readdirSync(cwd+dir).filter(f=>f.endsWith(ext)).sort().map(f=>dir+'/'+f)

function scan(file,args){
  const result=spawnSync('ffmpeg',['-nostdin','-hide_banner','-xerror','-nostats','-i',file,...args],opts)
  if(result.error)throw result.error
  assert.equal(result.status,0,file+'\n'+result.stderr)
  return result
}
function level(file){
  const {stderr}=scan(file,['-map','0:a','-af','ebur128=peak=true:framelog=verbose','-f','null','-'])
  const integrated=Number(stderr.match(/\bI:\s+(-?[\d.]+) LUFS/)?.[1])
  const peak=Number(stderr.match(/\bPeak:\s+(-?[\d.]+) dBFS/)?.[1])
  assert(isFinite(integrated)&&isFinite(peak)&&integrated>-48&&peak<=0,file+' '+integrated+' LUFS, '+peak+' dBTP')
  return {integrated,peak}
}

for(const [file,w,h,frames,silent] of [
  [release.trailer,1920,1080,length,false],
  [release.trailer720,1280,720,length,false],
  ['press/gameplay.mp4',1920,1080,7*rate,true]
]){
  const {streams,format}=probe(file)
  const [v,a]=streams
  assert.deepEqual([v.codec_name,v.width,v.height,v.pix_fmt,v.r_frame_rate,+v.nb_frames],['h264',w,h,'yuv420p',rate+'/1',frames],file)
  assert(Math.abs(format.duration-frames/rate)<.03)
  assert.equal(streams.length,silent?1:2)
  const buf=readFileSync(cwd+file)
  assert(buf.indexOf('moov')>0&&buf.indexOf('moov')<buf.indexOf('mdat'),'Move metadata to the start of '+file)
  if(silent){
    assert(buf.length<12_000_000)
    const {stdout}=scan(file,['-map','0:v','-f','framemd5','-'])
    const signatures=stdout.trim().split('\n').filter(s=>s&&!s.startsWith('#')).map(s=>s.split(',').pop())
    assert.equal(new Set(signatures).size,frames,'Repeated frames in '+file)
    console.log(file,frames,'unique frames, silent,',buf.length,'bytes')
  }else{
    assert.deepEqual([a.codec_name,a.profile,+a.sample_rate,a.channels],['aac','LC',48000,2])
    assert(Math.abs(a.duration-v.duration)<.03,file)
    scan(file,['-map','0:v','-f','null','-'])
    const {integrated,peak}=level(file)
    assert(integrated>=-19&&integrated<=-14&&peak<=-1)
    console.log(file,frames,'frames,',integrated,'LUFS,',peak,'dBTP')
  }
}
const stills=[release.poster,...release.screenshots]
for(const file of [...stills,...files('assets/art','.webp')]){
  const {streams:[v]}=probe(file)
  assert(v.width>=480&&v.height>=360,file)
  if(stills.includes(file))assert.deepEqual([v.width,v.height],[1920,1080],file)
  if(file===release.cover)assert.deepEqual([v.width,v.height],[1672,941],file)
  scan(file,['-f','null','-'])
}
console.log(stills.length,'stills and all game illustrations decoded')
for(const [dir,n] of [['assets/music',3],['assets/voices',12],['assets/fx',9],['trailer/audio',4]]){
  const mp3=files(dir,'.mp3')
  assert.equal(mp3.length,n)
  for(const file of mp3){
    const {streams,format}=probe(file)
    assert.equal(streams.length,1,file)
    assert.equal(streams[0].codec_name,'mp3')
    assert(format.duration>.1&&format.duration<105)
    assert(Object.keys(format.tags||{}).every(k=>k==='encoder'),file)
    const {integrated,peak}=level(file)
    if(dir.endsWith('voices')||dir.endsWith('audio'))assert(integrated>-21&&integrated<-13,file+' '+integrated)
    if(dir.endsWith('music'))assert(integrated>-26&&integrated<-18,file+' '+integrated)
    if(file===release.voice)console.log(file,format.duration+'s,',integrated,'LUFS,',peak,'dBTP')
  }
  console.log(dir,n,'files decoded and measured')
}
