import {F} from './core.js'

// Three checkmarks correspond to the bits of the Blood judge's result.
// Only the simulation chooses eligible voices and awards performances.
export const pieces=[
  ['Across the sill',0,['Link at least 3 corals','Visit 2 or more habitats','Finish outside the starting habitat'],
    'Line up three bells across a habitat boundary. Move shows the boundaries and arrows. Play from one end.'],
  ['Held breath',1,['Start with a sun fan','Include a rose bell','Link at least 4 corals'],
    'Discover Stepping stones in Paths. Use Care to change the coral at one end into a fan.'],
  ['Three sparks',2,['Start with a sea prism','Send at least two arms from it','Reach all three habitats'],
    'Put the prism in Lanterns between two neighbors. Stretch a path to each outer habitat.'],
  ['Sea glass',3,['Include an echo clam','Connect two matching notes','Link at least 4 corals'],
    'Pitch reed in Chorus lets you tune voices in Care. Give the clam and its nearest neighbor the same pitch.'],
  ['The mooring',5,['Send a shell’s wave to a conductor','Visit 2 occupied corals','Link at least 5 corals'],
    'With Home stone, anchor Dulse and Kite to different corals in School. Place a wander shell near one of them.'],
  ['Quiet garden',0,['Include at least 3 hybrids','Make 3 links shorter than 170','Link at least 5 corals'],
    'Gather five neighbors close together. In Care, feed three corals to growth 3 and graft a second species.'],
  ['Two shores',4,['Start with ribbon kelp','Cross a habitat boundary 3 times','Link at least 6 corals'],
    'Line up kelp on alternating sides of a boundary. Kelp reaches across even when another plant is closer.'],
  ['The round',5,['Include 4 primary species','Link at least 7 corals','Finish in range of the first coral'],
    'Bend your path into a circle. Kelp at the end can give the reach needed to close the gap.'],
  ['Long division',2,['Make a link longer than 260','Visit all three habitats','Link at least 10 corals'],
    'Discover Long memory in Paths. Send a wander shell to a faraway swimmer, or leave a gap for kelp.'],
  ['One clear voice',3,['Play the starting pitch on 4 corals','Include 4 primary species','Link at least 8 corals'],
    'Give four neighboring voices one pitch in Care, then follow their path through the garden.'],
  ['Seven sisters',1,['Send a wave through 7 hybrids','Include 5 primary species','Visit all three habitats'],
    'Wild garden will graft your mature corals. A few well-placed prisms can spread a wave across the reef.'],
  ['Tide atlas',4,['Link all 18 corals','Include all 6 primary species','Visit at least 5 occupied corals'],
    'Anchor five conductors on separate corals. Use Long memory, a prism and kelp to fill gaps in the path.']
].map(([title,art,checks,tip])=>({title,art,checks,tip}))

export const finished=r=>pieces.filter((_,i)=>r.s[F.PLAYS+i]).length
export function nextPiece(r){
  if(r.s[F.PINNED])return r.s[F.PINNED]-1
  const open=pieces.map((_,i)=>i).filter(i=>r.q('pieceDepth',i)<=r.s[F.DEPTH])
  return open.find(i=>!r.s[F.PLAYS+i])??open.at(-1)??0
}
export const firstVoice=bits=>bits?31-Math.clz32(bits&-bits):-1
export const checkCount=mask=>(mask&1)+(mask>>1&1)+(mask>>2&1)
