// Iona's chart is engraved once. Navigation and the extent of the inked
// track are derived from the reached chapters on every visit.
import {chapters} from './story.js'
import {sprite,icon} from '../assets/icons.js'
const places=[[34,58],[109,82],[176,40],[237,64],[302,93],[376,49],[443,69]]
const legs=['M34 58','C67 45 68 101 109 82','C155 64 131 36 176 40','C215 44 193 71 237 64',
  'C271 58 261 97 302 93','C343 89 330 43 376 49','C401 52 397 92 443 69']
const grid=Array.from({length:20},(_,j)=>'M'+(j*26-22)+' 0l15 128').join('')+
  Array.from({length:6},(_,j)=>'M0 '+(j*26+29)+'l480 -38').join('')
const isles=[
  'M-16 -14H138C132 3 109 4 105 13S72 10 67 23 42 19 36 30 23 27 -16 44Z',
  'M166 140C153 121 172 118 163 107S173 91 181 88 202 89 211 108 238 115 242 140Z',
  'M232 -11C240 7 254 12 268 10S290 34 306 31 328 13 360 10 370 -9 374 -11Z',
  'M338 144C338 116 368 130 367 114S391 108 397 99 427 114 455 97 469 112 500 101V144Z',
  'M420 -17C429 0 435 14 446 11S455 31 480 29L504 -11Z'
]
const contour=(d,x,y)=>[1.4,1.25,1.12,1,.89].map((k,i)=>
  '<path transform="translate('+x+' '+y+') scale('+k+') translate('+(-x)+' '+(-y)+')" d="'+d+'" fill="'+(i>=3?'#347b89':'none')+'" stroke="#98d8c3" stroke-width="'+(i===3?1.5:.8)+'" opacity="'+(i>=3?.64:.35)+'"/>').join('')
const terrain=isles.map((d,i)=>contour(d,[4,192,288,429,475][i],[0,130,0,130,0][i])).join('')
const rose='<g transform="translate(42 107) rotate(12)" stroke="#fedb92" opacity=".76" fill="none">'+
  '<circle r="11"/><circle r="15" stroke-dasharray="1 3"/><path d="M0 -20L3 -3 18 0 3 3 0 19 -3 3 -18 0 -3 -3Z" fill="#ffd886" fill-opacity=".5"/></g>'
export function map(depth){
  const reached=Math.min(depth,6)
  const pins=places.map(([x,y],i)=>{
    const active=i===reached,done=i<reached||depth===7
    const mark=done?icon('check',16):i+1
    return '<i class="'+(done?'inked':active?'active':'')+'" style="left:'+x/4.8+'%;top:'+y/1.28+'%">'+mark+'</i>'
  }).join('')
  const last=places[reached]
  const chart='<svg class="track" viewBox="0 0 480 128" preserveAspectRatio="none" fill="none" aria-hidden="true">'+
    '<path d="'+grid+'" stroke="#fdcf91" stroke-opacity=".2" stroke-width=".66"/>'+terrain+rose+
    '<path stroke="#c3dfef" stroke-opacity=".75" stroke-width="2" stroke-dasharray="2 6" stroke-linecap="round" d="'+legs.join(' ')+'"/>'+
    '<path stroke="#ffd396" stroke-width="2.5" d="'+legs.slice(0,reached+1).join(' ')+'"/>'+
    '<circle stroke="#fddf92" stroke-opacity=".7" stroke-dasharray="2 4" r="23" cx="'+last[0]+'" cy="'+last[1]+'"/></svg>'
  return '<div class="chart" role="img" aria-label="Route explored through '+chapters[reached].name+'. '+reached+' of six fragments recovered.">'+chart+pins+'</div>'
}
export const keepsakes=['A cup with a blue rim','The torn chart','The spare recorder','Iona’s headphones','The night ferry','Two spoons']
export function relic(depth){
  if(depth<1||depth>6)return ''
  return '<span class="memory" role="img" aria-label="'+keepsakes[depth-1]+'">'+sprite(depth-1,'relic')+'</span>'
}
