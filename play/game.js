import { icon,portrait,sprite } from '../assets/icons.js'
import { F, E, Reef, compileGame, polyp } from './core.js'
import { Harbor, MAX_FILE, elapsed, preferences, unpack, download, savedDepth, SAVE } from './save.js'
import { chapters, radio, scale } from './story.js'
import { branches, species, companions, habitats, guests } from './atlas.js'
import { Sound } from './sound.js'
import { Scene,artwork } from './scene.js'
import { Controls } from './controls.js'
import { Panels } from './panels.js'
import { pieces, checkCount } from './pieces.js'
import { byId as $, put, set, hidden, tiny, num, cards, action, round, taskFor } from './format.js'

const tools=['pulse','plant','move','care']
const reversible=new Set(['move','swap','feed','plant','change','graft','pitch','assign','refund','buy'])
const frozenPages=new Set(['pause','settings','save','import','reset','lifeboat','conflict','recap','recovered','credits','rollback','help','fault'])
function local(){try{return window.localStorage}catch{return null}}
const statusText=(el,name,value)=>{if(el.getAttribute(name)!==value)el.setAttribute(name,value)}

class Watch {
  constructor(module,art){
    this.module=module
    this.store=new Harbor(module,local())
    this.settings=preferences(this.store.store,matchMedia('(prefers-reduced-motion: reduce)').matches)
    this.saved=this.store.load()
    this.r=this.saved.reef
    this.sound=new Sound(this.settings,(line,i)=>this.caption(line,i))
    this.ui={index:0,tool:'pulse',hover:-1,aim:null,valid:true,anchored:false,keyboard:false,touch:false,zen:false,zones:false,revision:0}
    this.history=[]
    this.time=0;this.lag=0;this.last=performance.now()
    this.nextHUD=0;this.nextSave=0;this.bgAt=0
    this.cinematic=false
    this.endedAt=-1
    this.greeted=false
    this.initialized=false
    this.sound.depth=this.r.s[F.DEPTH]
    this.setup()
    this.scene=new Scene($('water'),art,this.settings)
    if(this.r.s[F.DEPTH]>0)art.warm(this.r.s[F.DEPTH])
    this.panels=new Panels(this)
    this.inputs=new Controls(this)
    this.install()
    this.initialize()
  }
  setup(){
    document.querySelectorAll('[data-icon]').forEach(el=>put(el,icon(el.dataset.icon,+el.dataset.size||22)))
    $('game').hidden=false
    $('loading').hidden=true
    this.appearance()
  }
  appearance(){
    document.body.classList.toggle('still',this.settings.still)
    document.body.classList.toggle('contrast',this.settings.contrast)
    document.body.classList.toggle('low',this.settings.quality===0)
    const mute=this.settings.mute
    put($('audio'),icon(mute?'mute':'sound'))
    $('audio').title=mute?'Turn sound on':'Mute all sound'
    $('audio').setAttribute('aria-label',$('audio').title)
    this.sound?.apply()
  }
  install(){
    const resized=()=>{this.inputs.cancel();this.scene.resize();this.forcePaint=true;this.refresh()}
    window.addEventListener('resize',resized)
    window.visualViewport?.addEventListener('resize',resized)
    document.addEventListener('visibilitychange',()=>document.hidden?this.hide():this.show())
    window.addEventListener('pagehide',()=>this.hide())
    window.addEventListener('pageshow',event=>{if(event.persisted)this.show()})
    window.addEventListener('storage',ev=>{
      if(ev.key===SAVE && this.store.changed())this.conflict()
    })
    $('file').addEventListener('change',()=>this.importFile())
    $('panel').addEventListener('cancel',ev=>{ev.preventDefault();this.back()})
    $('panel').addEventListener('click',ev=>{
      if(ev.target===$('panel')) {
        const b=$('panel').getBoundingClientRect()
        if(ev.clientX<b.left||ev.clientX>b.right||ev.clientY<b.top||ev.clientY>b.bottom)this.back()
      }
    })
  }
  initialize(){
    this.initialized=true
    if(document.hidden)this.hide()
    this.refresh()
    if(this.saved.corrupt)this.open('recovered',{bad:true})
    else if(this.saved.recovered)this.open('recovered')
    else this.resume(this.saved.at)
    this.save()
    if(new URLSearchParams(location.search).has('new')){
      history.replaceState(null,'',location.pathname)
      if(this.r.s[F.SIZE]&&!this.store.blocked)this.open('reset')
    }
    this.last=performance.now()
    this.draw()
    requestAnimationFrame(t=>this.frame(t))
  }
  paused(){return !!this.panels && frozenPages.has(this.panels.name)}
  gesture(){
    if(!this.paused())this.sound.unlock()
    if(this.r.s[F.SIZE]&&!this.greeted&&!this.cinematic&&!this.paused()){
      this.greeted=true
      if(this.r.s[F.DEPTH]===0 && !(this.r.s[F.HEARD]&1))this.sound.say([0])
    }
  }
  save(force=false) {
    if(!this.initialized||this.store.blocked&&!force)return
    const ok=this.store.save(this.r,Date.now(),force)
    if(!ok&&this.store.blocked)this.conflict()
    else if(!ok&&!this.saveWarning){
      this.saveWarning=true
      this.notify('Autosave unavailable. Export from Pause → Your saves before leaving.',true)
    }else if(ok&&this.saveWarning){
      this.saveWarning=false
      this.notify('Autosave is working again.')
    }
    this.nextSave=this.time+6
  }
  hide(){
    if(this.bgAt || !this.initialized)return
    this.inputs.cancel()
    this.bgAt=Date.now()
    this.pausedAtHide=this.paused()
    this.sound.suspend(true)
    this.save()
  }
  show(){
    if(!this.bgAt || document.hidden)return
    const at=this.bgAt
    this.bgAt=0
    this.last=performance.now()
    if(this.store.blocked || this.store.changed()){this.conflict();return}
    if(!this.pausedAtHide&&!this.cinematic&&!this.r.s[F.CALL_READY])this.resume(at)
    this.sound.suspend(false,this.paused())
    this.save()
  }
  resume(at){
    const seconds=elapsed(at)
    if(seconds<5||this.r.s[F.SIZE]===0)return
    const recap=this.r.rest(seconds)
    if(seconds>=45 && (recap.light>0||recap.food>0)){
      this.history=[]
      this.open('recap',{...recap,away:seconds})
    }else if(recap.light)this.notify('While away · +'+num(recap.light)+' light, +'+num(recap.food)+' plankton')
  }
  conflict(){
    this.store.blocked=true
    this.inputs.cancel()
    if(this.panels.name!=='conflict')this.open('conflict')
  }
  async importFile(){
    const file=$('file').files?.[0]
    $('file').value=''
    if(!file)return
    try{
      if(file.size>MAX_FILE)throw Error('This file is too large. Choose a Whalelight save.')
      this.incoming=unpack(this.module,await file.text())
      this.open('import')
    }catch(error){this.panels.message(error.message,true)}
  }
  exchange(entry,protect=true,credit=false) {
    if(protect)this.store.protect(this.r)
    this.sound.skip()
    this.stopFilm()
    this.panels.close()
    this.r=entry.reef
    $('notices').replaceChildren()
    this.scene.art.warm(this.r.s[F.DEPTH])
    this.history=[]
    this.ui.index=0;this.ui.hover=-1;this.ui.zen=false
    this.ui.zones=false;this.greeted=false;this.lastPlant=0
    this.panels.lastBranch=-1;this.panels.fish=0;this.panels.logIndex=0
    this.ui.aim=null;this.ui.tool='pulse';this.ui.revision++
    this.scene.clear()
    this.scene.setClock(this.time)
    this.scene.whaleTime=-500
    this.sound.setDepth(this.r.s[F.DEPTH])
    this.sound.suspend(!!this.bgAt,false)
    if(credit)this.resume(entry.at)
    this.save(true)
    this.refresh()
    if(!this.panels.opened){this.field();this.gesture()}
  }
  setSettings(key,value){
    const old=this.settings[key]
    this.settings[key]=value
    if(key==='quality'&&old!==value)this.scene.resize()
    this.forcePaint=true
    this.appearance()
    this.store.prefs(this.settings)
    if(key==='mute' && !value)this.sound.unlock()
  }
  field(){
    if(!this.panels.opened)$('water').focus({preventScroll:true})
  }
  notify(message,special=false){
    const box=$('notices')
    if(box.lastChild?.textContent===message)return
    while(box.children.length>=(innerWidth<680?1:2))box.firstChild.remove()
    const el=document.createElement('div')
    el.className='notice'+(special?' pop':'')
    el.textContent=message
    box.append(el)
    setTimeout(()=>el.remove(),special?3650:2450)
  }
  announce(text){set('announce',text)}
  caption(line,index){
    if(index!==undefined)this.r.do('heard',index)
    const target=$('caption')
    target.hidden=!line
    this.captionPosition()
    if(line){
      put(target,portrait(line.who)+'<span><strong>'+line.who+(line.who==='Mara'?' · Hydrophone':' · Tape 04')+'</strong>'+line.text+'</span><b>'+icon('close',13)+'</b>')
      target.setAttribute('aria-label',line.who+'. '+line.text+' Dismiss recording.')
      this.announce(line.who+'. '+line.text)
    }
    this.panels?.caption(line)
  }
  captionPosition(){
    // Leave a first bell planted in a lower corner visible and tappable
    // during the opening dispatch, including when the phone rotates.
    const {scene,r}=this
    const p=scene&&r.s[F.SIZE]===1&&!$('caption').hidden?scene.at(r,0):null
    const stacked=scene?.small&&!scene.short
    $('game').classList.toggle('lift-caption',!!p&&(stacked?p.y>scene.xy(450,260).y:p.x<scene.w*.46))
  }
  open(name,options={}){
    this.inputs.held=null
    this.ui.hover=-1
    this.panels.show(name,options)
    this.sound.suspend(!!this.bgAt,this.paused())
    this.refresh()
  }
  close(){
    if(this.store.blocked)return
    this.panels.close()
    this.sound.suspend(false,false)
    this.gesture()
    this.refresh()
    this.field()
  }
  back(){
    if(this.cinematic){this.action('end');return}
    if(this.panels.opened){
      if(this.panels.name==='conflict')return
      const back=this.panels.options.back
      if(back){this.open(back.name,back.options);return}
      this.close()
    }else if(this.ui.zen)this.action('zen')
    else if(this.r.s[F.CALL_READY])this.action('stopcall')
    else if(this.ui.tool!=='pulse')this.tool('pulse')
    else this.open('pause')
  }
  act(name,...args){
    const snapshot=reversible.has(name)?this.r.snapshot():null
    const ok=this.r.do(name,...args)
    if(ok&&snapshot){
      this.history.push({name,data:snapshot})
      if(this.history.length>6)this.history.shift()
    }
    if(ok) {
      this.ui.revision++
      if(name==='dive'||name==='call'){this.history=[];this.tool('pulse')}
      if(name!=='ping' && name!=='heard')this.nextSave=this.time+.32
    }
    this.drain()
    this.refresh()
    return ok
  }
  undo(){
    const entry=this.history.pop()
    if(!entry || this.r.s[F.CALL_READY])return
    this.r=new Reef(this.module,entry.data)
    $('notices').replaceChildren()
    this.sound.skip()
    this.scene.clear()
    this.scene.setClock(this.time)
    this.ui.revision++
    this.ui.index=Math.max(0,Math.min(this.ui.index,this.r.s[F.SIZE]-1))
    this.tool('pulse')
    this.notify('Rewound to before your last edit.')
    this.save()
  }
  first(p={x:450,y:275}){
    if(this.r.s[F.SIZE])return
    this.greeted=true
    this.act('plant',p.x,p.y,0)
    this.sound.say([0])
    this.tool('pulse')
  }
  pulse(n){
    if(n<0||n>=this.r.s[F.SIZE])return
    this.ui.index=n
    const playing=this.r.s[F.CALL_READY]
    if(!this.act('ping',n)&&!playing){
      const p=this.scene.at(this.r,n)
      this.scene.burst(p,3,'#b0f7ff',.35)
      this.sound.fx('pop',.16,1.3,p.x/this.scene.w*2-1)
    }
  }
  tool(name,position){
    const ui=this.ui,s=this.r.s
    if(s[F.CALL_READY]&&name!=='pulse')return
    if(this.panels.opened)this.close()
    if(!s[F.SIZE]&&name!=='pulse') {
      if(name==='plant'){this.first();return}
      this.notify('Plant the first bell in the water.');return
    }
    if(name==='plant'&&s[F.SIZE]>=this.r.q('beds')){
      this.notify(s[F.SIZE]===F.MAX_CORAL?'All 18 beds are full. Change a coral in Care.':'Follow the whale to open more beds.')
      name='pulse'
    }
    ui.tool=name;ui.aim=null;ui.hover=-1;ui.index=Math.min(ui.index,Math.max(0,s[F.SIZE]-1))
    if(name==='plant'){
      const point=position || this.r.suggest()
      if(!point){this.notify('Move a coral to open some space.');ui.tool='move'}
      else{
        ui.anchored=!!position||ui.keyboard
        ui.aim={i:s[F.SIZE],...point,t:Math.min(this.lastPlant||0,s[F.GARDEN]),mate:0}
        this.aimAt(point)
      }
    }
    this.field();this.refresh()
  }
  pickMove(n){
    this.ui.index=n;this.ui.aim=this.r.coral(n)
    this.ui.anchored=true;this.ui.valid=true
    this.field();this.refresh()
  }
  aimAt({x,y}) {
    const u=this.ui
    if(!u.aim)return
    u.aim.x=x;u.aim.y=y
    u.valid=!!this.r.q('fits',u.aim.i,x,y)
    this.refresh()
  }
  swap(n){
    if(this.act('swap',this.ui.index,n))this.tool('pulse')
  }
  confirm(){
    const {ui,r}=this,a=ui.aim
    if(!a||!ui.valid){this.notify('Leave more room around that coral.');return}
    if(ui.tool==='plant'){
      if(r.s[F.FOOD]<r.q('seed')){this.notify('Keep playing for more plankton.');return}
      if(this.act('plant',a.x,a.y,a.t)){this.lastPlant=a.t;ui.index=a.i;this.tool('pulse')}
    }else if(ui.tool==='move'){
      this.act('move',a.i,a.x,a.y)
      this.tool('pulse')
    }
  }
  stopFilm(){
    this.cinematic=false;this.ui.cinematic=false
    $('skip-ending').hidden=true
  }
  action(command,el){
    const [name,one,two]=command.split(':'), a=Number(one), b=Number(two)
    const {r,ui}=this,s=r.s
    if(this.store.blocked&&!['takeover','reload','export'].includes(name))return
    if(this.cinematic&&!['end','skip'].includes(name))return
    if(this.panels.opened && this.panels.action(name,a,b,one,el))return
    if(name==='skip'){this.sound.skip();return}
    if(name==='mute'){this.setSettings('mute',!this.settings.mute);return}
    if(name==='end'){
      this.stopFilm();this.sound.skip();this.open('ending');return
    }
    if(name==='zen'&&!s[F.CALL_READY]){
      ui.zen=!ui.zen
      this.tool('pulse')
      $('restore-view').hidden=!ui.zen
      if(ui.zen){this.sound.skip();$('restore-view').focus({preventScroll:true})}
      return
    }
    if(s[F.CALL_READY]){
      if(name==='stopcall'){this.act('leave');this.tool('pulse');return}
      if(!['pause','help','settings','save','export','close','credits','reset','importfile','lifeboat'].includes(name))return
    }
    if(tools.includes(name)){this.tool(name);return}
    switch(name) {
      case 'first':this.first();break
      case 'strike':this.tool('pulse');this.pulse(ui.index);break
      case 'undo':this.undo();break
      case 'close':this.close();break
      case 'cancel':this.tool('pulse');break
      case 'goal':this.action(taskFor(r)[1]);break
      case 'branch':this.open('grow',{branch:a});break
      case 'commit':this.confirm();break
      case 'nextspot':{
        if(!ui.aim)break
        const p=r.suggest(ui.aim.i,ui.aim)
        if(p)this.aimAt(p)
        ui.anchored=true;this.field();break
      }
      case 'choose':this.open('species',{place:true});break
      case 'star':if(s[F.STAR])this.act('star');break
      case 'chorus':
        if(!s[F.VOICE])this.open('grow',{branch:7})
        else if(s[F.BLOOM]>=6)this.act('chorus')
        else this.open('chorus')
        break
      case 'export':download(r);break
      case 'importfile':$('file').click();break
      case 'takeover':this.save(true);this.close();break
      case 'reload':location.reload();break
      case 'startcall':
        this.close();this.sound.skip();this.tool('pulse')
        if(this.act('call')){ui.index=s[F.MELODY];this.refresh()}
        break
      case 'dive':
        if(!r.q('ready'))break
        this.close()
        if(this.act('dive')) {
          this.save()
          if(s[F.DEPTH]===7)this.open('reward')
          else{
            this.open('chapter')
            this.sound.say(radio.map((line,i)=>line.depth===s[F.DEPTH]?i:-1).filter(n=>n>=0),true)
          }
        }
        break
      case 'songbook':case 'grow':case 'log':case 'tide':case 'school':case 'pause':
      case 'settings':case 'help':case 'route':case 'resources':case 'visitor':case 'callinfo':case 'save':
      case 'credits':case 'lifeboat':case 'reset':case 'automation':this.open(name);break
    }
  }
  drain(){
    const r=this.r,s=r.s, scene=this.scene
    r.drain((type,a,b,c,d,e,tick,hop)=>{
      scene.react(r,type,a,b,c,d,e,hop)
      const inGame=!this.panels.opened && !this.ui.zen
      if(type===E.sound) {
        const x=scene.at(r,a).x
        if(d!==6||(!hop&&!e)||!s[F.SILENCE])this.sound.note(r.q('note',a),x/scene.w*2-1,d,e,s[polyp(a)+F.TYPE],hop)
      } else if(type===E.plant) {
        this.sound.fx('plant',.64,1.01+b*.065)
        this.ui.revision++
        if(this.ui.aim&&this.ui.tool==='plant'&&this.ui.aim.i<s[F.SIZE]){
          this.ui.aim=null; this.ui.tool='pulse'
        }
      } else if(type===E.hatch) {
        if(a===0)this.sound.orchestra()
        this.sound.fx('hatch',.9,1.2)
        this.notify(companions[a][0]+' hatched · '+companions[a][1],true)
        if(a===0)this.sound.say([1])
      } else if(type===E.feed || type===E.graft || type===E.move){
        this.sound.fx(type===E.graft?'hatch':'pop',.53,type===E.move?.84:1.2)
        this.ui.revision++
      } else if(type===E.visitor&&inGame)this.notify(guests[a-1][0]+' is visiting!',true)
      else if(type===E.welcome || type===E.catch){
        this.sound.fx('tide',.45,1.16)
        if(inGame)this.notify((type===E.welcome?'Welcome gift':'Drift star')+' · +'+num(b)+' light')
      } else if(type===E.tap&&b>0){
        if(s[F.SYNCS]===1)this.announce('A sea bunny hatched. Dulse will pulse your coral.')
      } else if(type===E.chorus || type===E.charged) {
        if(type===E.chorus)this.sound.fx('tide',.63,.65)
        else if(inGame && s[F.BURSTS]<1)this.notify('Your Chorus is ready.',true)
      } else if(type===E.purchase) {
        scene.art.warm(s[F.DEPTH])
        this.sound.fx('hatch',.65,1.06)
        this.sound.note((a+b)%10,0,1)
      } else if(type===E.dive) {
        scene.art.warm(a)
        this.sound.setDepth(a)
        this.sound.fx('song',.33,1.16)
      } else if(type===E.performed) {
        this.notify(pieces[a].title+(c?' · +'+num(c)+' song, +'+num(d)+' light':' · Played again'),true)
        this.sound.fx('hatch',.81,.95)
      } else if(type===E.practice) {
        this.announce(pieces[a].title+'. '+checkCount(c)+' of three conditions.')
      } else if(type===E.singing) {
        if(b<9) this.ui.index=s[F.MELODY+b]
      } else if(type===E.retry){
        this.ui.index=b
        this.notify('Follow the gold ring. Take your time.')
      } else if(type===E.reply) {
        this.sound.answer(a)
      } else if(type===E.home) {
        this.cinematic=true;this.ui.cinematic=true
        this.sound.setDepth(7)
        this.sound.say(a?[9,10,11]:[9],true)
        this.endedAt=this.time
        this.wasEnding=!!a
        this.history=[]
        this.save()
      }
    })
  }
  prompt(){
    const {r,ui,settings}=this,s=r.s
    if(ui.aim || ui.zen || s[F.CALL_READY])return ''
    if(ui.tool==='move')return 'Select a coral, then choose its new home.'
    if(ui.tool==='care')return 'Choose a coral to feed, graft or change.'
    const verb=this.inputs.padMode?'Press A':ui.keyboard?'Press Space':'Tap the flower'
    if(!s[F.SIZE])return icon('leaf',20)+verb+' to <strong>plant your first coral</strong>'
    if(!s[F.TAPS])return icon('pulse',20)+verb+' to <strong>send a ripple</strong>'
    if(!s[F.SYNCS]){
      const last=s[F.LAST]
      if(last<0||s[F.CLOCK]-last>F.INTERVAL*4)
        return icon('pulse',20)+(settings.hold?'Hold '+(this.inputs.padMode?'A':ui.keyboard?'Space':'a coral')+' to <strong>play a duet</strong>':'Play one note, then another <strong>on the gold ring</strong>')
      return icon('pulse',20)+(ui.keyboard?'Play':'Tap')+' again <strong>as the rings meet</strong> to hatch a friend'
    }
    if(!settings.help)return ''
    if(s[F.SIZE]===1&&s[F.FOOD]>=r.q('seed'))return icon('leaf',19)+'Choose <strong>Plant</strong> to link a second coral'
    if(s[F.SIZE]===1)return settings.hold?'Dulse plays along. Hold '+(this.inputs.padMode?'A':ui.keyboard?'Space':'a coral')+' to keep time.':'Dulse plays along. Each pulse gathers plankton.'
    if(r.q('ranks')===0){
      if(branches.some((_,i)=>cards(r,i).can))return icon('grow',20)+'Open <strong>Grow</strong> for your first discovery'
      return settings.hold?'Hold '+(this.inputs.padMode?'A':ui.keyboard?'Space':'a coral')+' to keep time. A sync earns more light.':'Watch the rings. A good sync earns more light.'
    }
    if(s[F.DEPTH]===0&&r.q('ready'))return icon('whale',19)+'Select <strong>Follow the whale</strong> above to dive'
    if(s[F.DEPTH]===0&&s[F.MOVES]===0&&s[F.SIZE]>=3&&s[F.SONG]<115)return 'Move a coral to change the path of the next wave.'
    return ''
  }
  refresh(){
    if(!this.initialized)return
    const {ui,r}=this,s=r.s, d=s[F.DEPTH], calling=s[F.CALL_READY]===1
    const showAim=!!ui.aim && !!s[F.SIZE] && !calling
    const game=$('game')
    this.captionPosition()
    if(game.dataset.tool!==ui.tool)game.dataset.tool=ui.tool
    game.classList.toggle('calling',calling)
    hidden('hud',ui.zen||this.cinematic)
    hidden('restore-view',!ui.zen||this.cinematic)
    hidden('backstep',!this.history.length||calling)
    hidden('score',!calling)
    hidden('call-cancel',!calling)
    hidden('chorus',!s[F.VOICE]||calling)
    const piece=calling||d===6?-1:s[F.PINNED]-1
    ui.candidates=piece>=0?r.audition(piece):0
    if(s[F.VOICE]){
      $('chorus').style.setProperty('--fill',s[F.BLOOM]*60+'deg')
      $('chorus').classList.toggle('ready',s[F.BLOOM]===6)
      set('charge',s[F.BLOOM]===6?'Chorus':s[F.BLOOM]+' / 6')
      statusText($('chorus'),'aria-label','Chorus · '+s[F.BLOOM]+' of 6 charges')
    }
    if(calling){
      $('task').classList.remove('ready')
      const pos=s[F.CALL_INDEX],phrase=pos<2 || pos===2&&s[F.SILENCE]?0:pos<5||pos===5&&s[F.SILENCE]?1:2
      const first=[0,2,5][phrase],last=[2,5,9][phrase]
      let html='<strong>'+(s[F.SILENCE]?'Listen for her answer':'Play the glowing coral')+'</strong><div class="notes">'
      for(let i=first;i<last;i++){
        const isNext=i===pos&&!s[F.SILENCE],note=scale[r.q('note',s[F.MELODY+i])]
        html+='<span class="'+(isNext?'now':i<pos?'done':'')+'">'+(i<pos?icon('check',15):note)+'</span>'
      }
      put($('score'),html+'</div>')
      set('task','Phrase '+(phrase+1)+' of 3')
      set('station','The last call')
    }else{
      const [label,name]=taskFor(r)
      let display=label
      if(piece>=0 && name==='songbook'){
        const n=ui.hover>=0?ui.hover:ui.index
        const mask=ui.aim?(ui.valid?r.route(ui.aim)?.matched:0):r.audition(piece,n)
        const start=ui.aim?(mask===7?'Ready':checkCount(mask)+' / 3'):ui.candidates?'Play a star':checkCount(mask)+' / 3'
        display=icon('note',15)+label+' · '+start
      }
      const ready=r.q('ready')||d===6
      const task=$('task')
      put(task,display+icon(ready?'arrow':'next',ready?17:13))
      task.classList.toggle('ready',!!ready)
      task.dataset.goal=name
      set('station',(d===7?'Aquarium · '+(s[F.REPRISE]+1):'Depth '+(d+1)+'  ·  '+chapters[d].m+' m'))
      $('progress').style.width=Math.min(100,100*s[F.SONG]/Math.max(1,r.q('target')))+'%'
    }
    $('chapter').disabled=calling
    $('task').disabled=calling
    set('where',chapters[d].name)
    set('light',tiny(s[F.LIGHT]))
    set('food',tiny(s[F.FOOD]))
    statusText($('wealth'),'aria-label',num(s[F.LIGHT])+' light, '+num(s[F.FOOD])+' plankton. Resource details.')
    hidden('helper',!showAim)
    if(showAim){
      const planting=ui.tool==='plant', a=ui.aim
      let info=planting?action('choose',sprite(a.t)+species[a.t][0]+icon('down',14),'kit-control'):''
      const route=ui.valid?r.route(a):null
      const n=route?.nodes.length||0
      info+='<span class="mini-info">'+(ui.valid?(n===1?'Solo':n+' linked'):'Too close')+
        (planting?'<small class="mint">'+icon('food',13)+' '+tiny(r.q('seed'))+'</small>':'')+'</span>'
      if(!planting || innerWidth>=360)info+=round('nextspot','Suggest a spot','pin')
      info+=action('commit',planting?'Place':'Move','primary',(!ui.valid||planting&&r.q('seed')>s[F.FOOD])?'disabled':'')
      info+=round('cancel','Cancel','close')
      put($('helper'),info)
    }
    const cue=this.prompt()
    hidden('cue',!cue)
    if(cue)put($('cue'),cue)
    document.querySelectorAll('#dock [data-tool]').forEach(el=>{
      statusText(el,'aria-pressed',String(ui.tool===el.dataset.tool))
      if(el.dataset.tool==='plant')el.classList.toggle('can',s[F.SIZE]>0&&s[F.SIZE]<r.q('beds')&&s[F.FOOD]>=r.q('seed'))
    })
    $('shop').classList.toggle('can',branches.some((_,i)=>cards(r,i).can))
    hidden('current',s[F.SIZE]<2)
    hidden('school',!s[F.SHOAL])
    if(s[F.SIZE]>=2){
      const active=habitats[s[F.CURRENT]]
      put($('current'),'<span style="color:'+active[2]+'">'+icon('tide',28)+'</span><span>'+active[0]+'<small>'+(s[F.VEIL]?'Held tide':'Tide · '+Math.ceil(s[F.CHANGE]/20)+'s')+'</small></span>')
      statusText($('current'),'aria-label','Currents. Flowing through '+active[0])
    }
    if(s[F.SHOAL]){
      put($('school'),sprite(0,'animal')+'<span>School<small>'+s[F.SHOAL]+' / '+r.q('nests')+' active</small></span>')
      statusText($('school'),'aria-label','School. '+s[F.SHOAL]+' conductor'+(s[F.SHOAL]===1?'':'s'))
    }
    hidden('visitor',!s[F.VISITOR])
    if(s[F.VISITOR]) {
      const v=guests[s[F.VISITOR]-1]
      put($('visitor'),sprite(v[1],'animal')+'<span class="detail">'+v[0]+' · '+Math.ceil(s[F.INVITE]/20)+'s</span>')
      statusText($('visitor'),'aria-label','Welcome '+v[0])
    }
    hidden('pearl',!s[F.STAR])
    if(s[F.STAR]){
      put($('pearl'),icon('light',21)+'<span class="detail">Drift star</span>')
      statusText($('pearl'),'aria-label','Catch drift star')
    }
    hidden('prompts',!(this.inputs.padMode && !ui.zen && !calling))
    if(this.inputs.padMode)set('prompts','A Play   ·   B Back   ·   RT Tool   ·   Y Grow   ·   LB / RB Focus')
    if(this.panels.opened)this.panels.live()
  }
  draw(){this.scene.draw(this.r,this.ui,this.time)}
  frame(now){
    try {
      if(!document.hidden && !this.bgAt){
        const dt=Math.max(0,Math.min(.5,(now-this.last)/1000))
        this.inputs.update(now)
        if(!this.paused()){
          this.time+=dt
          if(!this.cinematic){
            this.lag+=dt*F.RATE
            const ticks=Math.floor(this.lag)
            this.lag-=ticks
            if(ticks>0) { this.r.step(ticks); this.drain() }
          }else{
            const limit=this.wasEnding?23:9
            if(this.time-this.endedAt>1.5)$('skip-ending').hidden=false
            if(this.time-this.endedAt>=limit){
              this.stopFilm()
              if(this.wasEnding)this.open('ending')
              else this.notify('The calf remembered your song.',true)
            }
          }
          this.sound.tick(dt)
          if(this.time>=this.nextSave)this.save()
        }
        if(this.time>=this.nextHUD){
          this.nextHUD=this.time+.15
          this.refresh()
        }
        const hz=this.panels.opened?20:this.settings.quality===0||this.settings.still?30:60
        if(this.forcePaint || !this.lastPaint || now-this.lastPaint>=1000/hz-1){
          if(!this.paused()||this.forcePaint)this.draw()
          this.lastPaint=now;this.forcePaint=false
        }
      }
      this.last=now
      requestAnimationFrame(t=>this.frame(t))
    }catch(error){
      console.error(error)
      this.open('fault')
    }
  }
}

async function start(){
  try{
    const [game,art]=await Promise.all([compileGame(),artwork(savedDepth(local())),document.fonts.ready])
    new Watch(game,art)
  }catch(error){
    console.error(error)
    $('loading').hidden=false
    $('game').hidden=true
    set('load-note','The reef could not load. Check your connection and try again. Your local save will stay here.')
    $('retry').hidden=false
  }
}
start()
