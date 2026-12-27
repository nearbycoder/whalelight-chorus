import { F } from './fields.js'
export { F }

// Thin ABI adapter. The host owns a slice allocated by the module. Only an
// explicitly imported, validated save is ever written into the slice by JS.
export const A = Object.freeze({
  plant:1, ping:2, move:3, feed:4, buy:5, change:6, graft:7, chorus:8, dive:9,
  greet:10, star:11, assign:12, auto:13, tide:14, hold:15, invite:16, pitch:17,
  call:18, leave:19, refund:20, relax:21, swap:22, variation:23, heard:24, pin:25
})
export const Q = Object.freeze({
  seed:1, beds:2, suggest:3, meal:4, price:5, gate:6, ranks:7, growth:8,
  target:9, study:10, ready:11, goal:12, timing:13, window:14, nests:15, egg:16,
  note:17, greeting:18, star:19, cap:20, nightLight:21, nightFood:22, mature:23,
  habitats:24, automation:25, fits:26, species:27, chain:28, reach:29,
  invested:30, hybrids:31, kinds:32, visiting:33, valid:34, reserve:35, habitat:36,
  smallest:37, eggs:38, blessed:39, period:40, pieceDepth:41, pieceSong:42
})
export const E = Object.freeze({
  plant:1, wave:2, sound:3, hatch:4, feed:5, graft:6, move:7, swim:8, visitor:9,
  welcome:10, catch:11, star:12, tide:13, tap:14, chorus:15, charged:16,
  purchase:17, refund:18, dive:19, opening:20, retry:21, singing:22, reply:23, home:24,
  practice:25, performed:26
})

export const polyp = n => F.POLYP + n*F.STRIDE
export const fin = n => F.SCHOOL + n*F.FIN
export const slot = n => F.QUEUE + n*F.WAVE

export async function compileGame(url = new URL('./game.wasm', import.meta.url)) {
  const response = await fetch(url)
  if (!response.ok) throw new Error('Game download failed ('+response.status+')')
  return WebAssembly.compile(await response.arrayBuffer())
}
export class Reef {
  constructor(module, data) {
    this.module = module
    const e = new WebAssembly.Instance(module, {}).exports
    this.e = e
    e.__wasm_call_ctors?.()
    this.len = e.game_size()
    if (this.len !== F.COUNT) throw new Error('The reef has a new version. Reload to finish updating.')
    this.ptr = e.blood_alloc(this.len * 4, 16)
    if (!this.ptr) throw new Error('Not enough memory to start the reef.')
    this.s = new Int32Array(e.memory.buffer, this.ptr, this.len)
    if (!e.game_init(this.ptr, this.len)) throw new Error('Could not prepare the reef.')
    if (data !== undefined) {
      if (!Array.isArray(data) || data.length !== F.PERSIST ||
          !data.every(v => Number.isSafeInteger(v) && v >= 0 && v <= F.LIMIT)) {
        throw new Error('This file does not contain a complete reef.')
      }
      this.s.set(data)
      if (!e.game_restore(this.ptr, this.len)) throw new Error('The reef contains inconsistent progress.')
    }
    this.read = 0
  }
  snapshot() { return Array.from(this.s.subarray(0, F.PERSIST)) }
  do(name,a=0,b=0,c=0) { return this.e.game_act(this.ptr,this.len,A[name],a,b,c) }
  q(name,a=0,b=0,c=0) { return this.e.game_query(this.ptr,this.len,Q[name],a,b,c) }
  audition(piece,coral=-1) { return this.e.game_audition(this.ptr,this.len,piece,coral) }
  step(ticks=1) { return this.e.game_step(this.ptr,this.len,ticks) }
  rest(seconds) {
    if(!this.e.game_rest(this.ptr,this.len,Math.max(0,Math.min(Math.floor(seconds),F.LIMIT))))
      return {seconds:0,light:0,food:0}
    return { seconds:this.s[F.REST_SEC], light:this.s[F.REST_LIGHT], food:this.s[F.REST_FOOD] }
  }
  suggest(n=this.s[F.SIZE],after=null) {
    const p = this.q('suggest',n,after?after.x*1000+after.y:0)
    return p < 0 ? null : { x:Math.floor(p / 1000), y:p % 1000 }
  }
  coral(i) {
    const k = polyp(i), s = this.s
    return { i, x:s[k+F.PX], y:s[k+F.PY], t:s[k+F.TYPE], level:s[k+F.LEVEL], mate:s[k+F.MATE] }
  }
  route({i,x,y,t,mate=0}) {
    if (!this.e.game_trace(this.ptr,this.len,i,x,y,t,mate)) return null
    return {...this.path(F.TRACE),matched:this.s[F.AUDITION]}
  }
  path(w) {
    const s = this.s
    const nodes = Array.from({length:s[w+F.SPAN]},(_,j)=>({
      n:s[w+F.ENDPOINT+j], parent:s[w+F.PARENT+j], delay:s[w+F.DELAY+j], hop:s[w+F.HOP+j]
    }))
    return {nodes, root:s[w+F.ROOT], power:s[w+F.POWER], zones:s[w+F.BIOMES], motif:s[w+F.MOTIF]}
  }
  drain(fn) {
    const s = this.s, end = s[F.SEQUENCE]
    this.read = Math.max(this.read,end-F.EVENT_N)
    while (this.read < end) {
      const k = F.EVENTS + (++this.read % F.EVENT_N)*F.WIDTH
      fn(s[k+1],s[k+2],s[k+3],s[k+4],s[k+5],s[k+6],s[k+7],s[k+8])
    }
  }
}
