import assert from 'node:assert/strict'
import {test} from 'node:test'
import {interiorView,makeInteriorNavigation} from '../src/photo-camera.mjs'
import {activeLayout,addPartition,ceilingHeight,intervalInside,roomPoly,validateProject,wallFrame} from '../src/model.mjs'
import {makeSchoeneberg} from '../src/schoeneberg.mjs'

test('room cameras stand inside the editable floor plan and under the modeled ceilings',()=>{
  const project=makeSchoeneberg(), before=structuredClone(project)
  for(const room of project.rooms){
    const view=interiorView(project,room), [x,y,z]=view.eye
    assert.ok(intervalInside(roomPoly(project,room),[x,z]),room.id)
    assert.ok(y>0&&y<=1550&&y<ceilingHeight(project,[x,z],room.id),room.id)
    assert.ok(view.target.every(Number.isFinite),room.id)
  }
  assert.equal(interiorView(project).room,'living')
  assert.deepEqual(project,before)
})

test('the walkthrough crosses an open doorway but stops at its hidden wall',()=>{
  const project=makeSchoeneberg()
  activeLayout(project).items=[]
  const door=project.openings.find(o=>o.id==='bedroom-entry')
  const wall=project.walls.find(w=>w.id===door.wall)
  wall.display='hidden'
  const navigation=makeInteriorNavigation(project)
  assert.equal(navigation.move([3225,4550],0,1000).room,'bedroom')
  const blocked=navigation.move([3675,4550],0,1000)
  assert.equal(blocked.room,'living')
  assert(blocked.eye[2]<5000)
})

test('free walls persist independently of room points and block the camera',()=>{
  const project=makeSchoeneberg(), rooms=structuredClone(project.rooms)
  activeLayout(project).items=[]
  const free=addPartition(project,[3600,2300],[4500,2300])
  free.height=980;free.display='outline'
  const restored=validateProject(JSON.parse(JSON.stringify(project)))
  const wall=restored.walls.find(w=>w.id===free.id)
  assert.equal(wallFrame(restored,wall).length,900)
  assert.equal(wall.height,980)
  assert.equal(wall.display,'outline')
  assert.deepEqual(restored.rooms,rooms)
  assert(makeInteriorNavigation(restored).move([4000,2750],0,-900).eye[2]>2300)
})
