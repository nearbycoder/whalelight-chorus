// Original monoline shapes. Kept in one sprite so controls can share
// consistent stroke widths, pressed states and high-contrast colors.
const paths={
  film:'<circle cx="14" cy="14" r="12"/><path d="m11 8.5 9 5.5-9 5.5Z" fill="currentColor" stroke="none"/>',
  expand:'<path d="M4 11V4h7m6 0h7v7m0 6v7h-7m-6 0H4v-7"/>',
  code:'<path d="m9 8-7 6 7 6M19 8l7 6-7 6M16 4l-4 20"/>',
  whale:'<path d="M4 5c5 0 8 2 10 5 3-4 6-5 10-5-1 4-3 7-7 8-1 1-1 3-1 5m-4 0c0-2 0-4-1-5C7 12 5 10 4 5Z"/><path d="M2 21q3-3 6 0t6 0 6 0 6 0M7 25q2-2 5 0t6 0"/>',
  light:'<path d="m14 1 2.7 9.8L26 14l-9.3 2.9L14 27l-3-10.1L1 14l10-3.2Z" fill="currentColor" stroke="none"/><path d="M5 3v4M3 5h4m15 16v4m-2-2h4"/>',
  food:'<path d="M14 9Q4 4 8 2c4 0 6 5 6 7Zm2 1q2-8 8-6 1 5-8 6ZM12 14Q1 9 2 16q4 4 10-2ZM15 15q12-5 10 2-4 4-10-2ZM13 18q-6 9 0 8 5-2 0-8Z" fill="currentColor" fill-opacity=".43"/><circle cx="14" cy="13" r="3" fill="currentColor"/>',
  pulse:'<circle cx="14" cy="14" r="3" fill="currentColor"/><path d="M8 8a8.5 8.5 0 0 0 0 12M20 8a8.5 8.5 0 0 1 0 12M5 5a13 13 0 0 0 0 18M23 5a13 13 0 0 1 0 18"/>',
  path:'<circle cx="5" cy="20" r="2.8"/><circle cx="23" cy="8" r="2.8"/><circle cx="12" cy="8" r="2"/><path d="M8 20C24 25 9 13 20 9M6 17Q6 8 10 8"/>',
  coral:'<path d="M12 25V15c0-4-5-2-5-7V4m9 21v-7c0-3 6-3 6-8V5m-9 11q3-2 3-6V2M3 11c0 9 9 4 9 10m5-1c3 0 8-1 8-5M9 11q3-2 3-5M22 10l-3-3M7 24q7-3 14 0"/>',
  leaf:'<path d="M14 25V13M14 18C7 18 3 15 2 8c9 0 12 4 12 10ZM14 13Q14 3 26 2q-1 11-12 11Z"/><path d="M5 25q9-5 18 0"/>',
  fish:'<path d="M20 14C15 5 7 6 2 14c5 8 13 9 18 0Z"/><path d="M20 14l6-6-1 6 1 6-6-6ZM12 8Q13 3 19 4L17 10M10 20l7 4-1-5"/><circle cx="7.4" cy="13" r=".9" fill="currentColor"/>',
  tide:'<path d="M2 11q5-7 11-5c7 2 2 10-2 6-1-1 1-3 2-2M3 17q3-3 8 0c7 4 11-3 14-7M3 22q4-3 8 0t9-1l5-4"/>',
  star:'<path d="m14 2 3.4 8 8.6 1.5-6.4 5.7L21.5 26 14 21.4 6.5 26l1.9-8.8L2 11.5 10.6 10Z"/><circle cx="14" cy="15" r="2"/>',
  chorus:'<path d="M2 14h3m3-4v8m4-14v20m4-16v12m4-10v8m4-4h2"/><path d="m22 2 .7 2.3L25 5l-2.3.7L22 8l-.7-2.3L19 5l2.3-.7Z" fill="currentColor" stroke="none"/>',
  move:'<path d="M14 2v24M2 14h24M10 6l4-4 4 4m4 4 4 4-4 4M10 22l4 4 4-4M6 10l-4 4 4 4"/>',
  care:'<path d="M14 14C4 8 9 1 14 6c5-5 10 2 0 8ZM2 10l1 9 8 6m-9-15c4-1 3 5 5 6m4 4-4-4c2-4 6 1 7 3m12-9-1 9-8 6m9-15c-4-1-3 5-5 6m-4 4 4-4c-2-4-6 1-7 3v5"/>',
  grow:'<path d="M14 25V14m0 8C6 22 2 16 2 12q11 0 12 10ZM14 22q0-10 12-10c0 5-5 10-12 10Z"/><path d="m14 1 1.8 4.8 4.8 1.8-4.8 1.8-1.8 4.8-1.8-4.8-4.8-1.8 4.8-1.8Z" fill="currentColor" stroke-width="1"/>',
  book:'<path d="M14 24c-3-3-7-4-12-3V5c5-1 9 0 12 3 3-3 7-4 12-3v16c-5-1-9 0-12 3Zm0-16v16M6 10l4 1m-4 3 4 1m8-4 4-1m-4 5 4-1"/>',
  pause:'<rect x="6" y="5" width="5" height="18" rx="2" fill="currentColor" stroke="none"/><rect x="17" y="5" width="5" height="18" rx="2" fill="currentColor" stroke="none"/>',
  menu:'<path d="M4 6h20M4 14h20M4 22h20"/>',
  mute:'<path d="M3 10h5l6-6v20l-6-6H3ZM19 10l7 8m-7 0 7-8"/>',
  sound:'<path d="M3 10h5l6-6v20l-6-6H3Zm15-2q6 6 0 12m4-16q9 10 0 20"/>',
  down:'<path d="m6 10 8 8 8-8"/>',
  next:'<path d="m10 6 8 8-8 8"/>',
  back:'<path d="m18 6-8 8 8 8"/>',
  arrow:'<path d="M3 14h22m-9-9 9 9-9 9"/>',
  play:'<path d="M6 4q0-2 2-1l17 10q2 1 0 2L8 25q-2 1-2-1Z" fill="currentColor" stroke="none"/>',
  check:'<path d="m4 14 6 6L24 6" stroke-width="2.8"/>',
  close:'<path d="M6 6l16 16M6 22 22 6"/>',
  undo:'<path d="M10 6 3 13l7 7M4 13h13q8 0 8 10"/>',
  lock:'<rect x="5" y="12" width="18" height="13" rx="3"/><path d="M9 12V8a5 5 0 1 1 10 0v4m-5 5v3"/>',
  eye:'<path d="M1 14C7 3 21 3 27 14 21 25 7 25 1 14Z"/><circle cx="14" cy="14" r="4.2"/>',
  pin:'<circle cx="14" cy="14" r="9"/><path d="M14 2v5m12 7h-5m-7 12v-5M2 14h5"/><circle cx="14" cy="14" r="2.5"/>',
  note:'<path d="M11 20V6l13-3v14M11 11l13-3"/><ellipse cx="7" cy="21" rx="4" ry="3" fill="currentColor"/><ellipse cx="20" cy="18" rx="4" ry="3" fill="currentColor"/>',
  info:'<circle cx="14" cy="14" r="11"/><path d="M14 19v-6m0-5v.5" stroke-width="2.7"/>',
  save:'<path d="M4 23h20M6 14l8 6 8-6M14 4v15"/>',
  upload:'<path d="M4 24h20M6 12l8-7 8 7M14 5v14"/>',
  gear:'<path d="M11 2h6l1 4 4 1 3 5-3 3 1 5-4 3-4-1-4 3-5-3v-4l-4-3 2-5 4-1Z"/><circle cx="14" cy="14" r="4"/>',
  home:'<path d="M2 14 14 3l12 11M6 11v14h16V11M11 25v-8h6v8"/>',
  shell:'<path d="M10 24C6 20 1 13 3 10c0-2 1-3 3-3q0-4 5-3 3-3 6 0 5-1 5 3c2 0 3 1 3 3 2 3-3 10-7 14ZM6 7l6 14M11 4l2 17m4-17-2 17m7-14-6 14"/>',
  pad:'<path d="M8 6h12q4 0 5 6l1 7c0 4-3 5-6 2l-3-3h-6l-3 3c-3 3-6 2-6-2l1-7q1-6 5-6ZM7 12h5m-2.5-2.5v5M18 14h.4M21 11h.4"/>',
  outward:'<path d="M6 22 22 6M7 6h15v15"/>',
  coffee:'<path d="M5 9h16l-2 10a5 5 0 0 1-5 4h-3a5 5 0 0 1-5-4ZM21 11q9-1 3 6l-4 1M9 2v3m4-3v3m4-3v3"/>',
  chart:'<path d="m2 6 8-3 8 3 8-3v19l-8 3-8-3-8 3ZM10 3v19M18 6v19"/>',
  plus:'<path d="M14 4v20M4 14h20"/>',
  minus:'<path d="M4 14h20"/>'
}
export function icon(name,size=22){
  return '<svg class="ico i-'+name+'" width="'+size+'" height="'+size+'" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+(paths[name]||paths.light)+'</svg>'
}
// Ink extends beyond the nominal grid. Crop each illustration to the
// same measured rectangle in the DOM and the live canvas renderer.
export const petals=[[23,55,493,378],[535,38,467,388],[1068,24,415,409],
  [53,546,447,420],[548,462,403,521],[1020,534,487,432]]
export const faces=[[86,85,352,358],[599,29,303,459],[1054,57,408,432],
  [30,574,466,331],[515,561,456,388],[1031,604,472,310],
  [88,93,389,311],[517,48,464,396],[1004,58,506,379],
  [44,514,463,394],[539,501,450,415],[1062,446,421,491]]
export const lineages=[
  [27,48,470,394],[535,35,455,407],[1036,45,466,397],
  [68,518,376,461],[514,530,479,450],[1030,518,472,466],
  [44,32,441,448],[540,33,450,445],[1038,39,456,439],
  [32,535,450,452],[549,522,412,467],[1056,523,452,453],
  [62,32,412,443],[537,41,464,431],[1113,15,331,462],
  [91,546,342,424],[527,513,483,479],[1059,539,431,431]
]
const relics=[[61,21,407,446],[512,48,470,416],[1048,46,436,425],
  [51,510,423,486],[526,540,487,402],[1097,507,331,484]]
export function sprite(n,kind='plant',scale=1) {
  const [x,y,w,h]=({plant:petals,animal:faces,lineage:lineages,relic:relics})[kind][n]
  const sheet=kind==='lineage'?' lineage'+Math.floor(n/6):kind==='animal'&&n>=6?' voyagers':''
  const size=Math.max(w,h)
  const pct=v=>Number((100*v).toFixed(4))+'%'
  const style='width:'+pct(w/size)+';height:'+pct(h/size)+';background-position:'+pct(x/(1536-w))+' '+pct(y/(1024-h))+';background-size:'+pct(1536/w)+' '+pct(1024/h)
  return '<span aria-hidden="true" class="sprite '+kind+sheet+'" style="--sprite-scale:'+scale+'"><i style="'+style+'"></i></span>'
}
export const portrait=who=>'<span class="portrait '+(who==='Mara'?'mara':'iona')+'" aria-hidden="true"></span>'
