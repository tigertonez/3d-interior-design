import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from '../vendor/three.module.min.js'
import {mirrorCamera} from '../src/mirror.mjs'
import {shadowGeometry,skySlopes} from '../src/floor-shadows.mjs'
import {styledExample} from '../src/furnish.mjs'
import {makeSchoeneberg} from '../src/schoeneberg.mjs'
import {initializeInventory} from '../src/inventory-seed.mjs'
import {activeLayout,itemFindings,itemPose,validateProject} from '../src/model.mjs'

test('the detailed example preserves the existing home, exports cleanly and has no placement conflicts',()=>{
  const base=initializeInventory(makeSchoeneberg()),before=structuredClone(base)
  const p=validateProject(JSON.parse(JSON.stringify(styledExample(base))))
  assert.deepEqual(base,before)
  assert.deepEqual(p.layouts.slice(1),base.layouts)
  for(const key of ['walls','openings','elements','points','roof'])assert.deepEqual(p[key],base[key])
  const items=activeLayout(p).items
  for(const item of items)assert.deepEqual(itemFindings(p,item).issues,[],item.id)
  const lamp=items.find(i=>i.id==='st-opal-0'),stand=items.find(i=>i.id==='st-bedside-0')
  const pose=itemPose(p,lamp)
  assert.equal(pose.y,480)
  stand.x+=110
  assert.equal(itemPose(p,lamp).x,pose.x+110)
})

test('shadows follow world transforms and instances while excluding hidden receivers and the cutaway roof',()=>{
  const root=new T.Group()
  root.position.set(1,0,2)
  const box=new T.BoxGeometry(1,1,1)
  const stools=new T.InstancedMesh(box,new T.MeshStandardMaterial(),2)
  stools.castShadow=true
  stools.setMatrixAt(0,new T.Matrix4().makeTranslation(3,.5,0))
  stools.setMatrixAt(1,new T.Matrix4().makeTranslation(6,.5,0))
  root.add(stools)
  for(const key of ['hidden','roof','floor','glass']){
    const mesh=new T.Mesh(box,new T.MeshStandardMaterial())
    mesh.position.x=-500
    mesh.castShadow=true
    if(key==='hidden')mesh.visible=false
    if(key==='roof')mesh.material.colorWrite=false
    if(key==='floor')mesh.userData.skipFloorShadow=true
    if(key==='glass'){mesh.material.transparent=true;mesh.material.opacity=.2}
    root.add(mesh)
  }
  const geo=shadowGeometry([root])
  geo.computeBoundingBox()
  assert.equal(geo.index.count,box.index.count*2)
  assert.deepEqual(geo.boundingBox.min.toArray(),[3.5,0,1.5])
  assert.deepEqual(geo.boundingBox.max.toArray(),[7.5,1,2.5])
  assert.equal(shadowGeometry([root],1),null)
  for(const count of [51,85]){
    const slopes=skySlopes(count)
    assert.equal(slopes.length,count*2)
    assert(slopes.every(n=>Number.isFinite(n)&&Math.abs(n)<2.6))
  }
})

for(const kind of ['perspective','orthographic'])test('a rotated mirror tracks '+kind+' sight lines and clips the rear wall',()=>{
  const mirror=new T.Object3D()
  mirror.position.set(1,2,3);mirror.rotation.y=.83;mirror.updateMatrixWorld()
  mirror.userData.mirror={w:2,h:2}
  const camera=kind==='perspective'?new T.PerspectiveCamera():new T.OrthographicCamera()
  const virtual=camera.clone()
  const local=(x,y,z)=>new T.Vector3(x,y,z).applyMatrix4(mirror.matrixWorld)
  camera.position.copy(local(1,1,4))
  camera.lookAt(mirror.position)
  assert(mirrorCamera(camera,mirror,virtual))
  const center=local(-.5,-.5,2).project(virtual)
  assert(Math.hypot(center.x,center.y)<.00001)
  assert(local(.4,0,0).project(virtual).x<0)
  assert(local(0,0,-.05).project(virtual).z < -1)
  camera.position.copy(local(0,0,-1));camera.lookAt(mirror.position)
  assert.equal(mirrorCamera(camera,mirror,virtual),false)
})
