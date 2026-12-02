import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { activeLayout, area, assetRecord, footprint, freePosition, importOpenPlan, itemFindings, makeDemo, overlaps, parseDimensions, planeHeight, rimforsa, roomPoly, sizes, validateProject } from '../src/model.mjs'

const readJSON=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'))
const fixture=readJSON('../src/attic.json')
const demo=()=>validateProject(makeDemo(fixture))
const clearDemo=()=>{const p=demo();activeLayout(p).items=[];return p}
const object=(asset,x,z,rotation=0)=>({id:'checked',asset,x,z,rotation})

test('retains both room loops, balconies, and the reference ceiling heights',()=>{
  const p=demo()
  assert.deepEqual(p.rooms.map(r=>area(roomPoly(p,r))),[26.78,17.42])
  assert.equal(p.balconies.length,2)
  assert.deepEqual(fixture.heightProbes.map(probe=>Math.round(planeHeight(p.roof,probe.at))),fixture.heightProbes.map(x=>x.expected))
})
test('matches attic clearances for the lowboard and both tall-cabinet placements',()=>{
  const p=clearDemo()
  assert.deepEqual([object('oak',1150,425),object('cabinet',1150,425),object('cabinet',1150,2825)].map(i=>itemFindings(p,i).clearance),[280,-820,140])
})
test('detects a rotated furniture collision and preserves clear edge contact',()=>{
  const p=clearDemo()
  activeLayout(p).items.push(object('oak',2850,1150))
  const other={...object('oak',3200,1340,34),id:'other'}
  assert(itemFindings(p,other).issues.some(issue=>issue.type==='item'))
  assert(!overlaps([[0,0],[2,0],[2,2],[0,2]],[[2,0],[4,0],[4,2],[2,2]]))
  const original=p.assets.find(a=>a.id==='oak')
  assert.equal(footprint(object('oak',0,0,90),original).length,4)
})
test('flags wall collision and incomplete floor coverage around a niche',()=>{
  const p=clearDemo()
  assert(itemFindings(p,object('oak',1600,40)).issues.some(i=>i.type==='wall'))
  assert(itemFindings(p,object('oak',2470,5380)).issues.some(i=>i.type==='bounds'))
})
test('finds the door sweep adjacent to the inner doorway',()=>{
  const p=clearDemo()
  const result=itemFindings(p,object('sidetable',4490,3060))
  assert(result.issues.some(i=>i.type==='door'))
  assert(!result.issues.some(i=>i.type==='wall'))
})
test('offers a collision-free cabinet position without changing the active variant',()=>{
  const p=clearDemo()
  const item=object('cabinet',1150,425)
  activeLayout(p).items.push(item)
  const before=structuredClone(p)
  const at=freePosition(p,item)
  assert(at)
  assert.deepEqual(p,before)
  assert.deepEqual(itemFindings(p,{...item,...at}).issues,[])
})
test('round-trips wall/rise edits, asset history and placements through JSON',()=>{
  const p=demo()
  p.roof.rz=.32
  p.roof.source='manual'
  p.roof.note='Gegengeprüft am Messpunkt M2'
  p.openings[0].hinge='right'
  p.layouts[1].items[0].x+=50
  const restored=validateProject(JSON.parse(JSON.stringify(p)))
  assert.deepEqual(restored,p)
  assert.notEqual(restored.layouts[0].items[0].x,restored.layouts[1].items[0].x)
})
test('allows incomplete asset records but refuses placing one with no height',()=>{
  const p=demo()
  p.assets.push(assetRecord({id:'unmeasured',name:'Vintage',sizes:[680,550,null],status:'seller'}))
  assert.equal(validateProject(p),p)
  activeLayout(p).items.push(object('unmeasured',2500,3850))
  assert.throws(()=>validateProject(p),/ohne Maße/)
})
test('preserves conflicting dimensions as open values',()=>{
  assert.deepEqual(parseDimensions('Breite: 120 cm; Tiefe 63,5 cm; Höhe: 0,92 m').sizes,[1200,635,920])
  assert.deepEqual(parseDimensions('Breite 1,2 m; Breite 130 cm; Höhe 92 cm'),{
    sizes:[null,null,920],conflicts:[{field:'width',values:[1200,1300]}],
  })
})
test('retains the exact IKEA listing and measure-level provenance',()=>{
  const asset=rimforsa()
  assert.deepEqual(sizes(asset),[1200,635,920])
  assert.equal(asset.exact,'exact')
  for(const value of Object.values(asset.evidence)) {
    assert.equal(value.status,'manufacturer')
    assert.match(value.source,/90399284/)
  }
})
test('imports the measured wall contours and four openings from the benchmark OpenPlan3D export',()=>{
  const source=readJSON('./openplan3d-attic.json')
  const p=importOpenPlan(source,demo())
  assert.deepEqual(p.rooms.map(r=>area(roomPoly(p,r))),[26.78,17.42])
  assert.equal(p.openings.length,4)
  assert.equal(p.roof.source,'estimate')
  assert.deepEqual(activeLayout(p).items,[])
  source.floors[0].walls[1].curvePoint={x:1,y:1}
  assert.throws(()=>importOpenPlan(source,demo()),/Gekrümmte/)
})
