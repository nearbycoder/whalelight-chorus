// Compare every public runtime file with this checkout. Use BASE to check
// an existing Pages deployment. Without it the test stays on loopback.
import {readFile,readdir} from 'node:fs/promises'
import {extname} from 'node:path'
import assert from 'node:assert/strict'
import {serve,prefix} from '../scripts/serve.mjs'
import {Reef,F} from '../play/core.js'

const root=new URL('../',import.meta.url)
const local=process.env.BASE?null:await serve()
const base=new URL(process.env.BASE||local.base)
assert.equal(base.pathname,prefix)
const mime={
  '.js':/^(?:text|application)\/javascript/,'.css':/^text\/css/,'.html':/^text\/html/,
  '.json':/^application\/json/,'.webmanifest':/^application\/manifest\+json/,'.wasm':/^application\/wasm/,'.mp4':/^video\/mp4/,
  // GitHub Pages sends audio/mp3. Our development server sends audio/mpeg.
  '.vtt':/^text\/vtt/,'.mp3':/^audio\/(?:mpeg|mp3)(?:;|$)/,'.txt':/^text\/plain/,'.woff2':/^(?:font\/woff2|application\/font-woff2)/,
  '.webp':/^image\/webp/,'.png':/^image\/png/,'.jpg':/^image\/jpeg/,'.svg':/^image\/svg\+xml/
}
const paths=['index.html','home.js','home.css','release.json','upgrades.json','guide-pairs.json','press/gameplay.mp4']
for(const dir of ['play','assets','media']){
  const children=await readdir(new URL(dir,root),{recursive:true})
  for(const path of children){
    if(extname(path)&&!path.split('/').some(p=>p.startsWith('.')))paths.push(dir+'/'+path)
  }
}
let bytes=0
async function check(path){
  const file=await readFile(new URL(path,root))
  const url=new URL(path.replace(/index\.html$/,''),base)
  const response=await fetch(url,{signal:AbortSignal.timeout(90000)})
  assert.equal(response.status,200,path+' HTTP '+response.status)
  assert.equal(response.url,url.href)
  const type=response.headers.get('content-type')||''
  assert.match(type,mime[extname(path)],path+' MIME type '+type)
  const received=Buffer.from(await response.arrayBuffer())
  assert(received.equals(file),path+' differs from the release')
  bytes+=received.length
  if(path.endsWith('.mp4')){
    const start=received.length-2496,end=start+1023
    const portion=await fetch(url,{headers:{Range:'bytes='+start+'-'+end},signal:AbortSignal.timeout(30000)})
    assert.equal(portion.status,206,path+' range request')
    assert.equal(portion.headers.get('content-range'),'bytes '+start+'-'+end+'/'+received.length)
    assert(Buffer.from(await portion.arrayBuffer()).equals(file.subarray(start,end+1)),path+' incorrect range')
  }else if(path.endsWith('.wasm')){
    const mod=await WebAssembly.compile(received)
    assert.equal(WebAssembly.Module.imports(mod).length,0)
    const reef=new Reef(mod)
    assert(reef.do('plant',450,275,0))
    assert(reef.do('ping',0))
    reef.step(F.INTERVAL)
    assert(reef.do('ping',0))
    assert(reef.q('valid'))
    assert.equal(reef.s[F.SHOAL],1)
  }
}
const pending=[...paths]
const errors=[]
async function worker(){
  while(pending.length){
    const path=pending.shift()
    try{await check(path)}
    catch(err){errors.push(path+' · '+err.message+(err.cause?' · '+err.cause.message:''))}
  }
}
try{
  await Promise.all(Array.from({length:4},worker))
  assert.deepEqual(errors,[])
  console.log(base.href,paths.length,'matching files,',bytes,'bytes, 3 working media ranges and a playable WASM module')
}finally{
  local?.server.close()
}
