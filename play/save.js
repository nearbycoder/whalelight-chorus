import { Reef, F } from './core.js'

export const ROOT = 'whalelight-chorus.v1'
export const SAVE = ROOT+'.reef'
export const BACK = ROOT+'.backup'
export const LIFE = ROOT+'.lifeboat'
export const PREF = ROOT+'.settings'
export const MAX_FILE = 32768

// This checksum catches typos and truncation. The game is yours to edit.
// Blood separately checks the structural invariants of untrusted images.
function check(numbers, time) {
  let v = 17
  for (const n of [time%2147483647, ...numbers]) v = (v*65537+n) % 2147483647
  return v.toString(36)
}
export function pack(reef, at=Date.now()) {
  const state = reef.snapshot()
  return JSON.stringify({title:'Whalelight Chorus',version:1,at,state,check:check(state,at)})
}
function envelope(text) {
  if (typeof text!=='string' || !text || text.length>MAX_FILE) throw Error('Choose a small Whalelight Chorus save file.')
  let data
  try { data=JSON.parse(text) } catch { throw Error('The file is incomplete or damaged.') }
  if (!data || data.title!=='Whalelight Chorus' || data.version!==1 || !Array.isArray(data.state)
    || data.state.length!==F.PERSIST || !data.state.every(Number.isSafeInteger)
    || !Number.isSafeInteger(data.at) || data.at<=0 || data.at>8640000000000000) {
    throw Error('This is not a supported Whalelight Chorus save.')
  }
  if (data.check!==check(data.state,data.at)) throw Error('This save has changed or was cut short.')
  return data
}
// The home page can choose the correct label without downloading the
// simulation. An intentionally empty primary takes precedence over a backup.
// The game still validates the whole reef in Blood before using any of it.
export function savedDepth(store) {
  for(const key of [SAVE,BACK,LIFE]) {
    try {
      const {state}=envelope(store.getItem(key))
      return state[F.SIZE]>0?state[F.DEPTH]:-1
    } catch {}
  }
  return -1
}
export const hasReef=store=>savedDepth(store)>=0
export function unpack(module,text) {
  const {state,at}=envelope(text)
  return {reef:new Reef(module,state),at}
}
export function elapsed(at,now=Date.now()) { return Math.max(0,Math.floor((now-at)/1000)) }

export function preferences(store,reduce=false) {
  const defaults={music:53,effects:72,speech:90,mute:false,captions:true,still:reduce,
    dim:reduce,quality:1,help:true,contrast:false,hold:true,numbers:true}
  let parsed={}
  try { parsed=JSON.parse(store?.getItem(PREF))||{} } catch { /* keep safe defaults */ }
  for(const [k,v] of Object.entries(defaults)) {
    const n=parsed[k]
    if(typeof v==='boolean' && typeof n==='boolean') defaults[k]=n
    if(typeof v==='number' && Number.isInteger(n) && n>=0 && n<=(k==='quality'?2:100)) defaults[k]=n
  }
  return defaults
}

export class Harbor {
  constructor(module,store) {
    this.module=module
    this.store=store
    this.dry=!store
    this.latest=null
    this.blocked=false
    this.shadow=null
  }
  read(key) {
    try { return this.store?.getItem(key) || null } catch { this.dry=true; return null }
  }
  put(key,value) {
    if (!this.store) return false
    try { this.store.setItem(key,value); return true } catch { this.dry=true; return false }
  }
  valid(raw) {
    if (!raw) return null
    try { return unpack(this.module,raw) } catch { return null }
  }
  load() {
    const raw=this.read(SAVE)
    this.latest=raw
    const primary=this.valid(raw)
    if (primary) return primary
    const spare=this.valid(this.read(BACK))
    const boat=this.valid(this.read(LIFE))
    if (raw) this.shadow=raw
    const fallback=spare||boat
    if(fallback) return {...fallback,recovered:true}
    return {reef:new Reef(this.module),at:Date.now(),corrupt:!!raw}
  }
  // Verify the previously read save before writing. A background tab with
  // an older reef may never silently overwrite a newer foreground session.
  changed() { return !!this.store && this.latest!==this.read(SAVE) }
  save(reef, at=Date.now(), force=false) {
    if(!force && (this.blocked || this.changed())) { this.blocked=true; return false }
    if (!reef.q('valid')) return false
    const next=pack(reef,at)
    // A deliberate takeover may replace a different tab's newer slot.
    // Back up the actual record being replaced, including that case.
    const previous=force?this.read(SAVE):this.latest
    if(previous && this.valid(previous))this.put(BACK,previous)
    if(!this.put(SAVE,next)) return false
    this.latest=next
    this.blocked=false
    this.dry=false
    return true
  }
  // Separate from rotating autosaves. Survives opening and playing a new reef.
  protect(reef,at=Date.now()) {
    const saved=pack(reef,at)
    this.protected=saved
    return this.put(LIFE,saved)
  }
  rollback() { return this.valid(this.protected || this.read(LIFE)) }
  prefs(settings) { this.put(PREF,JSON.stringify(settings)) }
}

export function download(reef) {
  const link = document.createElement('a')
  const file = new Blob([pack(reef)],{type:'application/json'})
  const url = URL.createObjectURL(file)
  link.href = url
  link.download = 'Whalelight-'+new Date().toISOString().slice(0,19).replaceAll(':','-')+'.json'
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(()=>URL.revokeObjectURL(url),10000)
}
