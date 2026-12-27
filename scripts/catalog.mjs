import {branches} from '../play/atlas.js'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const upgrades=branches.flatMap(({name:branch,items}) =>
  items.map(([name,description],i)=>({
    id:branch.toLowerCase()+'-'+String(i+1).padStart(2,'0'),branch,name,description
  })))
assert.equal(new Set(upgrades.map(x=>x.id)).size,upgrades.length)
assert.equal(new Set(upgrades.map(x=>x.name)).size,upgrades.length)
assert.equal(upgrades.length,96)
const catalog={title:'Whalelight Chorus',upgrades}
await writeFile(new URL('../upgrades.json',import.meta.url),JSON.stringify(catalog,null,2)+'\n')
