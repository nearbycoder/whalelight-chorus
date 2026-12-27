import test from 'node:test'
import assert from 'node:assert/strict'
import {statSync, readFileSync, readdirSync} from 'node:fs'
import {branches} from '../play/atlas.js'
import {radio} from '../play/story.js'
import {length,rate,shots,voices} from '../trailer/timeline.mjs'

const root=new URL('../',import.meta.url)
const read=path=>readFileSync(new URL(path,root),'utf8')
const json=path=>JSON.parse(read(path))
const release=json('release.json')
const home=read('index.html')

function present(path){
  const url=new URL(path,root)
  assert(url.href.startsWith(root.href),path)
  const s=statSync(url.pathname.endsWith('/')?new URL('index.html',url):url)
  assert(s.isFile()&&s.size>0,path)
  assert(s.size<50_000_000,'Check GitHub file size · '+path)
}
test('the public release manifest is complete, subpath-safe and matches the site',()=>{
  assert.equal(release.title,'Whalelight Chorus')
  assert.equal(release.slug,'whalelight-chorus')
  assert.equal(release.play,'play/')
  assert.equal(release.repo,'https://github.com/nearbycoder/'+release.slug)
  assert.equal(release.wasm,'play/game.wasm')
  assert.equal(release.voice,'assets/voices/'+radio[0].file+'.mp3')
  assert.equal(release.voiceName,radio[0].who+' Vale')
  assert.equal(release.voiceText,radio[0].text)
  assert.equal(release.screenshots.length,7)
  const paths=['play','cover','trailer','trailer720','poster','captions','transcript','voice','wasm']
    .map(key=>release[key]).concat(release.screenshots)
  assert.equal(paths.length,new Set(paths).size)
  for(const path of paths){
    assert.match(path,/^[a-z0-9][a-z0-9.\/-]+$/)
    present(path)
  }
  for(const v of ['voiceText','tagline','title','repo','poster','cover','captions','voice','trailer','trailer720','play','transcript'])
    assert(home.includes(release[v]),v)
  for(const shot of release.screenshots)assert(read('home.js').includes(shot.split('/').pop().split('.')[0]))
  assert(home.includes('https://buymeacoffee.com/nearbycoder'))
  for(const line of radio)present('assets/voices/'+line.file+'.mp3')
  for(const [name] of voices)present('trailer/audio/'+name+'.mp3')
  present('press/gameplay.mp4')
  assert.equal(statSync(new URL('.nojekyll',root)).size,0)
})

test('the catalog has one stable ID and an accurate description for every named rank',()=>{
  const {title,upgrades}=json('upgrades.json')
  assert.equal(title,release.title)
  assert.equal(release.upgradeCount,96)
  assert.equal(upgrades.length,release.upgradeCount)
  for(const key of ['id','name','description'])assert.equal(new Set(upgrades.map(u=>u[key])).size,upgrades.length,key)
  assert.equal(branches.length,8)
  for(const [i,b] of branches.entries()){
    assert.equal(b.items.length,12)
    for(const [j,[name,description]] of b.items.entries()){
      const id=b.name.toLowerCase()+'-'+String(j+1).padStart(2,'0')
      assert.deepEqual(upgrades[12*i+j],{id,branch:b.name,name,description})
    }
  }
})

test('HTML, CSS and module references resolve under a project prefix',()=>{
  const seen=new Set()
  const collect=path=>{
    const url=new URL(path,root)
    const pathname=url.pathname.slice(root.pathname.length)
    if(seen.has(pathname))return
    seen.add(pathname)
    present(path)
    const ext=pathname.split('.').pop()
    if(!['html','css','js'].includes(ext))return
    const str=read(pathname)
    const refs=ext==='html'?/\b(?:href|src|poster)="([^"]+)"/g:
      ext==='css'?/url\(\s*['"]?([^'")]+)['"]?\s*\)/g:/^import .* from ['"]([^'"]+)['"]/gm
    for(const [,ref] of str.matchAll(refs)){
      if(ref.startsWith('#')){assert(str.includes('id="'+ref.slice(1)+'"'),ref);continue}
      if(ref.startsWith('https://')){
        assert(ext==='html'&&/^(?:https:\/\/(?:github\.com|buymeacoffee\.com)\/nearbycoder|https:\/\/nearbycoder\.github\.io\/whalelight-chorus\/)/.test(ref),ref)
        continue
      }
      assert(!ref.startsWith('/'),ref)
      const child=new URL(ref,url)
      if(child.pathname.endsWith('/'))child.pathname+='index.html'
      collect(child)
    }
  }
  collect('index.html')
  assert(seen.has('play/game.js'))
  assert(seen.has('play/panels.css'))
  assert(seen.has('assets/base.css'))
})

test('documentation links point to published files and directories',()=>{
  for(const dir of ['.','docs','trailer']){
    const base=new URL(dir+'/',root)
    for(const name of readdirSync(base).filter(x=>x.endsWith('.md'))){
      const file=new URL(name,base)
      for(const [,ref] of read(file).matchAll(/\]\(([^)]+)\)/g)){
        if(ref.startsWith('https://')||ref.startsWith('http://127.0.0.1:'))continue
        const target=new URL(ref,file)
        assert(target.href.startsWith(root.href),ref)
        const result=statSync(target)
        assert(result.isFile()||result.isDirectory(),ref)
      }
    }
  }
})

test('every spoken caption is in the transcript and the edit and WebVTT timings agree',()=>{
  const [header,...items]=read(release.captions).trim().split(/\n\n+/)
  assert.equal(header,'WEBVTT')
  assert.equal(items.length,20)
  const transcript=read(release.transcript)
  const number=t=>t.split(':').reduce((total,n)=>total*60+Number(n),0)
  let last=0
  const spoken=[]
  for(const item of items){
    const [times,...lines]=item.split('\n')
    const [start,,end]=times.split(' ')
    assert(number(start)>=last&&number(end)>number(start))
    assert(number(end)<=length/rate)
    assert(lines.length>=1&&lines.length<=2&&lines.every(v=>v.length<=44))
    last=number(end)
    spoken.push(...lines.filter(s=>!s.startsWith('[')))
  }
  const script=Array.from(transcript.matchAll(/^Narrator\n(.+)$/gm),m=>m[1])
  assert.equal(spoken.join(' '),script.join(' '))
  assert.equal(shots[0].start,0)
  assert.equal(shots.at(-1).end,length)
  assert.equal(length/rate,56.5)
  for(const [i,shot] of shots.entries()){
    if(i)assert.equal(shot.start,shots[i-1].end)
    assert(shot.end>shot.start+shot.dissolve)
    assert(shot.inPoint>=0)
  }
})
