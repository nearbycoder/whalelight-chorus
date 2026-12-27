import {radio} from './story.js'
const assets=new URL('../assets/',import.meta.url)
const pitches=[0,2,4,7,9,12,14,16,19,21]
const homeVolume=.86
const power=x=>(x/100)**1.55
// Measured reference frequencies, attack offsets, gain and release.
// A harp string sounds an octave below its bright second harmonic.
const glass=['glass',1171,.087,.94,1.83]
const wood=['wood',330.5,.064,1.16,1.32]
const harp=['harp',441,.006,.91,2.18]
const timbres=[glass,harp,wood,glass,wood,harp]

// All instruments, ambience and voices are self-hosted recordings.
export class Sound {
  constructor(settings,onCaption=()=>{}) {
    this.settings=settings
    this.onCaption=onCaption
    this.files=new Map()
    this.pending=[]
    this.lastNote=-1
    this.recent=new Map()
    this.track=''
    this.depth=0
    this.hidden=false
    this.paused=false
    this.sounding=0
  }
  get active() {return this.ctx?.state==='running' && !this.settings.mute && !this.hidden && !this.paused}
  connect() {
    const Context=window.AudioContext||window.webkitAudioContext
    if (!Context) return
    this.ctx=new Context({latencyHint:'interactive'})
    const ctx=this.ctx
    this.master=ctx.createGain()
    const limit=ctx.createDynamicsCompressor()
    limit.threshold.value=-9
    limit.knee.value=7
    limit.ratio.value=8
    limit.attack.value=.005
    limit.release.value=.22
    this.master.connect(limit).connect(ctx.destination)
    for(const channel of ['music','effects','speech']) {
      this[channel]=ctx.createGain()
      this[channel].connect(this.master)
    }
    this.bed=ctx.createGain()
    this.bed.connect(this.music)
    this.tones=ctx.createGain()
    this.tones.connect(this.effects)
    // The first gesture needs a bubble and the bell before the larger
    // music and ambience downloads. Load other tones when the reef grows.
    for(const file of ['fx/plant','fx/glass','fx/pop','fx/hatch'])this.load(file)
    if(this.depth>0)this.orchestra()
    this.apply(true)
  }
  orchestra(){
    if(!this.ctx||!this.settings.effects||this.settings.mute)return
    for(const file of ['fx/wood','fx/harp','fx/tide','fx/song'])this.load(file)
  }
  unlock() {
    if(this.settings.mute || this.hidden || this.paused) return
    if(!this.ctx) {
      try { this.connect() } catch { return }
    }
    if (!this.ctx) return
    if(this.ctx.state!=='running') this.ctx.resume().catch(()=>{})
    this.playMusic()
    if(!this.sea) {
      this.sea=true
      this.sample('fx/current',this.tones,{volume:.17,loop:true})
    }
  }
  setGain(gain,to,time=.08) {
    if (!gain || !this.ctx) return
    gain.gain.cancelScheduledValues(this.ctx.currentTime)
    gain.gain.setTargetAtTime(to,this.ctx.currentTime,time)
  }
  apply(now=false) {
    if(!this.ctx)return
    const p=this.settings
    for(const [key,target] of Object.entries({master:p.mute?0:.87,
      music:power(p.music),effects:power(p.effects),speech:power(p.speech)})) {
      if(now)this[key].gain.value=target
      else this.setGain(this[key],target,.022)
    }
    if(!p.mute)this.playMusic()
    if(!p.captions)this.onCaption(null)
    else if(this.line)this.onCaption(this.line)
  }
  async load(file) {
    if(!this.ctx) return null
    if(!this.files.has(file)) {
      const early=file.startsWith('voices/')||file==='fx/plant'||file==='fx/glass'
      const priority=early?'high':file.startsWith('music/')||file==='fx/current'?'low':'auto'
      const promise=fetch(new URL(file+'.mp3',assets),{priority}).then(x=>{
        if(!x.ok)throw new Error('missing audio')
        return x.arrayBuffer()
      }).then(buf=>this.ctx.decodeAudioData(buf)).catch(()=>{
        setTimeout(()=>this.files.delete(file),12000)
        return null
      })
      this.files.set(file,promise)
    }
    return this.files.get(file)
  }
  async sample(file,bus,{volume=1,rate=1,pan=0,loop=false,offset=0,duration=0,fade=.015,tail=.08,guard,onend}={}) {
    if(!this.ctx || !bus) return null
    const buf=await this.load(file)
    if(!buf || (guard && !guard())) return null
    const ctx=this.ctx
    const src=ctx.createBufferSource()
    const g=ctx.createGain()
    src.buffer=buf
    src.playbackRate.value=rate
    src.loop=loop
    let output=src.connect(g)
    if(pan && ctx.createStereoPanner){
      const pos=ctx.createStereoPanner()
      pos.pan.value=Math.max(-1,Math.min(1,pan))
      output=output.connect(pos)
    }
    output.connect(bus)
    const t=ctx.currentTime
    const total=duration || (buf.duration-offset)/rate
    g.gain.setValueAtTime(0,t)
    g.gain.linearRampToValueAtTime(volume,t+fade)
    if(!loop) {
      g.gain.setValueAtTime(volume,t+Math.max(fade,total-tail))
      g.gain.exponentialRampToValueAtTime(.00001,t+total)
    }
    src.onended=()=>{src.disconnect();g.disconnect();output.disconnect();onend?.()}
    src.start(t,offset)
    if(!loop)src.stop(t+total+.01)
    return {src,g,started:t,total}
  }
  fx(name='pop',volume=.5,rate=1,pan=0) {
    if(!this.ctx || this.settings.mute || !this.settings.effects) return
    const t=this.ctx.currentTime
    if(t-(this.recent.get(name)??-1)<.11) return
    this.recent.set(name,t)
    this.sample('fx/'+name,this.tones,{volume,rate,pan,guard:()=>this.ctx.currentTime-t<.6})
  }
  answer(index){
    if(!this.ctx||this.settings.mute||!this.settings.effects)return
    // Leave just enough space for the answer before the next phrase.
    if(index===9)this.fx('song',.94,1)
    else this.sample('fx/song',this.tones,{offset:index===2?.25:5.34,
      volume:.81,rate:index===2?1.54:1.82,duration:1.88,fade:.14,tail:.66})
  }
  note(note,pan,source,echo=0,species=0,hop=0) {
    if(!this.ctx || this.settings.mute || !this.settings.effects) return
    const t=this.ctx.currentTime
    const lead=(source===1 || source===6)&&!hop&&!echo
    if(source===6 && (hop>1||echo))return
    const gap=t-this.lastNote
    if(!lead && (gap<.16 || this.sounding>=5)) return
    if(lead && t-(this.lastLead??-1)<.06)return
    if(lead)this.lastLead=t
    this.lastNote=t
    this.sounding++
    const [sample,hz,offset,gain,sustain]=timbres[species]
    const base=lead?(source===6?.91:.71):source===6?.18:source===3?.39:.32
    const volume=base*gain*(echo?.58:1)*(!lead&&this.sounding>3?.68:1)
    const duration=lead?sustain:sustain*.68
    this.sample('fx/'+sample,this.tones,{volume,rate:293.665/hz*2**(pitches[note]/12),
      offset,pan:pan*.68,fade:.006,duration,tail:duration*.74,
      guard:()=>this.ctx.currentTime-t<.35,onend:()=>this.sounding--
    }).then(a=>{if(!a)this.sounding--})
  }
  setDepth(d) {this.depth=d;this.playMusic()}
  playMusic() {
    if(!this.ctx || this.settings.mute || !this.settings.music || this.hidden) return
    const target=this.depth===7?'homeward':this.depth>=3?'abyss':'shallows'
    if(this.track===target) return
    this.track=target
    const token=this.songId=(this.songId||0)+1
    const next=(name,first)=>{
      this.sample('music/'+name,this.bed,{
        loop:name!=='homeward',volume:homeVolume,fade:first?1.8:1.3,
        guard:()=>this.songId===token,
        onend:()=>{if(token===this.songId && name==='homeward')next('shallows',false)}
      }).then(a=>{
        if(!a){
          if(token===this.songId)this.track=''
          else if(this.trackFile!==name&&this.track!==name)this.files.delete('music/'+name)
          return
        }
        if(token!==this.songId){a.src.stop();return}
        if(this.trackNode && first) {
          this.setGain(this.trackNode.g,0,.45)
          try{this.trackNode.src.stop(this.ctx.currentTime+2)}catch{}
        }
        // A stereo 96 s cue alone occupies ~35 MiB decoded. The fading
        // source can retain its own buffer without pinning it in the cache.
        if(this.trackFile&&this.trackFile!==name)this.files.delete('music/'+this.trackFile)
        this.trackFile=name
        this.trackNode=a
      })
    }
    next(target,true)
  }
  say(indices,replace=false) {
    if(replace)this.skip()
    this.pending.push(...indices)
    if(!this.line)this.nextLine()
  }
  nextLine() {
    if(this.line || !this.pending.length) return
    const i=this.pending.shift()
    const line=this.line=radio[i]
    const serial=this.speechId=(this.speechId||0)+1
    this.onCaption(this.settings.captions?line:null,i)
    this.remaining=Math.max(4.5,line.text.length/13+.8)
    if(!this.ctx || this.settings.mute || !this.settings.speech)return
    this.setGain(this.bed,.24,.09)
    this.setGain(this.tones,.39,.07)
    this.sample('voices/'+line.file,this.speech,{
      guard:()=>this.speechId===serial&&this.line===line
    }).then(a=>{
      if(this.speechId!==serial) {a?.src.stop();return}
      if(a){this.narrator=a;this.remaining=Math.max(this.remaining,a.total+.25)}
    })
  }
  tick(dt) {
    if(this.paused || this.hidden || !this.line)return
    this.remaining-=dt
    if(this.remaining<=0) {
      this.line=null
      this.narrator=null
      this.onCaption(null)
      if(this.pending.length)this.nextLine()
      else { this.setGain(this.bed,1,.6);this.setGain(this.tones,1,.5) }
    }
  }
  skip() {
    this.pending=[]
    this.line=null
    this.speechId=(this.speechId||0)+1
    this.narrator?.src.stop()
    this.narrator=null
    this.onCaption(null)
    this.setGain(this.bed,1,.45)
    this.setGain(this.tones,1,.4)
  }
  suspend(hidden,paused=false) {
    this.hidden=hidden
    this.paused=paused
    if(!this.ctx)return
    if(hidden||paused)this.ctx.suspend().catch(()=>{})
    else {this.ctx.resume().catch(()=>{}); this.playMusic()}
  }
}
