import { F, Reef, polyp, fin } from './core.js'
import { icon, portrait, sprite } from '../assets/icons.js'
import { branches, companions, species, habitats, guests, roman } from './atlas.js'
import { radio, chapters, scale, variations, badges, lineageNames, nameOfPair } from './story.js'
import { byId as $, num, tiny, duration, cost, action as btn, round, cards, put } from './format.js'
import { focusable } from './controls.js'
import { map, relic } from './chart.js'
import { pieces, nextPiece, finished, firstVoice } from './pieces.js'

const svgs=['pulse','path','coral','leaf','fish','tide','star','chorus']
const primary=(id,title,disabled=false)=>btn(id,title,'primary',disabled?'disabled':'')
const sec=(id,title,disabled=false)=>btn(id,title,'secondary',disabled?'disabled':'')
const tools=(items,cl='')=>'<div class="options '+cl+'">'+items.join('')+'</div>'
const note=html=>'<p class="hint">'+html+'</p>'
const para=html=>'<p class="copy">'+html+'</p>'
const title=text=>'<h3>'+text+'</h3>'
const label=text=>'<p class="micro">'+text+'</p>'
const bar=(a,b)=>'<span class="bar"><i style="width:'+Math.min(100,a*100/Math.max(1,b))+'%"></i></span>'
const state=(name,format='number')=>'<span data-stat="'+name+'" data-format="'+format+'"></span>'
const priceLine=(number,food=false)=>'<span class="money '+(food?'mint':'gold')+'">'+icon(food?'food':'light',17)+number+'</span>'
const wallet=(food=false)=>priceLine(state(food?'FOOD':'LIGHT'),food)
const link=(url,txt)=>'<a class="secondary" target="_blank" rel="noopener noreferrer" href="'+url+'">'+txt+icon('outward',16)+'</a>'
const stepper=(prev,next,html)=>'<div class="stepper">'+round(prev,'Previous','back')+'<div>'+html+'</div>'+round(next,'Next','next')+'</div>'
const master=(branch,rank)=>branch.items[rank-1]||[branch.name+' mastery '+(rank-12),branch.mastery+'.']
const tabset=(types,active,prefix)=>'<div class="tabs">'+types.map((name,i)=>btn(prefix+':'+i,name,'tab','aria-pressed="'+(active===i)+'"')).join('')+'</div>'
const address='https://github.com/nearbycoder/whalelight-chorus'
const coffee='https://buymeacoffee.com/nearbycoder'
const toggle=(id,label,checked,detail='')=>btn(id,'<span>'+label+(detail?'<small>'+detail+'</small>':'')+'</span><i></i>','toggle','role="switch" aria-checked="'+!!checked+'"')
const shiftFocus=(el)=>{el?.focus({preventScroll:true});el?.scrollIntoView({block:'nearest',inline:'nearest'})}
const date=at=>new Date(at).toLocaleString(undefined,{dateStyle:'medium', timeStyle:'short'})
const card=(visual,head,body,sub='')=>'<div class="item">'+visual+'<div>'+(sub?label(sub):'')+title(head)+para(body)+'</div></div>'
const info=(left,right)=>'<div class="pair"><span>'+left+'</span><strong>'+right+'</strong></div>'
const blossom=({t,mate})=>mate?sprite(nameOfPair(t,mate-1),'lineage'):sprite(t)
const autoNames=['Nurse fish','Self-seeding','Wild garden','On cue','Silk net','Kindred','Rainwheel']
const autoTypes=[[3,2],[3,6],[3,12],[7,6],[6,3],[6,10],[5,5]]
function openBranch(r) {
  const d=r.s[F.DEPTH]
  if(d===1&&r.s[F.RELAY]<2)return 1
  if(d===4&&r.s[F.VOICE]===0)return 7
  const best=[2,0,3,4,1,7,6,5].map(b=>({b,...cards(r,b)})).sort((a,b)=>{
    if(a.can!==b.can)return a.can?-1:1
    if((a.gate<=d)!==(b.gate<=d))return a.gate<=d?-1:1
    return a.step-b.step
  })
  return best[0].b
}
function radioLine(line,i) {
  return btn('listen:'+i,portrait(line.who)+'<span><small>'+line.who+' · '+chapters[line.depth].name+'</small> '+line.text+'</span>'+icon('play',18),'radio-row','aria-describedby="recording-help"')
}
function pane(kicker,heading,content,feet='',style=''){
  return {kicker,heading,content,feet,style}
}
export class Panels {
  constructor(app) {
    this.app=app
    this.box=$('panel')
    this.options={}
    this.name=''
    this.lastBranch=-1
    this.logIndex=0;this.fish=0
    this.box.addEventListener('input',ev=>{
      const name=ev.target.dataset.volume
      if(!name)return
      const volume=Number(ev.target.value)
      app.setSettings(name,volume)
      ev.target.parentNode.querySelector('output').value=volume+'%'
    })
  }
  get opened(){return !!this.name}
  close(){
    this.box.close()
    this.name=''
    this.box.innerHTML=''
    this.options={}
    this.app.forcePaint=true
  }
  show(name,opts={}){
    if(name==='songbook')opts.piece??=nextPiece(this.app.r)
    if(name==='grow'){
      opts.branch??=this.lastBranch>=0?this.lastBranch:openBranch(this.app.r)
      this.lastBranch=opts.branch
    }
    this.name=name;this.options=opts
    this.render(false)
    if(!this.box.open)this.box.showModal()
    this.box.querySelector('.scroll').scrollTop=0
    const el=this.box.querySelector('[data-primary-focus]')||this.box.querySelector('footer .primary:not(:disabled)')||
      this.box.querySelector('.branch[aria-pressed="true"]')||this.box.querySelector('.scroll button:not(:disabled)')||focusable(this.box)[0]
    if(this.app.ui.keyboard && el)el.focus({preventScroll:true})
    this.live()
  }
  render(preserve=true){
    const app=this.app,r=app.r,s=r.s
    const before=document.activeElement?.dataset.go
    const scroll=preserve?this.box.querySelector('.scroll')?.scrollTop||0:0
    const p=this.page(r,s)
    this.box.className='page-'+this.name+' '+p.style
    const back=this.options.back
    const topLeft=back?round('close','Back','back'):'<span class="compass">'+icon(this.name==='grow'?'grow':this.name==='settings'?'gear':'whale',29)+'</span>'
    const close=this.name==='conflict'?'<span></span>':round('dismiss','Close','close')
    this.box.innerHTML='<header>'+topLeft+'<div>'+label(p.kicker)+'<h2 id="panel-title">'+p.heading+
      '</h2></div>'+close+'</header><div class="scroll" tabindex="-1">'+p.content+
      '<div id="panel-caption" hidden></div><p id="panel-status" role="status" hidden></p></div>'+
      (p.feet?'<footer>'+p.feet+'</footer>':'')
    this.box.querySelector('.scroll').scrollTop=scroll
    if(preserve&&before){
      const active=focusable(this.box).find(n=>n.dataset.go===before)
      if(active)active.focus({preventScroll:true})
      else if(app.ui.keyboard)focusable(this.box)[0]?.focus({preventScroll:true})
    }
    this.caption(app.settings.captions?app.sound.line:null)
    this.stamp=''
    this.update()
  }
  message(text,error=false) {
    const el=$('panel-status')
    if(!el)return
    el.hidden=false;el.textContent=text;el.className=error?'error':''
    el.scrollIntoView({block:'nearest'})
  }
  caption(line) {
    const box=$('panel-caption')
    if(!box)return
    const embedded=['log','chapter','ending','route','callinfo'].includes(this.name)
    box.hidden=!line||embedded
    if(line&&!embedded)put(box,'<strong>'+line.who+'</strong> · '+line.text)
    this.box.querySelectorAll('[data-go^="listen:"]').forEach(el=>{
      el.classList.toggle('listening',!!line&&radio[+el.dataset.go.split(':')[1]]===line)
    })
  }
  update(){
    const s=this.app.r.s
    this.box.querySelectorAll('[data-stat]').forEach(e=>{
      const val=s[F[e.dataset.stat]]
      const text=e.dataset.format==='seconds'?Math.ceil(val/20)+'s':e.dataset.format==='tiny'?tiny(val):num(val)
      if(e.textContent!==text)e.textContent=text
    })
  }
  live(){
    if(!this.opened)return
    const r=this.app.r,s=r.s
    this.update()
    let signature=''
    if(this.name==='grow'){
      const b=this.options.branch, data=cards(r,b)
      const el=$('need-light')
      if(el)el.textContent=data.can?'Ready to discover':num(Math.max(0,data.price-s[F.LIGHT]))+' light to go'
      const progress=$('cost-bar')
      if(progress)progress.style.width=Math.min(100,s[F.LIGHT]/Math.max(1,data.price)*100)+'%'
      signature=branches.map((_,i)=>Number(cards(r,i).can)).join('')+'-'+s[F.SIZE]
    }else if(this.name==='route')signature=[0,1,2,3].map(i=>r.q('goal',i)).join('')+'-'+Math.floor(s[F.SONG]*50/Math.max(1,r.q('target')))
    else if(this.name==='care')signature=[s[F.SIZE],s[F.FEEDS],s[F.LINEAGES],s[F.BLESSING],s[F.FOOD]>=r.q('meal',this.app.ui.index)].join('-')
    else if(this.name==='visitor')signature=[s[F.VISITOR],s[F.BLESSING],s[F.FOOD]>=r.q('greeting'),s[F.FOOD]>=35].join('-')
    else if(this.name==='tide')signature=s[F.CURRENT]+'-'+(s[F.COMPASS]===0)
    else if(this.name==='school')signature=[s[F.SHOAL],Math.floor(s[F.CLOCK]/60)].join('-')
    else if(this.name==='chorus')signature=String(s[F.BLOOM])
    else if(this.name==='songbook'){
      const i=this.options.piece
      signature=[r.audition(i),r.audition(i,this.app.ui.index),s[F.PINNED]].join('-')
    }
    if(signature&&this.stamp&&this.stamp!==signature)this.render()
    this.stamp=signature
  }
  page(r,s){
    const d=s[F.DEPTH], here=chapters[d],opt=this.options,app=this.app
    if(this.name==='grow')return this.grow(r,s)
    if(this.name==='log')return this.log(r,s)
    if(this.name==='songbook')return this.songbook(r,s)
    if(this.name==='route')return this.route(r,s)
    if(this.name==='care')return this.care(r,s)
    if(this.name==='species')return this.species(r,s)
    if(this.name==='school')return this.school(r,s)
    if(this.name==='visitor')return this.visitor(r,s)
    if(this.name==='pause')return this.pause(r,s)
    if(this.name==='settings')return this.settings(r,s)
    if(this.name==='help')return this.help()
    if(this.name==='study'){
      const t=opt.species, [title,description]=species[t]
      const match=Array.from({length:s[F.SIZE]},(_,i)=>i).find(i=>r.coral(i).t===t)
      return pane((s[F.ENCYC]&(1<<t))?'Field notes':'A new voice',title,
        '<div class="specimen">'+sprite(t)+'</div>'+para(description)+
        note(r.q('species',t)?'Choose this species in Plant, or use Care to change a growing coral.':'Discover this voice in the Corals branch of Grow.'),
        sec('close','Field notes')+(match!==undefined?primary('inspect:'+match,'Visit coral '+(match+1)):
          r.q('species',t)&&s[F.SIZE]<r.q('beds')?primary('plantstudy:'+t,'Plant'):primary('branch:2','Corals')))
    }
    if(['recap','import','save','reset','conflict','lifeboat','recovered','rollback','fault'].includes(this.name))return this.harbor(r,s)
    if(this.name==='chapter') {
      const ep=radio.map((x,j)=>x.depth===d?radioLine(x,j):'').join('')
      return pane('Route fragment '+d+' / 6  ·  '+here.m+' m',here.name,
        map(d)+'<div class="letter">'+relic(d)+title(here.title)+para(here.body)+'</div>'+ep+note(here.guide),
        primary(d===6?'callinfo':'dismiss',d===6?'Hear the call':'Enter '+here.name+' '+icon('arrow',19)), 'story')
    }
    if(this.name==='callinfo'){
      return pane('Hush Harbour','A call of your own',
        '<img class="whale-art" src="../assets/art/pilgrim.webp" alt="A star-marked whale in deep blue">'+
        para('Your most played coral, a high coral and a far-reaching one will sing three phrases. Follow their gold rings. When the rings go quiet, wait for her answer.')+
        note('There’s no time limit. A wrong note only gives a hint. Your reef will wait here if you leave.')+
        radioLine(radio[8],8),
        sec('dismiss','Keep tending')+primary('startcall',icon('pulse')+(d===7?'Play again':'Play the call')),'story')
    }
    if(this.name==='ending')return pane('End of the night watch','A line left open',
      '<div class="family"><img src="../assets/art/pilgrim.webp" alt="The mother whale"><img src="../assets/art/calf.webp" alt="Her calf"></div>'+
      para(chapters[7].body)+radioLine(radio[11],11)+
      info('Corals in your chorus',s[F.SIZE])+info('Longest wave',s[F.BEST]+' voices')+info('Discoveries',r.q('ranks')+' / 96')+
      note('The family will return to visit. In Open Water, play variations, raise new lineages or simply listen.'),
      sec('credits','Credits')+primary('route','Open Water '+icon('arrow',19)),'story')
    if(this.name==='credits')return pane('Made for the quiet hours','Whalelight Chorus',
      '<div class="family"><img src="../assets/art/pilgrim.webp" alt=""><img src="../assets/art/calf.webp" alt=""></div>'+
      title('A game by NearbyCoder')+para('Design, story, programming and direction by NearbyCoder with OpenAI Codex. Built in Blood and WebAssembly.')+
      title('The night watch')+para('Mara Vale, hydrophone operator. Iona Vale, cartographer. Dulse, first conductor. And you, keeper of the reef.')+
      title('Art and sound')+para('Original illustration layers created with OpenAI ImageGen. Score, character voices and aquatic recordings generated with Sound. The music includes Bellwater, Under the Chart and Homeward.')+
      note('Fraunces and Nunito Sans are distributed under the SIL Open Font License. Code is MIT licensed. See the repository for media credits and terms.')+
      tools([link(address,'Source'),link(coffee,'Buy me a coffee')]),
      primary('dismiss',d===7?'Back to Open Water':'Return to the reef'),'story')
    if(this.name==='reward'){
      const v=(s[F.VARIANT]+3)%4
      return pane('Variation '+s[F.REPRISE]+' complete',badges[v],
        '<div class="medal">'+sprite(17,'lineage')+'</div>'+para('Your '+variations[v][0]+' study is in the log. The reef has earned 150,000 light.')+
        info('Permanent wave bonus','+'+Math.min(100,s[F.REPRISE]*5)+'%')+info('Next variation',variations[s[F.VARIANT]][0]),
        sec('dismiss','Back to the reef')+primary('route','View variations'))
    }
    if(this.name==='resources'){
      return pane('Your harvest','Light & plankton',
        card('<span class="gem">'+icon('light',38)+'</span>',wallet(),'Discover new abilities in Grow. Longer paths and well-timed notes bring more light.')+
        card('<span class="gem">'+icon('food',38)+'</span>',wallet(true),'Plant corals and feed them to grow stronger. Leave some for visitors.')+
        info('Light gathered',state('EARNED'))+info('Song at this depth',state('SONG'))+
        info('Next coral',s[F.SIZE]>=r.q('beds')?'All beds filled':cost(r.q('seed'),true))+
        note('Song measures how much of the route you have restored. It grows with every note. You never have to spend it.'),
        sec('route','Whale route')+primary('grow','Discover upgrades'))
    }
    if(this.name==='tide') {
      const active=habitats[s[F.CURRENT]]
      const lanes=habitats.map(([n,effect,col],j)=>
        btn('turn:'+j,'<span style="color:'+col+'">'+icon(j===0?'food':j===1?'light':'note')+'</span><span>'+n+
          '<small>'+effect+'</small></span>'+(j===s[F.CURRENT]?icon('check',19):''),'lane',(s[F.TIDE]<3||j===s[F.CURRENT]||s[F.COMPASS])?'disabled':'')
      ).join('')
      return pane('Three habitats','The current',
        title(active[0]+' tide')+para('The flowing habitat gives '+(s[F.TIDE]?50:25)+'% extra light. The three waters run from left to right, or top to bottom in portrait.')+
        '<div class="lanes">'+lanes+'</div>'+
        info('Tide turns in',s[F.VEIL]?'Held':state('CHANGE','seconds'))+
        (s[F.TIDE]>=3?info('Turn the tide',s[F.COMPASS]?state('COMPASS','seconds'):'Choose a habitat'):note('Discover Tide wheel in Tides to direct the current.'))+
        (s[F.TIDE]>=7?toggle('locktide','Hold this current',s[F.VEIL]):''),
        sec('zones',app.ui.zones?'Hide waters':'Show waters')+primary('branch:5','Tide upgrades'))
    }
    if(this.name==='chorus')return pane('Play in unison','Chorus',
      '<div class="medal">'+icon('chorus',60)+'</div>'+title(s[F.BLOOM]+' of 6 charges')+bar(s[F.BLOOM],6)+
      para('Each sync adds a charge.'+(s[F.VOICE]>=2?' Every third conductor beat adds another.':'')+
        ' At six, release a wave from '+(s[F.VOICE]>=3?'three corals':'two corals')+' at once.')+
      (s[F.VOICE]>=6?toggle('auto:3','Release automatically',s[F.AUTO]&8):'')+info('Releases',state('BURSTS')),
      sec('branch:7','Chorus upgrades')+primary('sing','Release',s[F.BLOOM]<6))
    if(this.name==='pitch'){
      const i=app.ui.index
      return pane('Pitch reed','Tune coral '+(i+1),para('Tune neighboring corals alike to earn 50% more light on the link. Select any note to hear it.')+
        tools(['Natural',...scale].map((note,j)=>btn('tune:'+j,note,'tab','aria-pressed="'+(s[polyp(i)+F.ATTUNE]===j)+'"')),'pitch'),
        primary('inspect:'+i,'Done'))
    }
    if(this.name==='automation'){
      return pane('Your helpers','Automation',
        para('Switch each helper on or off. Nurse fish and automatic greetings leave enough plankton for your next coral.')+
        autoNames.map((name,i)=>{
          const [b,t]=autoTypes[i]
          return r.q('automation',i)?toggle('auto:'+i,name,s[F.AUTO]&(1<<i),branches[b].items[t-1][1]):
            btn('branch:'+b,icon('lock',18)+'<span>'+name+'</span><small>'+branches[b].name+' '+roman[t-1]+'</small>','discover-link')
        }).join('')+(s[F.SPENT]?tools([sec('refund:-1',icon('undo',18)+' Reset all branches')]):''),primary('dismiss','Return to reef'))
    }
    if(this.name==='refund'){
      const amount=opt.b===-1?s[F.SPENT]:r.q('invested',opt.b)
      return pane('Free respec',opt.b<0?'Reset all branches?':'Reset '+branches[opt.b].name+'?',
        para('Return '+num(amount)+' light and close the selected abilities. You keep your route, collection, coral positions and growth.')+
        para('Corals without their species unlock become rose bells. Grafts and custom notes need their own abilities. Extra swimmers wait in their eggs until you reopen the nests.')+
        note('Undo is available right after the change.'),
        sec('close','Keep upgrades')+primary('refundnow:'+opt.b,'Return '+num(amount)+' light'))
    }
    throw Error('Unknown panel '+this.name)
  }
  grow(r,s){
    const b=this.options.branch, {step,branch,can}=cards(r,b)
    const rank=this.options.peek||Math.min(32,step)
    const [name,text]=master(branch,rank)
    const costNow=r.q('price',b,rank),gate=r.q('gate',rank),owned=rank<step,locked=gate>s[F.DEPTH]
    const ready=!owned&&!locked&&step===rank
    const controls=branches.map((x,i)=>{
      const {step:lev,can:afford,price,gate:depth}=cards(r,i)
      const status=lev>32?'Max':depth>s[F.DEPTH]?icon('lock',12)+' '+(depth===7?'Sea':'D'+(depth+1)):priceLine(tiny(price))
      const hint=Math.min(12,lev-1)+' of 12 discovered. '+(lev>32?'Mastery complete.':depth>s[F.DEPTH]?'Reach '+chapters[depth].name+'.':
        num(price)+' light.'+(afford?' Affordable.':''))
      return btn('pick:'+i,icon(svgs[i],24)+'<span>'+x.name+' <small>'+status+'</small></span>'+
        '<span hidden id="branch-hint-'+i+'">'+hint+'</span>','branch'+(afford?' afford':''),
        'style="--color:'+x.color+'" aria-pressed="'+(b===i)+'" aria-describedby="branch-hint-'+i+'"')
    }).join('')
    const pips=branch.items.map((pair,i)=>'<i class="'+(i<step-1?'known ':i===step-1?'pending ':'')+(i===rank-1?'pick':'')+'"></i>').join('')
    let picture='<span class="symbol">'+icon(branch.icon,40)+'</span>'
    if(b===2&&rank<=5)picture=sprite(rank)
    else if(b===4)picture=sprite([0,1,2,3,3,1,4,5,5,6,7,7][rank-1]??7,'animal')
    else if(b===6)picture=[1,3].includes(rank)?sprite(16,'lineage'):sprite([2,2,2,8,9,9,10,8,10,9,11,11][rank-1]??11,'animal')
    else if(b===3)picture=rank===4||rank===8||rank===12?sprite(rank-1,'lineage'):sprite((rank-1)%6)
    const visual='<div class="branch-art">'+picture+'</div>'
    const choose=[rank>step?'Learn '+master(branch,rank-1)[0]:'',locked?'Reach '+chapters[gate].name:''].filter(Boolean).join(' · ')
    const summary=owned?'<span class="mint">'+icon('check',17)+' Discovered</span> · '+priceLine(num(costNow)):choose?
      priceLine(num(costNow))+'<small class="requires">'+icon('lock',15)+' '+choose+'</small>':
      '<span class="bar"><i id="cost-bar"></i></span><small id="need-light"></small>'
    const block='<div class="ability" style="--color:'+branch.color+'">'+visual+
      '<div class="ability-copy">'+label(branch.tag+' · '+(rank>12?'Mastery '+(rank-12)+'/20':roman[rank-1]+' / XII'))+
      title(name)+para(text)+'<div class="need">'+summary+'</div></div></div>'
    const available=step>12?32:12
    const steps=stepper('peek:'+(rank===1?available:rank-1),'peek:'+(rank===available?1:rank+1),
      '<div class="ranks" aria-hidden="true">'+pips+'</div>'+
      (rank!==step&&step<=32?btn('peek:'+step,'Back to next discovery','text-link'):label(Math.min(12,step-1)+' of 12 discovered')))
    const footer=btn('refund:'+b,icon('undo',18)+' Reset branch','text-link',s[F.TALENT+b]?'':'disabled')+
      (ready?primary('buy:'+b,(rank>12?'Master':'Discover')+' '+priceLine(num(costNow)),!can):
        rank!==step&&step<=32?sec('peek:'+step,'Next discovery'):
        locked?sec('route','Whale route'):primary('dismiss','Done'))
    const tryNow=b===2&&this.options.fresh&&s[F.GARDEN]>=this.options.fresh
    const quick=tryNow?btn('plantstudy:'+this.options.fresh,icon('coral',17)+' Try '+species[this.options.fresh][0],'text-link try-now'):''
    return pane('Reef upgrades · '+r.q('ranks')+' / 96','Grow your reef',
      '<div class="wallet-row">'+wallet()+quick+btn('automation',icon('gear',16)+' Automation','text-link')+'</div>'+
      '<div class="branches">'+controls+'</div>'+block+steps,
      footer,'wide')
  }
  route(r,s){
    const d=s[F.DEPTH], here=chapters[d],open=d===7
    const center=d===6?primary('callinfo',icon('pulse')+' Prepare the call'):
      (r.q('ready')?primary('dive',open?'Claim variation '+icon('star',18):'Dive to '+chapters[d+1].name+icon('arrow',18)):primary('dismiss','Return to reef'))
    let content=map(d)
    const q=r.q('ranks'),goal=r.q('study'),song=r.q('target')
    const objectives=[
      [['Hatch your first conductor','pulse'],['Plant two corals','plant']],
      [['Link 4 corals in one wave · best '+s[F.BEST],s[F.RELAY]<2?'branch:1':'move'],['Hatch a second conductor','school']],
      [['Raise 2 corals to growth 3 · '+r.q('mature')+' mature','care'],['Grow 2 species or hatch 3 conductors','branch:2']],
      [['Plant in all three habitats · '+r.q('habitats')+' / 3','tide'],['Welcome a guest','visitor']],
      [['Release Chorus once',s[F.VOICE]?'chorus':'branch:7'],['Create a hybrid, hatch 5 conductors or link 8 corals','care']],
      [['Plant at least 5 corals','plant'],['Raise 3 corals to growth 3 · '+r.q('mature')+' mature','care']],
      [],
      [[variations[s[F.VARIANT]][1],'variationhelp'],['Welcome a new visitor','visitor']]
    ][d]
    const row=([goalName,command],j)=>{
      const done=!!r.q('goal',j)
      return btn('objective:'+command,icon(done?'check':'pin',19)+'<span>'+goalName+'</span>'+(!done?icon('next',16):''),'goal-row'+(done?' done':''))
    }
    if(open){
      const vid=s[F.VARIANT], v=variations[vid]
      const stats=[s[F.BURSTS]-s[F.HISTORY+4],s[F.SYNCS]-s[F.HISTORY+1],s[F.CROSSINGS]-s[F.HISTORY+2],s[F.SHIFTS]-s[F.HISTORY+3]]
      objectives[0][0]+=' · '+num(stats[vid])+' / '+[3,12,8,30][vid]
      content+=title('Variation '+(s[F.REPRISE]+1))+tabset(variations.map(item=>item[0]),vid,'variant')+
        para(v[2]) +note('Finish a study to earn 150,000 light and +5% wave power up to +100%. Switching studies keeps your progress.')
    } else content+=title(here.title)+para(here.guide)
    if(d!==6){
      content+='<div class="targets">'+info('Song restored',state('SONG')+' / '+num(song))+bar(s[F.SONG],song)+
        (open?'':row([goal===1?'Discover your first upgrade':'Discover '+goal+' upgrades · '+q+' known','grow'],1))+
        objectives.map((o,j)=>row(o,j+2)).join('')+'</div>'
      if(d>=1)content+=this.songLink(r)
      if(!open)content+=note('Song grows with every pulse. Following the whale keeps the reef and grants a gift of light.')
    }
    if(open)content+=tools([sec('callinfo',icon('whale')+' Call again'),sec('ending','Read ending')])
    return pane(open?'The living aquarium':'Whale route · '+here.m+' m',here.name,content,
      sec('recordings','Recordings')+center,'story')
  }
  songLink(r){
    const i=nextPiece(r),song=r.q('pieceSong',i)
    const detail=r.s[F.PLAYS+i]?'Revisit a piece':pieces[i].title+' · +'+num(song)+' song'
    return btn('songbook',icon('note',25)+'<span>Songbook · '+finished(r)+' / 12<small>'+detail+'</small></span>'+icon('next',18),'song-link')
  }
  songbook(r,s){
    const i=this.options.piece, item=pieces[i],depth=r.q('pieceDepth',i)
    const pinned=s[F.PINNED]===i+1,done=s[F.PLAYS+i],locked=depth>s[F.DEPTH]
    const next=(i+1)%pieces.length,prev=(i-1+pieces.length)%pieces.length
    const starts=r.audition(i),index=this.app.ui.index
    const which=starts&&!(starts&1<<index)?firstVoice(starts):index
    const mask=r.audition(i,which)
    const marks=item.checks.map((text,j)=>{
      const hit=mask&1<<j
      return '<div class="mark'+(hit?' achieved':'')+'">'+icon(hit?'check':'pin',18)+text+'</div>'
    }).join('')
    const song=r.q('pieceSong',i)
    const line=locked?'Open at '+chapters[depth].name:starts?'Ready from coral '+(which+1):'Preview from coral '+(which+1)
    const roll=pieces.map((_,n)=>'<i class="'+(i===n?'pick ':'')+(s[F.PLAYS+n]?'known':'')+'"></i>').join('')
    return pane('Songbook · '+finished(r)+' / 12 played',item.title,
      stepper('piece:'+prev,'piece:'+next,'<div class="music-art">'+sprite(item.art)+'</div><div class="ranks">'+roll+'</div>')+
      '<div class="music-task">'+label(line)+marks+'</div>'+para(item.tip)+
      (done?info('Performances',num(done)):info('First performance',num(song)+' song + '+cost(4*song)))+
      note('Pin a piece, arrange the reef, then play a single wave that checks all three lines. Stars mark the possible starting voices. There’s no time limit.'),
      (pinned?sec('pin:0','Unpin'):sec('close','Back'))+(locked?sec('route','Whale route'):
        primary('pin:'+(i+1),icon('note',18)+(pinned?'Return to reef':'Pin piece'))),'story')
  }
  care(r,s){
    if(!s[F.SIZE])return pane('The nursery','Coral care',para('Plant your first bell to hear the reef.'),primary('dismiss','Return'))
    const idx=Math.max(0,Math.min(this.app.ui.index,s[F.SIZE]-1)), a=r.coral(idx)
    const mate=a.mate-1,p=species[a.t], hybrid=mate>=0
    const left=(idx+s[F.SIZE]-1)%s[F.SIZE],right=(idx+1)%s[F.SIZE]
    const heading=hybrid?lineageNames[nameOfPair(a.t,mate)]:p[0]
    const visual='<div class="specimen">'+blossom(a)+'</div>'
    const amount=r.q('meal',idx)
    return pane('Coral '+(idx+1)+' / '+s[F.SIZE]+' · '+habitats[r.q('habitat',idx)][0],heading,
      stepper('inspect:'+left,'inspect:'+right,visual)+
      (hybrid?label(p[0]+' + '+species[mate][0]):'')+para(p[1])+(hybrid?para(species[mate][1]):'')+
      info('Growth',a.level+' / '+Math.max(r.q('growth'),a.level))+
      info('Reach',r.q('reach',idx)+' · '+r.route(a).nodes.length+' linked')+
      info('Voice',scale[r.q('note',idx)]+' · '+num(s[polyp(idx)+F.PLAYED])+' notes')+
      tools([sec('change',icon('coral',17)+' Species'),sec('relocate',icon('move',17)+' Move'),
        sec(s[F.NEST]<4?'branch:3':'graft',icon(s[F.NEST]<4?'lock':'leaf',16)+' Graft',s[F.NEST]>=4&&a.level<3),
        sec(s[F.VOICE]<4?'branch:7':'pitch',icon(s[F.VOICE]<4?'lock':'note',16)+' Pitch')])+
      note(a.level<3?'Growth 3 opens grafting. Each meal boosts future notes.':s[F.NEST]<4?'Discover Grafting in Nursery to combine two species.':'Graft to add a second behavior. Switching the main species removes a graft.'),
      wallet(true)+(amount?primary('feed:'+idx,'Feed '+cost(amount,true),amount>s[F.FOOD]):s[F.NEST]<11?sec('branch:3','Nursery upgrades'):primary('dismiss','Fully grown')))
  }
  species(r,s){
    const graft=this.options.graft,place=this.options.place,i=this.app.ui.index
    const type=place?this.app.ui.aim?.t:r.coral(i).t
    const selected=graft?r.coral(i).mate-1:type
    const list=species.map(([name,description],j)=>{
      if(graft && j===type)return ''
      const open=r.q('species',j)
      const pair=graft?nameOfPair(type,j):-1
      const drawing=open&&graft?sprite(pair,'lineage'):sprite(j)
      const headline=open&&graft?lineageNames[pair]+' · '+name:name
      return btn(open?'species:'+j:'branch:2',drawing+'<span><strong>'+headline+'</strong><small>'+
        (open?description:'Discover in Corals · '+roman[j-1])+'</small></span>'+icon(!open?'lock':j===selected?'check':'next',19),
        'creature-row'+(j===selected?' selected':'')+(!open?' faded':''))
    }).join('')
    return pane(graft?'Hybrid lineage':place?'Plant a colony':'Keep position and growth',graft?'Choose a partner':'Choose a coral',
      (!graft?note('Each species changes the path or timing of a wave. Replant freely in Care.'):'')+list,
      (graft&&selected>=0?sec('species:-1','Remove graft'):'')+sec('branch:2','Unlock species'))
  }
  school(r,s){
    const size=s[F.SHOAL], next=r.q('egg'),beds=r.q('nests')
    if(size===0)return pane('The nursery','A little egg',
      card(sprite(15,'lineage'),'Waiting for a duet','Play your first bell. Tap again when the two rings meet, or turn on Relaxed timing in Settings.'),
      primary('dismiss','Back to the reef'))
    const n=Math.min(this.fish,size-1)
    this.fish=n
    const f=fin(n),mode=s[f+F.TRACK],host=s[f+F.HOST]
    const [name,kind,text]=companions[n]
    const photo=sprite(n,'animal')
    const open=s[F.DRIFT]
    const nav=stepper('singer:'+((n+size-1)%size),'singer:'+((n+1)%size),'<div class="specimen">'+photo+'</div>')
    const route=tools([btn('assign:0','Roam','tab','aria-pressed="'+(mode===0)+'"'),
      btn(open>=2?'assign:1':'branch:4',(open>=2?'':icon('lock',16))+' Anchor','tab','aria-pressed="'+(mode===1)+'"'),
      btn(open>=6?'assign:2':'branch:4',(open>=6?'':icon('lock',16))+' Follow','tab','aria-pressed="'+(mode===2)+'"')])
    let content=nav+label(kind)+para(text)+info('Playing from',species[r.coral(host).t][0]+' '+(host+1))+
      info('Plays every',(r.q('period',n)/20)+' s')+info('Journeys',num(s[f+F.JOURNEYS]))+route
    if(this.options.anchor){
      content+=note('Choose a place to stay.')+tools(Array.from({length:s[F.SIZE]},(_,j)=>btn('anchor:'+j,blossom(r.coral(j))+(j+1),'anchor')))
    } else if(size<beds)content+='<div class="waiting">'+sprite(15,'lineage')+title(companions[size][0]+'’s egg')+'</div>'+bar(s[F.EGG],next)+
      note(num(s[F.EGG])+' / '+num(next)+' warmth. A sync gives 4, a conductor beat gives 1.')
    else content+=note(size===8?'The whole school is here.':'The nests are full. Open more in School. Warmth carries over.')
    return pane('School · '+(n+1)+' / '+size,name,content,sec('branch:4','School upgrades')+primary('dismiss','Done'))
  }
  visitor(r,s) {
    const id=s[F.VISITOR],blessing=s[F.BLESSING]
    let content=note('Visitors come back, so you can always wait for another chance.')
    if(id) {
      const [name,img,kind,power]=guests[id-1]
      content=card(sprite(img,'animal'),name,power,kind)+info('Stays for',state('INVITE','seconds'))+info('Your plankton',wallet(true))+content
    }else{
      if(blessing) {
        const [name,img,kind,power]=guests[blessing-1]
        content=card(sprite(img,'animal'),name,s[F.FRIEND]>=12?'All five blessings are active.':power,kind)+info('Blessing left',state('BLESS_TIME','seconds'))+content
      }
      content+=r.q('visiting')?info('Next visitor in',state('WAIT','seconds')):para('Guests arrive at the Ribbon Shelf. Discover Moon pier to invite them sooner.')
    }
    return pane('Visitor book · '+num(s[F.GUESTS])+' welcomes',id?'A guest in the reef':'At the moon pier',content,
      sec('branch:6','Guest upgrades')+(id?primary('greet','Welcome '+cost(r.q('greeting'),true),s[F.FOOD]<r.q('greeting')):
        s[F.FRIEND]>=8?primary('invite','Call '+cost(35,true),s[F.FOOD]<35):primary('dismiss','Return')))
  }
  log(r,s){
    const tab=this.logIndex
    let content=tabset(['Field notes','Tapes','Lineages','Records'],tab,'logtab')
    if(tab===0){
      if(s[F.DEPTH]>=1)content+=this.songLink(r)
      const seen=species.filter((_,i)=>s[F.ENCYC]&(1<<i)).length
      content+=title('Corals · '+seen+' / 6')+'<div class="gallery corals">'+species.map(([name,desc],i)=>{
        const open=s[F.ENCYC]&(1<<i)
        return btn('study:'+i,sprite(i)+'<span>'+name+'</span>'+(open?'':icon('lock',14)),'entry'+(open?'':' faded'))
      }).join('')+'</div>'
      content+=title('School · '+s[F.SHOAL]+' / 8')+'<div class="gallery">'+companions.map(([name],i)=>
        btn(i<s[F.SHOAL]?'singer:'+i:'branch:4',sprite(i,'animal')+'<span>'+name+'</span>','entry'+(i<s[F.SHOAL]?'':' faded'))
      ).join('')+'</div>'
      content+=title('Visitors')+guests.map(([name,image,kind,power],i)=>{
        const known=s[F.GUEST_LOG]&(1<<i)
        return card(sprite(image,'animal'),known?name:'Unknown '+kind.toLowerCase(),known?power:'Welcome this guest to learn its blessing.')
      }).join('')
      if(s[F.DEPTH]===7)content+=card(icon('whale',45),'The travellers','A great whale and her calf. Now they know your reef by heart.')
    } else if(tab===1) {
      content+=note('Recordings and route fragments unfold with your dive. Select a line to play it back.')
      for(let d=s[F.DEPTH];d>=0;d--){
        const c=chapters[d]
        content+='<section class="leaf"><div class="letter">'+relic(d)+label((d===7?'Surface':c.m+' m')+' · '+c.name)+title(c.title)+para(c.body)+'</div>'+
          radio.map((line,i)=>line.depth===d&&(i!==1||s[F.SHOAL])?radioLine(line,i):'').join('')+'</section>'
      }
    } else if(tab===2){
      content+=title(r.q('hybrids')+' of 15 crosses')+note('Discover Grafting in Nursery and raise a coral to growth 3. In Care, select a different partner. You keep the record even after changing species.')
      for(let i=0;i<6;i++)for(let j=i+1;j<6;j++){
        const k=nameOfPair(i,j),known=!!(s[F.LINEAGES]&(1<<k))
        content+='<div class="cross '+(known?'':'faded')+'">'+(known?sprite(k,'lineage'):sprite(i)+sprite(j))+'<span><strong>'+(known?lineageNames[k]:'Unrecorded')+'</strong><small>'+species[i][0]+' × '+species[j][0]+'</small></span>'+icon(known?'check':'lock',17)+'</div>'
      }
    }else{
      content+=this.songLink(r)+title('Reef records')+[
        ['Named discoveries',r.q('ranks')+' / 96'],['Light collected',state('EARNED')],['Coral taps',state('TAPS')],
        ['Syncs',state('SYNCS')],['Perfect beats',state('PERFECTS')],['Longest streak',state('BEST_STREAK')],
        ['Longest chain',state('BEST')],['Links played',state('LINKS')],['Three-water waves',state('CROSSINGS')],
        ['Migrations',state('SHIFTS')],['Clam echoes',state('ECHOES')],['Drift stars caught',state('PEARLS')],
        ['Visits welcomed',state('GUESTS')],['Meals served',state('FEEDS')],['Choruses released',state('BURSTS')],
        ['Family calls',state('RUN')],['Variations completed',state('REPRISE')]
      ].map(([key,val])=>info(key,val)).join('')+title('Open Water studies')+badges.map((name,i)=>info(name,(s[F.BADGES]&(1<<i))?icon('check',20):icon('lock',18))).join('')
    }
    return pane('Station archives','The logbook',content,sec('route','Whale route')+sec('visitor','Visitors'),'wide')
  }
  pause(r,s) {
    const options=[['settings','gear','Settings'],['help','info','How to play'],['save','save','Your saves'],['automation','tide','Automation'],['zen','eye','Aquarium view'],['undo','undo','Undo last edit'],['credits','star','Credits']]
      .filter(([key])=>!(s[F.CALL_READY]&&['automation','zen','undo'].includes(key)))
    return pane('Whalelight Chorus','Paused',
      '<div class="menu-grid">'+options.map(([cmd,symbol,name])=>btn(cmd,icon(symbol,21)+name,'menu-item',cmd==='undo'&&!this.app.history.length?'disabled':'')).join('')+
      '<a class="menu-item" href="../">'+icon('home',21)+'Home</a></div>'+
      note(this.app.store.dry?'Storage is unavailable. Export before leaving.':'Saved on this device. Undo rewinds your reef to just before the last edit, including earnings since then.'),
      primary('dismiss',icon('play',18)+' Resume'))
  }
  settings(r,s) {
    const p=this.app.settings
    const slider=(key,name)=>'<label class="slider"><span>'+name+'</span><input type="range" data-volume="'+key+'" min="0" max="100" step="1" value="'+p[key]+'"><output>'+p[key]+'%</output></label>'
    return pane('Make it yours','Settings',
      toggle('relax','Relaxed timing',s[F.RELAX],'Any second tap after the ring refills counts as a sync.')+
      toggle('pref:hold','Hold to pulse',p.hold,'Keep a finger, Space or the A button down to play on the beat.')+
      toggle('pref:help','Show playing tips',p.help)+
      title('Sound')+toggle('pref:mute','Mute all sound',p.mute)+slider('music','Music')+slider('effects','Effects')+slider('speech','Speech')+
      toggle('pref:captions','Voice captions',p.captions)+
      title('Display')+toggle('pref:still','Reduced motion',p.still)+toggle('pref:dim','Reduce flashes',p.dim)+
      toggle('pref:contrast','Higher contrast',p.contrast)+toggle('pref:numbers','Show floating rewards',p.numbers)+
      label('Drawing quality')+tabset(['Light','Balanced','Fine'],p.quality,'quality')+
      note('Light uses fewer particles and less battery. Visual timing cues stay available at every setting.'),
      primary('dismiss','Done'))
  }
  help(){
    const k=this.options.tab||0
    const body=[
      title('A bell and an answer')+para('Plant the glowing coral. Tap it once, then tap again as the outer ring meets the inner one. Sync two taps to hatch Dulse. After that, each sync and automatic beat warms more eggs.')+
      title('Read the water')+para('The gold rim means a sync is ready. A perfect hit lands within a fifth of a second of the beat. Turn on Relaxed timing or Hold to pulse for a gentler rhythm. Missing costs no resources.')+
      title('Follow the whale')+para('Every note adds song to the current depth. Select the depth name for your next goals. Complete them and follow the whale. You take the whole reef with you.'),
      title('Plant & arrange')+para('Plant opens a preview. Choose a species, pick a spot and press Place. Dotted arrows are the next wave. Each coral connects to the closest fresh neighbor in range. Fans wait, prisms split and shells reach swimmers.')+
      para('Drag or select Move, choose a coral and tap its new home. Tap a second coral to swap positions. Use Care to feed it or change species. Reposition and replant for free.')+
      title('Grow & collect')+para('Light buys discoveries in Grow. Plankton pays for plants, meals and visiting friends. Catch drift stars with a tap. In Grow, use the arrows to look ahead or reset a branch for a full refund. Select Automation to manage your helpers.')+
      para('Select a swimmer’s portrait to manage your school. Use the wave symbol to see habitat bonuses. In portrait the meadow is at the top, in landscape at the left.'),
      title('Mouse or touch')+para('All actions have a button. Tap a flower to play it. Drag to move, or use Move and tap the destination. Tap empty water for a planting preview. Tap the star or visitor to collect a reward.')+
      title('Keyboard')+info('Choose coral or spot','Arrows')+info('Smaller moves','Shift + arrows')+info('Use current tool','Space / Enter')+info('Pulse, Plant, Move, Care','1 – 4')+
      info('Grow, Log, Songbook','5, 6, N')+info('Chorus, school, route','C, S, Q')+info('Visitor, drift star','V, B')+info('Mute, aquarium','U, A')+info('Undo, help','Z, H')+
      info('Focus a control','Tab / Shift + Tab')+info('Pause or return','Esc')+
      title('Standard controller')+info('Move focus or cursor','D-pad / left stick')+info('Confirm, go back','A, B')+info('Focus every control','LB / RB')+info('Cycle tools, fine move','RT, hold LT')+
      info('Chorus or suggest a spot','X')+info('Grow, log, pause','Y, View, Menu')+
      note('If your browser requires a gesture for sound, press a key or tap the speaker control. The whole game also works silently.')
    ][k]
    return pane('Field manual','How to play',tabset(['First notes','Tending','Controls'],k,'helpTab')+body,
      sec('settings','Settings')+primary('dismiss','Return to reef'))
  }
  harbor(r,s) {
    const a=this.app, opt=this.options, boat=a.store.rollback()
    const profile=x=>info('Reef',chapters[x.reef.s[F.DEPTH]].name)+info('Corals',x.reef.s[F.SIZE])+info('Discoveries',x.reef.q('ranks'))+info('Saved',date(x.at))
    if(this.name==='recap')return pane('While you were away','Welcome back',
      card(sprite(0,'animal'),'Your school kept playing','You were away for '+duration(opt.away)+'. Your reef gathered for '+duration(opt.seconds)+'.')+
      info('Light gathered',cost(opt.light))+info('Plankton gathered',cost(opt.food,true))+
      info('Time cap',duration(r.q('cap')))+note('Your school and coral growth set the rate. No resources were spent and the story waited for you.'),primary('dismiss','Return to reef'))
    if(this.name==='recovered')return pane('Save check',opt.bad?'Save unreadable':'Backup restored',
      para(opt.bad?'The local reef did not pass validation. You can import a previously exported save or begin again.':'The newest save was damaged. The last healthy copy has been restored.')+note('All saves stay in this browser unless you export them.'),
      sec('importfile','Import file')+primary('dismiss',opt.bad?'New reef':'Continue'))
    if(this.name==='import')return pane('Validated file','Open this reef?',
      profile(a.incoming)+para('Your current reef will be set aside in the recovery slot. The import starts at the saved moment.'),
      sec('close','Cancel')+primary('confirmimport','Import reef'))
    if(this.name==='lifeboat')return pane('Recovery slot','Restore this reef?',
      (boat?profile(boat):'')+para('Your current reef takes its place in the recovery slot. You can swap back.'),sec('close','Cancel')+primary('recover','Restore reef'))
    if(this.name==='reset')return pane('A new night watch','Start a new reef?',
      para('Your current reef will be kept in the recovery slot. This replaces its previous contents. Display and sound settings stay the same.')+
      (a.store.dry?note('Local storage is unavailable. Export first to keep a permanent copy.'):'')+tools([sec('export',icon('save')+' Export this reef')]),
      sec('close','Cancel')+btn('confirmreset','Start over','warn'))
    if(this.name==='conflict')return pane('Another tab is active','Which reef to keep?',
      para('A different tab saved progress. This tab is paused to protect both copies.')+
      note('Export this reef to keep a file before deciding. Loading the latest opens the other tab’s save.')+tools([sec('export','Export this reef')]),
      btn('takeover','Keep this tab','warn')+primary('reload','Load latest'))
    if(this.name==='fault')return pane('The water is still','The reef paused',
      para('The game could not continue. Reload the last healthy save. You can also export a local copy before reloading.'),sec('export','Export')+primary('reload','Reload'))
    return pane('On this device','Your saves',
      para(a.store.dry?'Local storage is unavailable. Export your reef to keep it after you leave.':'The reef saves in this browser every few seconds and whenever you leave. Export a copy to transfer your journey or keep a backup.')+
      tools([sec('export',icon('save',19)+' Export'),sec('importfile',icon('upload',19)+' Import')])+
      title('While away')+info('Time cap',duration(r.q('cap')))+info('Light per minute',cost(r.q('nightLight')))+info('Plankton per minute',cost(r.q('nightFood'),true))+
      note('Hatch a swimmer to gather while away. More swimmers and higher growth raise your rate. No spending or story steps occur here.')+
      title('Recovery')+(boat?tools([sec('lifeboat','Restore '+chapters[boat.reef.s[F.DEPTH]].name)]):note('Restarting or importing keeps one previous reef in a separate recovery slot.'))+
      tools([btn('reset','Start a new reef','warn')]),
      primary('dismiss','Return to reef'))
  }
  // Keep the selected discovery, school member and log tab intact when
  // returning from a child view. A deliberate route change starts fresh.
  child(name,opt={}){
    this.app.open(name,{...opt,back:{name:this.name,options:this.options}})
  }
  action(name,a,b,one,el){
    const app=this.app,{r,ui}=app,s=r.s,opt=this.options
    const redraw=()=>this.render()
    const target=(index=ui.index)=>{ui.index=index;app.open('care')}
    switch(name){
      case 'dismiss':app.close();break
      case 'close':app.back();break
      case 'pref':
        app.setSettings(one,!app.settings[one])
        if(one==='captions')app.caption(app.settings.captions?app.sound.line:null)
        redraw();break
      case 'quality':app.setSettings('quality',a);redraw();break
      case 'relax':app.act('relax',1-s[F.RELAX]);redraw();break
      case 'auto':app.act('auto',a);redraw();break
      case 'helpTab':opt.tab=a;this.render();this.box.querySelector('.scroll').scrollTop=0;break
      case 'locktide':app.act('hold');redraw();break
      case 'turn':app.act('tide',a);redraw();break
      case 'zones':ui.zones=!ui.zones;app.close();break
      case 'sing':if(app.act('chorus'))app.close();break
      case 'greet':if(app.act('greet')){app.close();app.notify('Your visitor left a blessing.',true)}break
      case 'invite':app.act('invite');redraw();break
      case 'pick':this.lastBranch=opt.branch=a;opt.peek=0;redraw();break
      case 'peek':
        opt.peek=a
        redraw()
        if(app.ui.keyboard)shiftFocus(this.box.querySelector('.stepper .round:'+(el?.getAttribute('aria-label')==='Previous'?'first':'last')+'-child'))
        break
      case 'buy':{
        const level=cards(r,a).step
        if(app.act('buy',a)){
          const text=master(branches[a],level)[0]+' discovered'
          this.lastBranch=a;opt.peek=0
          if(a===2&&level<=5)app.lastPlant=opt.fresh=level
          this.render()
          this.flash(text)
          this.box.querySelector('.ability')?.scrollIntoView({block:'nearest'})
          if(ui.keyboard)shiftFocus(this.box.querySelector('footer .primary:not(:disabled)')||this.box.querySelector('.branch[aria-pressed="true"]'))
        }
        break
      }
      case 'refund':this.child('refund',{b:a});break
      case 'refundnow':
        if(app.act('refund',a)){
          app.close()
          app.tool('pulse')
          app.notify('Light returned. Undo will restore your upgrades.',true)
        }
        break
      case 'species':
        if(opt.place){
          if(ui.aim){ui.aim.t=a;ui.anchored=true;ui.revision++}
          app.close()
        }else{
          app.act(opt.graft?'graft':'change',ui.index,a)
          target()
        }
        break
      case 'pitch':this.child('pitch');break
      case 'tune':if(app.act('pitch',ui.index,a))app.sound.note(r.q('note',ui.index),0,1,0,r.coral(ui.index).t);redraw();break
      case 'singer':
        this.fish=a
        if(this.name==='school'){opt.anchor=false;redraw()}
        else this.child('school')
        break
      case 'assign':
        opt.anchor=a===1?!opt.anchor:false
        if(!opt.anchor&&a!==1)app.act('assign',this.fish,a,ui.index)
        redraw()
        if(opt.anchor)shiftFocus(this.box.querySelector('.anchor'))
        break
      case 'anchor':app.act('assign',this.fish,1,a);opt.anchor=false;redraw();break
      case 'inspect':target(a);break
      case 'change':case 'graft':this.child('species',{graft:name==='graft'});break
      case 'relocate':app.tool('move');app.pickMove(ui.index);break
      case 'feed':if(app.act('feed',a)){redraw();this.flash('Growth '+r.coral(a).level+' · '+species[r.coral(a).t][0])}break
      case 'objective':
        if(one==='variationhelp'){
          app.action(['chorus','pulse','tide','school'][s[F.VARIANT]])
        }else if(one==='care'&&s[F.SIZE])target()
        else app.action(one+(Number.isNaN(b)?'':':'+b))
        break
      case 'variant':app.act('variation',a);redraw();break
      case 'recordings':this.logIndex=1;app.open('log');break
      case 'songbook':this.child('songbook');break
      case 'piece':opt.piece=a;redraw();this.box.querySelector('.scroll').scrollTop=0
        if(ui.keyboard)shiftFocus(this.box.querySelector('.stepper .round:'+(el?.getAttribute('aria-label')==='Previous'?'first':'last')+'-child'))
        break
      case 'pin':{
        if(!app.act('pin',a))break
        const n=a?firstVoice(r.audition(a-1)):-1
        if(n>=0)ui.index=n
        app.tool('pulse')
        break
      }
      case 'logtab':this.logIndex=a;redraw();this.box.querySelector('.scroll').scrollTop=0;break
      case 'study':this.child('study',{species:a});break
      case 'plantstudy':
        app.lastPlant=a
        if(s[F.SIZE]<r.q('beds'))app.tool('plant')
        else app.open('species')
        break
      case 'listen':app.sound.line===radio[a]?app.sound.skip():app.sound.say([a],true);break
      case 'confirmimport':if(app.incoming){app.exchange(app.incoming);app.incoming=null;app.notify('Reef imported.')}break
      case 'recover':{
        const boat=app.store.rollback()
        if(boat){app.exchange(boat);app.notify('Reef restored.')}
        else this.message('The recovery copy is unavailable.',true)
        break
      }
      case 'confirmreset':app.exchange({reef:new Reef(app.module)});break
      case 'undo':app.close();app.undo();break
      case 'lifeboat':case 'reset':case 'help':case 'settings':case 'save':case 'credits':
      case 'automation':case 'ending':this.child(name);break
      default:return false
    }
    return true
  }
  flash(text){
    this.box.querySelector('.receipt')?.remove()
    const toast=document.createElement('div')
    toast.className='receipt'
    toast.textContent=text
    toast.setAttribute('role','status')
    this.box.querySelector('header').append(toast)
    setTimeout(()=>toast.remove(),1900)
  }
}
