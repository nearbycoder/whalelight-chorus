// Game-space is fixed. Transposing the field in portrait keeps the three
// habitats, link distances, routes, and pitches stable through rotation.
export function measureField(w,h,safeTop=0,safeBottom=0,safeLeft=0,safeRight=0){
  // A short portrait window with browser chrome still needs a stacked HUD.
  const portrait=h>w*1.12,small=w<=680,short=h<=530&&w>=540
  const top=(short?81:small?h<560?142:180:152)+safeTop
  const bottom=h-(short?106:small?h<560?144:163:178)-safeBottom
  const margin=short?Math.min(69,w*.095):small?Math.min(45,w*.101):Math.max(77,w*.098)
  const inset=margin+Math.max(safeLeft,safeRight)
  const width=Math.max(154,w-2*inset),height=Math.max(105,bottom-top)
  const target=portrait?Math.min(width,height*1.13):Math.min(width,height*2.25)
  const wide=portrait?target:Math.max(target,width*.72)
  const tall=portrait?Math.min(height,width*2.24):Math.min(height,wide*.78)
  const rect={x:(w-wide)*.5,y:top+(height-tall)*.5,width:wide,height:tall}
  if(short) {
    rect.x=inset
    rect.width=w-inset*2
    rect.y=Math.max(73,h*.227)+safeTop
    rect.height=Math.max(96,h-rect.y-108-safeBottom)
  }
  const unit=Math.min(rect.width/(portrait?520:900),rect.height/(portrait?900:520))
  return {w,h,portrait,small,short,rect,unit}
}
export function onScreen(field,x,y){
  const r=field.rect
  return {
    x:r.x+r.width*(field.portrait?y/520:x/900),
    y:r.y+r.height*(field.portrait?x/900:y/520)
  }
}
