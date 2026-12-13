import assert from 'node:assert/strict'
import {test} from 'node:test'
import {initializeInventory} from '../src/inventory-seed.mjs'
import {activeLayout,itemFindings,validateProject} from '../src/model.mjs'
import {makeInteriorNavigation} from '../src/photo-camera.mjs'
import {makeSchoeneberg} from '../src/schoeneberg.mjs'
import {addShootingLayout,applyShootingLights,availableShootingSetups,shootingLayoutId} from '../src/shooting.mjs'
import {shootingSpots} from '../src/sunlight.mjs'

test('the opt-in shooting variant round-trips with valid mounts and keeps existing layouts intact',()=>{
  const project=initializeInventory(makeSchoeneberg())
  const existing=structuredClone(project.layouts),active=project.active
  assert.deepEqual(addShootingLayout(project),[])
  assert.deepEqual(addShootingLayout(project),[])
  assert.deepEqual(project.layouts.slice(0,-1),existing)
  assert.equal(project.active,active)
  assert.equal(availableShootingSetups(project).length,0)

  project.active=shootingLayoutId
  const restored=validateProject(JSON.parse(JSON.stringify(project)))
  const items=activeLayout(restored).items
  assert(items.some(item=>item.asset==='shooting-sheer'&&item.mount.type==='ceiling'))
  assert(items.some(item=>item.asset==='sage-express'&&item.mount.type==='surface'))
  assert(items.every(item=>itemFindings(restored,item).issues.length===0))
  const setups=availableShootingSetups(restored),navigation=makeInteriorNavigation(restored)
  assert.equal(setups.length,3)
  for(const setup of setups){
    assert.equal(navigation.stand([setup.eye[0],setup.eye[2]])?.room,setup.room)
    assert.deepEqual(shootingSpots(restored).find(spot=>spot.id===setup.id).point,setup.probe)
  }
  const fixture=id=>items.find(item=>item.asset===id)
  applyShootingLights(restored,'filming')
  assert.equal(fixture('shooting-softbox').lightOn,true)
  assert.equal(fixture('shooting-worktop').lightOn,false)
  applyShootingLights(restored,'home')
  assert.equal(fixture('shooting-softbox').lightOn,false)
  assert.equal(fixture('shooting-worktop').lightOn,true)
  applyShootingLights(restored,'day')
  assert.equal(fixture('floor-lamp').lightOn,false)
})
