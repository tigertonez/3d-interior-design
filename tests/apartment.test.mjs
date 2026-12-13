import {test} from 'node:test'
import assert from 'node:assert/strict'
import {appendRoom,canExtend,emptyApartment,insertOpening} from '../src/apartment.mjs'
import {projectStore} from '../src/project-store.mjs'
import {activeLayout,bounds,itemFindings,itemPose,roomPoly,validateProject,wallFrame} from '../src/model.mjs'
import {makeInteriorNavigation,interiorView} from '../src/photo-camera.mjs'
import {wallMarkerPosition} from '../src/markers.mjs'
import {makeSchoeneberg} from '../src/schoeneberg.mjs'
import {initializeInventory} from '../src/inventory-seed.mjs'
import {withStudioLayout} from '../src/furnish.mjs'
import {starter} from '../src/portable-profile.mjs'

const first=(options={})=>appendRoom(emptyApartment('Neu',2640,120),{name:'Raum',width:4300,depth:3600,...options})
const add=(project,options={})=>appendRoom(project,{name:'Anbau',width:2900,depth:3000,...options})
test('input dimensions specify usable interior spans, with an empty, independent inventory layout',()=>{
  const p=first({source:'manual',windowSide:0})
  assert.deepEqual(bounds(roomPoly(p,p.rooms[0])),{left:0,right:4420,front:0,back:3720})
  assert.equal(p.roof.base,2640)
  assert.equal(p.rooms[0].source,'manual')
  assert.equal(p.openings.length,2)
  assert.deepEqual(activeLayout(p).items,[])
  assert(!JSON.stringify(p).includes('Schöneberg'))
  assert.throws(()=>first({width:0}),/Breite/)
  assert.throws(()=>emptyApartment(' ',2400),/Namen/)
  assert.throws(()=>emptyApartment('Haus',10),/Deckenhöhe/)
})
test('all four directions share a single wall and give a walkable connecting door',()=>{
  for(const side of [0,1,2,3]){
    const p=first({door:false}),before=structuredClone(p)
    const result=add(p,{side,offset:250})
    assert.deepEqual(p,before)
    assert.equal(result.rooms[0].points.length,6)
    assert.equal(result.walls.length,9)
    const opening=result.openings[0],wall=result.walls.find(w=>w.id===opening.wall)
    assert(result.rooms.every(r=>r.points.includes(wall.a)&&r.points.includes(wall.b)))
    const f=wallFrame(result,wall)
    const center=f.a.map((v,i)=>v+f.dir[i]*opening.at)
    const nav=makeInteriorNavigation(result)
    const end=nav.move(center.map((v,i)=>v+f.normal[i]*420),-f.normal[0]*840,-f.normal[1]*840)
    assert.equal(end.room,result.rooms[1].id)
  }
})
test('subdividing a wall keeps existing openings, wall notes and mounts at their positions',()=>{
  const p=first(),wall=p.walls[1]
  p.markers=[{id:1,t:.8,side:1,wall:wall.id,note:'Test',height:1110}]
  const item={id:'poster',asset:'studio-art',x:0,z:0,y:900,rotation:0,mount:{type:'wall',wall:wall.id,side:1,at:.65}}
  activeLayout(p).items.push(item)
  insertOpening(p,wall,'window',3350,350,1400,850)
  const updated=add(p,{depth:1800})
  const window=updated.openings.find(o=>o.type==='window')
  const f=wallFrame(updated,updated.walls.find(w=>w.id===window.wall))
  assert.equal(f.a[1]+window.at,3350)
  assert.deepEqual(wallMarkerPosition(updated,updated.markers[0]),wallMarkerPosition(p,p.markers[0]))
  assert.deepEqual(itemPose(updated,activeLayout(updated).items[0]),itemPose(p,item))
})
test('invalid layouts and openings fail without damaging the original',()=>{
  const p=first({windowSide:1})
  assert.throws(()=>add(p,{depth:1800}),/Ecke/)
  assert.throws(()=>add(p,{offset:5000}),/angrenzen/)
  const q=add(first(),{depth:3600})
  assert.throws(()=>add(q,{anchor:q.rooms[0].id}),/überschneidet/)
  assert.throws(()=>insertOpening(q,q.walls[0],'window',1000,1500,2500,1000),/hinaus/)
  assert.throws(()=>insertOpening(q,q.walls[0],'door',50,1100,2000),/passt/)
  assert.throws(()=>insertOpening(p,p.walls[1],'door',1720,900,2000),/bereits/)
  assert.equal(p.openings.length,2)
  assert.equal(canExtend(makeSchoeneberg()),false)
  assert.equal(canExtend(q),true)
})
test('an L-shaped apartment survives export and the third room can join either previous room',()=>{
  const p=add(first({windowSide:0}),{windowSide:0,depth:3600})
  const result=add(p,{side:2,windowSide:1,depth:2200,offset:-330})
  const restored=validateProject(JSON.parse(JSON.stringify(result)))
  assert.deepEqual(restored,result)
  assert.equal(restored.rooms.length,3)
  assert.equal(restored.openings.filter(o=>o.type==='door').length,3)
  assert.throws(()=>validateProject({...result,references:[{name:'file',kind:'photo',id:'???'}]}),/referenzen/)
})
test('the studio furnishing leaves original measurements and layouts intact and both examples fit',()=>{
  const original=initializeInventory(makeSchoeneberg()),before=structuredClone(original)
  const fresh=withStudioLayout(original,true)
  assert.deepEqual(before,original)
  assert.deepEqual(fresh.layouts.slice(1),before.layouts)
  assert.deepEqual(fresh.walls,before.walls)
  assert.equal(withStudioLayout(fresh),fresh)
  const sample=starter()
  assert(!JSON.stringify(sample).includes('Schöneberg'))
  for(const p of [fresh,sample]){
    const {eye}=interiorView(p)
    assert(makeInteriorNavigation(p).stand([eye[0],eye[2]]))
    for(const item of activeLayout(p).items)assert.deepEqual(itemFindings(p,item).issues,[],item.id)
  }
})
test('home, multiple apartments and same-name imports are independent across reloads',()=>{
  const data={}
  const storage=()=>({getItem:key=>data[key]??null,setItem:(key,v)=>data[key]=v,...data})
  const store=projectStore('home',storage),key=store.keyForNew()
  const original=first()
  assert.equal(store.save('home',original),true)
  const next=add(first());next.name=store.uniqueName(next.name)
  assert.equal(next.name,'Neu (2)')
  store.save(key,next);store.select(key)
  const reloaded=projectStore('home',storage)
  assert.equal(reloaded.entries().length,2)
  assert.equal(reloaded.initial(),key)
  assert.equal(reloaded.initial('home'),'home')
  assert.deepEqual(JSON.parse(reloaded.read('home')),original)
  assert.deepEqual(JSON.parse(reloaded.read(key)),next)
})
test('a blocked browser store keeps both unsaved apartments accessible in the current tab',()=>{
  const store=projectStore('home',()=>{throw new Error('blocked')}),key=store.keyForNew()
  assert.equal(store.save('home',first()),false)
  store.save(key,add(first()))
  assert.equal(store.entries().length,2)
  assert(store.entries().every(p=>p.temporary))
  assert.equal(JSON.parse(store.read('home')).rooms.length,1)
  assert.equal(JSON.parse(store.read(key)).rooms.length,2)
})
