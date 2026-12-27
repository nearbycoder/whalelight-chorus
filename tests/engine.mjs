import {mkdtemp, mkdir, rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

// Keep Firefox's macOS support directories inside a temporary test home,
// including on machines that have never had a normal Firefox profile.
export async function launch(engine,options={}){
  if(engine.name()!=='firefox'||process.platform!=='darwin')return engine.launch(options)
  const home=await mkdtemp(join(tmpdir(),'whalelight-firefox-'))
  const dispose=()=>rm(home,{recursive:true,force:true}).catch(err=>console.warn('Could not clear the temporary Firefox home',err.message))
  for(const name of ['Desktop','Documents','Downloads'])await mkdir(join(home,name))
  await mkdir(join(home,'Library','Application Support','Firefox'),{recursive:true})
  await mkdir(join(home,'Library','Caches','Firefox'),{recursive:true})
  try{
    const browser=await engine.launch({...options,env:{...process.env,HOME:home,CFFIXED_USER_HOME:home,MOZ_LEGACY_PROFILES:'1'}})
    browser.on('disconnected',dispose)
    return browser
  }catch(err){await dispose();throw err}
}
