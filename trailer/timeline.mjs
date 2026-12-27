// Offline edit decision list. All positions and handles are 30 fps frames.
// Camera tuples describe a center as fractions of the full game frame,
// followed by magnification. Shot boundaries also cut the effects track.
export const rate=30
export const length=1695
const full=[.5,.5,1]
const clips=[
  //  A dark shape crosses the first clearing. Reveal the controls.
  [0,    'shadow',   2,  0,[.634,.367,1.58],[.507,.444,1.17]],
  [168,  'first',    0, 14,full],
  [311,  'first',  143,  0,[.5,.50,1.94],[.48,.477,2.32]],
  //  Match the position of the fan and the prism through the cut.
  [499,  'shop',     0,  4,full],
  [566,  'fan',      9,  0,[.5,.43,1.92],[.5,.43,2.07]],
  [633,  'split',    5,  0,[.5,.43,2.07],[.5,.43,1.92]],
  //  Reposition a shell, release the Chorus, follow the small swimmers.
  [723,  'move',     0,  0,full],
  [827,  'vault',    3,  6,[.514,.54,1.74],[.415,.505,1.62]],
  [927,  'press',   50,  0,full],
  [995,  'shoal',    4,  6,[.548,.52,2.97],[.589,.638,2.64]],
  //  Map, tape, descent, the actual playable call and her reply.
  [1093, 'tape',     0, 10,[.5,.454,1.11],[.5,.441,1.225]],
  [1213, 'press',   10,  8,[.44,.484,1.68],[.543,.475,1.53]],
  [1279, 'answer',   0,  9,full],
  [1434, 'answer', 282, 13,[.766,.379,2.18],[.515,.365,2.06]],
  [1521, 'title',    0, 18,[.542,.48,1.245],[.504,.509,1.138]]
]
export const shots=clips.map(([start,source,inPoint,dissolve,from,to],i)=>({
  start,end:clips[i+1]?.[0]??length,source,inPoint,dissolve,from,to:to??from
}))
export const card=shots.at(-1).start
export const voices=[['north',0],['dulse',13.76],['garden',17.22],['echo',36.52]]
