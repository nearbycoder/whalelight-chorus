import {F} from './core.js'
import {byId} from './format.js'
import {species} from './atlas.js'
const keys=['pulse','plant','move','care','grow','log']
const directions={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}
const standard=pad=>pad?.connected&&pad.mapping==='standard'
export const focusable=root=>Array.from(root.querySelectorAll('button:not(:disabled),a[href],input:not(:disabled),[tabindex="0"]')).filter(el=>el.getClientRects().length&&el.offsetWidth>0&&!el.closest('[inert]'))

function focus(el) {
  if(!el)return
  el.focus({preventScroll:true})
  el.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
}

export class Controls {
  constructor(app) {
    this.app=app
    this.canvas=byId('water')
    this.held=null;this.pressed=null
    this.padKeys=[]
    this.padMode=false
    this.padConnected=false
    document.addEventListener('pointerdown',ev=>{
      if(ev.isPrimary)this.fieldContact=ev.target===this.canvas
      this.app.ui.touch=ev.pointerType==='touch'
      this.app.gesture()
      this.device(false,false)
      if(this.app.cinematic && ev.target!==byId('skip-ending'))return
      if(ev.target===this.canvas)this.begin(ev)
    },true)
    this.canvas.addEventListener('pointermove',ev=>this.move(ev))
    this.canvas.addEventListener('pointerleave',()=>this.leave())
    this.canvas.addEventListener('pointerup',ev=>this.finish(ev))
    this.canvas.addEventListener('pointercancel',()=>this.cancel())
    this.canvas.addEventListener('lostpointercapture',()=>{if(this.pressed)this.cancel()})
    this.canvas.addEventListener('contextmenu',e=>e.preventDefault())
    document.addEventListener('keydown',ev=>this.key(ev))
    document.addEventListener('keyup',ev=>{if(ev.code==='Space'||ev.code==='Enter')this.held=null})
    window.addEventListener('blur',()=>this.cancel())
    // A touch is handled on release. Browsers can send its follow-up click
    // to a caption or button that just appeared under the finger.
    document.addEventListener('click',ev=>{
      if(!this.fieldContact||ev.detail===0)return
      this.fieldContact=false
      ev.preventDefault()
      ev.stopPropagation()
    },true)
    document.addEventListener('click',ev=>{
      const el=ev.target.closest('button[data-go],button[data-tool]')
      if(!el||el.disabled||el.closest('[inert]'))return
      if(el.dataset.tool)this.app.tool(el.dataset.tool)
      else this.app.action(el.dataset.go,el)
    })
    window.addEventListener('gamepadconnected',ev=>this.connected(ev.gamepad))
    window.addEventListener('gamepaddisconnected',ev=>this.disconnected(ev.gamepad))
  }
  device(keyboard,pad) {
    const a=this.app
    if(!keyboard&&a.ui.keyboard)a.ui.keyboard=false
    if(keyboard){a.ui.keyboard=true;a.ui.touch=false}
    if(pad===this.padMode)return
    this.padMode=pad
    document.body.classList.toggle('pad',pad)
    byId('game').classList.toggle('using-pad',pad)
    a.refresh()
  }
  point(ev) {
    const bounds=this.canvas.getBoundingClientRect()
    return {x:ev.clientX-bounds.left,y:ev.clientY-bounds.top}
  }
  begin(ev) {
    if(this.pressed||!ev.isPrimary||ev.button!==0)return
    const app=this.app, {r,ui,scene}=app
    if(app.panels.opened||ui.zen)return
    ev.preventDefault()
    this.canvas.setPointerCapture(ev.pointerId)
    this.canvas.focus({preventScroll:true})
    const p=this.point(ev), n=scene.hit(r,p.x,p.y)
    const center=n>=0?scene.at(r,n):null
    const star=scene.starPoint && r.s[F.STAR] && Math.hypot(p.x-scene.starPoint.x,p.y-scene.starPoint.y)<22 &&
      (!center||Math.hypot(p.x-center.x,p.y-center.y)>scene.size(r,n)*.31)
    const visitor=scene.guestPoint, mobile=ev.pointerType==='touch'
    const guest=visitor&&r.s[F.VISITOR]&&Math.hypot(p.x-visitor.x,p.y-visitor.y)<visitor.radius
    const fish=scene.swimmers.findIndex((f,i)=>f&&i<r.s[F.SHOAL]&&Math.hypot(p.x-f.x,p.y-f.y)<(mobile?22:17))
    this.pressed={id:ev.pointerId,p,n,star,guest,fish,drag:false,pointer:ev.pointerType}
    if(n>=0 && ui.tool==='pulse' && app.settings.hold && !r.s[F.CALL_READY]&&!star)
      this.held={n,at:performance.now()+460,first:true}
  }
  move(ev) {
    const {app}=this,{ui,r,scene}=app
    const p=this.point(ev), down=this.pressed
    if(down && down.id!==ev.pointerId)return
    const n=scene.hit(r,p.x,p.y)
    if(!down){
      if(ev.pointerType==='touch' || ui.zen)return
      ui.hover=n
      byId('game').classList.toggle('aimed', n>=0 || !r.s[F.SIZE])
      scene.xShift=p.x/scene.w-.5
      if(ui.tool==='plant' && ui.aim && !ui.anchored && !ui.keyboard && p.y<scene.rect.y+scene.rect.height-30)
        app.aimAt(scene.world(p.x,p.y))
      return
    }
    if(r.s[F.CALL_READY])return
    if(!down.drag && Math.hypot(p.x-down.p.x,p.y-down.p.y)>(ev.pointerType==='touch'?12:8)) {
      if(down.n>=0 && !down.star && (ui.tool==='pulse'||ui.tool==='move')&&!down.fired) {
        down.drag=true;this.held=null
        ui.index=down.n
        ui.tool='move'
        ui.aim=r.coral(ui.index)
        ui.anchored=true
        byId('game').classList.add('dragging')
        app.refresh()
      } else if(ui.tool==='plant' && ui.aim) {down.drag=true;ui.anchored=true}
    }
    if(down.drag)app.aimAt(scene.world(p.x,p.y))
  }
  leave() {
    if(!this.pressed){this.app.ui.hover=-1;byId('game').classList.remove('aimed')}
  }
  finish(ev) {
    const down=this.pressed
    if(!down||down.id!==ev.pointerId)return
    const app=this.app, {r,ui,scene}=app
    const p=this.point(ev),wp=scene.world(p.x,p.y),n=scene.hit(r,p.x,p.y)
    this.held=null;this.pressed=null
    byId('game').classList.remove('dragging')
    if(ev.pointerType==='touch')ui.hover=-1
    if(down.drag) {
      app.aimAt(wp)
      if(ui.tool==='move'){
        if(n>=0 && n!==ui.index)app.swap(n)
        else if(ui.valid)app.confirm()
        else app.notify('Leave a little more space between corals.')
      }
      return
    }
    if(down.fired)return
    if(r.s[F.CALL_READY]) {
      const target=r.s[F.MELODY+r.s[F.CALL_INDEX]]
      if(!r.s[F.SILENCE]&&target<r.s[F.SIZE]){
        const pt=scene.at(r,target)
        if(Math.hypot(p.x-pt.x,p.y-pt.y)<Math.max(24,scene.size(r,target)*.59)){app.pulse(target);return}
      }
      if(n>=0)app.pulse(n)
      return
    }
    if(!r.s[F.SIZE]){
      // The first marked site snaps gently toward the flower's center.
      const p0=scene.xy(450,275)
      app.first(Math.hypot(p.x-p0.x,p.y-p0.y)<scene.size(r,0)*.8?{x:450,y:275}:wp)
      return
    }
    if(down.star && ui.tool==='pulse'){app.act('star');return}
    if(ui.tool==='pulse'&&down.n<0&&n<0){
      if(down.guest&&r.s[F.VISITOR]){app.open('visitor');return}
      if(down.fish>=0&&down.fish<r.s[F.SHOAL]){
        app.panels.fish=down.fish;app.open('school');return
      }
    }
    if(ui.tool==='plant' && ui.aim){
      const a=scene.xy(ui.aim.x,ui.aim.y)
      if(ui.anchored && ui.valid && Math.hypot(p.x-a.x,p.y-a.y)<34){app.confirm();return}
      ui.anchored=true;app.aimAt(wp)
      return
    }
    if(ui.tool==='move'){
      if(!ui.aim && n>=0)app.pickMove(n)
      else if(ui.aim&&n>=0&&n!==ui.index)app.swap(n)
      else if(ui.aim){
        app.aimAt(wp)
        if(ui.valid)app.confirm()
        else app.notify('That spot is too close. Try the open water.')
      } else app.notify('Choose a coral to move first.')
      return
    }
    if(ui.tool==='care') {
      if(n>=0){ui.index=n;app.open('care')}else app.notify('Select a coral to feed or change.')
      return
    }
    if(n>=0)app.pulse(n)
    else if(Math.hypot(p.x-down.p.x,p.y-down.p.y)<15 && r.s[F.SIZE]<r.q('beds')){
      app.tool('plant',wp)
    } else app.notify('Tap any coral to play it.')
  }
  cancel(){
    if(this.pressed?.drag)this.app.tool('pulse')
    this.held=null;this.pressed=null
    byId('game').classList.remove('dragging')
  }
  useField() {
    const a=this.app,{r,ui}=a
    if(a.cinematic){a.action('end');return}
    if(ui.zen){a.action('zen');return}
    if(!r.s[F.SIZE]){a.first();return}
    if(r.s[F.CALL_READY]){a.pulse(ui.index);return}
    if(ui.aim){a.confirm();return}
    if(ui.tool==='move'){a.pickMove(ui.index);return}
    if(ui.tool==='care'){a.open('care');return}
    a.pulse(ui.index)
    if(a.settings.hold)this.held={n:ui.index,at:performance.now()+1680}
  }
  navigate(dx,dy,fine=false){
    const app=this.app,{ui,r,scene}=app
    if(!r.s[F.SIZE])return
    ui.hover=-1
    if(ui.aim) {
      const distance=fine?6:32
      let x=ui.aim.x+(scene.portrait?dy:dx)*distance
      let y=ui.aim.y+(scene.portrait?dx:dy)*distance
      app.aimAt({x:Math.min(900,Math.max(0,x)),y:Math.min(520,Math.max(0,y))})
      ui.anchored=true
    } else {
      const start=scene.at(r,ui.index)
      let score=Infinity,chosen=-1
      for(let i=0;i<r.s[F.SIZE];i++){
        if(i===ui.index)continue
        const p=scene.at(r,i),x=p.x-start.x,y=p.y-start.y
        const dot=dx*x+dy*y
        if(dot<2)continue
        const rank=Math.hypot(x,y)+Math.abs(x*dy-y*dx)*1.48
        if(rank<score){score=rank;chosen=i}
      }
      ui.index=chosen>=0?chosen:(ui.index+(dx+dy)+r.s[F.SIZE])%r.s[F.SIZE]
      app.announce(species[r.coral(ui.index).t][0]+', coral '+(ui.index+1)+' of '+r.s[F.SIZE])
    }
    app.field()
    app.refresh()
  }
  key(ev) {
    if(ev.metaKey||ev.ctrlKey||ev.altKey)return
    const a=this.app,k=ev.key
    this.device(true,false)
    a.gesture()
    // The reef has its own beat clock for holds. Menu actions, especially
    // purchases and confirmations, always need a fresh press.
    if(ev.repeat&&(k==='Enter'||k===' ')){ev.preventDefault();return}
    if(k==='Escape'){
      ev.preventDefault()
      if(!ev.repeat)a.back()
      return
    }
    // Some platforms skip buttons during normal Tab navigation. Walk our
    // visible controls explicitly. Only a modal wraps at the ends, so a
    // keyboard user on the playfield can always return to browser controls.
    if(k==='Tab'){
      if(this.advance(ev.shiftKey?-1:1,a.panels.opened))ev.preventDefault()
      return
    }
    if(a.panels.opened) {
      if(ev.target.matches('input'))return
      if(directions[k]){ev.preventDefault();this.menuStep(...directions[k])}
      return
    }
    if((k==='Enter'||k===' ')&&document.activeElement?.matches('button,a,input'))return
    if(directions[k]){
      ev.preventDefault()
      this.navigate(...directions[k],ev.shiftKey)
      return
    }
    if(ev.repeat)return
    if(k===' '||k==='Enter') {ev.preventDefault();this.useField();return}
    const name=keys[Number(k)-1]||({p:'plant',g:'grow',m:'move',j:'log',c:'chorus',s:'school',f:'care',v:'visitor',h:'help',
      '?':'help',q:'route',a:'zen',z:'undo',b:'star',u:'mute',r:'pulse',n:'songbook'})[k.toLowerCase()]
    if(name) {ev.preventDefault();a.action(name)}
  }
  advance(delta,wrap){
    const choices=focusable(byId(this.app.panels.opened?'panel':'game'))
    if(!choices.length)return false
    const j=choices.indexOf(document.activeElement)
    const next=j<0?(delta<0?choices.length-1:0):j+delta
    if(!wrap&&(next<0||next===choices.length))return false
    focus(choices[(next+choices.length)%choices.length])
    return true
  }
  menuStep(dx,dy) {
    const panel=this.app.panels.opened
    const source=panel?byId('panel'):byId('hud')
    const buttons=focusable(source)
    const el=document.activeElement
    if(el?.matches('input[type="range"]') && dx) {
      if(dx<0)el.stepDown();else el.stepUp()
      el.dispatchEvent(new Event('input',{bubbles:true}))
      return
    }
    if(buttons.length===0)return
    const i=buttons.indexOf(el)
    if(i===-1){focus(buttons[0]);return}
    const at=e=>{const b=e.getBoundingClientRect();return {x:b.left+b.width/2,y:b.top+b.height/2}}
    const start=at(el)
    let best=Infinity,which
    for(const next of buttons) {
      if(next===el)continue
      const end=at(next),x=end.x-start.x,y=end.y-start.y,dot=x*dx+y*dy
      if(dot<4)continue
      const rank=dot+2*Math.abs(x*dy-y*dx)
      if(rank<best){which=next;best=rank}
    }
    focus(which||buttons[(i+dx+dy+buttons.length)%buttons.length])
  }
  connected(pad){
    if(!standard(pad)||this.padConnected)return
    this.padConnected=true
    this.padIndex=pad.index
    this.device(true,true)
    this.app.notify('Controller ready · A to play, Menu to pause')
    if(!this.app.panels.opened)this.app.field()
  }
  disconnected(pad){
    if(!this.padConnected || (pad&&this.padIndex!==pad.index))return
    this.padConnected=false
    this.padKeys=[];this.held=null
    this.device(true,false)
    this.app.notify('Controller disconnected. Keyboard and touch are ready.')
    if(!this.app.panels.opened)this.app.field()
  }
  padButton(i){
    const a=this.app, ui=a.ui, menu=a.panels.opened
    this.device(true,true);a.gesture()
    if(i===1){a.back();return}
    if(i===9){menu?a.back():a.action('pause');return}
    if(i>=12&&i<=15){
      const [dx,dy]=[[0,-1],[0,1],[-1,0],[1,0]][i-12]
      if(menu||document.activeElement?.matches('button,a,input'))this.menuStep(dx,dy)
      else this.navigate(dx,dy,this.padKeys[6])
      return
    }
    if(i===0) {
      const el=document.activeElement
      if(el?.matches('button,a,input'))el.click()
      else if(!menu)this.useField()
    }else if(i===4||i===5) {
      this.advance(i===4?-1:1,true)
    }else if(!menu) {
      if(i===2){if(ui.aim)a.action('nextspot');else a.action('chorus')}
      if(i===3)a.action('grow')
      if(i===8)a.action('log')
      if(i===7){a.field();a.tool(keys[(keys.indexOf(ui.tool)+1)%4])}
    }
  }
  update(now){
    const a=this.app
    if(this.held && !a.panels.opened && !a.cinematic && !a.ui.zen && now>=this.held.at){
      a.pulse(this.held.n)
      if(this.held)this.held.at=now+1700
      if(this.pressed)this.pressed.fired=true
    }
    let pads
    try { pads=navigator.getGamepads?.() } catch {return}
    if(!pads)return
    const current=pads[this.padIndex]
    if(this.padConnected&&!standard(current))this.disconnected()
    const pad=standard(current)?current:Array.from(pads).find(standard)
    if(!pad)return
    if(!this.padConnected)this.connected(pad)
    for(let i=0;i<16;i++){
      const val=pad.buttons[i]?.pressed || pad.buttons[i]?.value>.58 ||
        (i===12&&pad.axes[1]<-.56)||(i===13&&pad.axes[1]>.56)||(i===14&&pad.axes[0]<-.56)||(i===15&&pad.axes[0]>.56)
      if(val&&(!this.padKeys[i] || (i>=12 && now>=this.padKeys[i]))) {
        this.padButton(i)
        this.padKeys[i]=now+(this.padKeys[i]?145:390)
      }else if(!val){
        if(i===0&&this.padKeys[i])this.held=null
        this.padKeys[i]=0
      }
    }
  }
}
