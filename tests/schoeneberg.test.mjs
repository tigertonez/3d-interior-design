import assert from 'node:assert/strict'
import {test} from 'node:test'
import {ceilingHeight, elementOutline, itemFindings, movePlanTarget, roomPoly, wallFrame, validateProject, verifyOpenings} from '../src/model.mjs'
import {carryOverFurniture, makeSchoeneberg, updateAfterVisit, updateBathroom} from '../src/schoeneberg.mjs'

test('the new street door turns at the living-room projection while the kitchen keeps its court access',()=>{
  const p=makeSchoeneberg()
  const room=id=>p.rooms.find(r=>r.id===id)
  const wall=id=>p.walls.find(w=>w.id===id)
  const opening=id=>p.openings.find(o=>o.id===id)
  const hall=roomPoly(p,room('hall')), bedroom=roomPoly(p,room('bedroom'))
  assert.equal(Math.min(...hall.map(pt=>pt[1])),Math.min(...bedroom.map(pt=>pt[1])))
  assert.equal(opening('bedroom-entry').wall,'bedroom-door')
  assert(p.openings.every(o=>o.wall!=='bedroom-hall'&&o.wall!=='bedroom-west'))
  verifyOpenings(p)
  const street=opening('street-door'),court=opening('court-door')
  assert.equal(street.wall,'street-return')
  assert.equal(court.wall,'kitchen-east')
  const windows=p.openings.filter(o=>o.wall.startsWith('bay-'))
  assert.equal(windows.length,3)
  assert(windows.every(o=>o.glazed&&o.motion==='hinged'&&o.guardHeight>900))
  const gradients=windows.map(o=>wallFrame(p,wall(o.wall)).dir[0])
  assert(gradients[0]<0&&gradients[1]===0&&gradients[2]>0)
  assert.equal(court.leaves,2)
  assert(court.at<opening('kitchen-window').at)
  assert.equal(p.points[wall(street.wall).a][1],p.points[wall('bedroom-north').b][1])
  assert(p.points[wall(street.wall).a][0]<p.points[wall('bedroom-north').a][0])
  assert.equal(p.balconies[0].railing,'masonry')
  assert.equal(p.balconies[1].railing,'ornate')
  assert(p.balconies[1].railingHeight>p.balconies[0].railingHeight)
  assert(wall('storage-front').fullHeight&&wall('storage-side').fullHeight)
  const step=p.elements.find(o=>o.type==='step')
  assert(windows.every(o=>o.sill===step.height))
  assert.equal(street.sill,step.height)
  assert(elementOutline(step).length>4)
})

test('roof, kitchen and structural objects survive export without resurrecting the removed shelf',()=>{
  const p=validateProject(JSON.parse(JSON.stringify(makeSchoeneberg())))
  assert.equal(p.roofWindows.filter(o=>!o.room).length,2)
  assert(ceilingHeight(p,[500,7000])<ceilingHeight(p,[500,3000]))
  assert(ceilingHeight(p,[500,7000])<ceilingHeight(p,[3000,7000]))
  const column=p.elements.find(o=>o.type==='column')
  assert.equal(column.bottom,0)
  assert(column.height>8*Math.max(column.width,column.depth))
  assert(column.x>p.points.hallRight[0])
  assert(!p.walls.some(w=>w.id===column.id))
  assert(!p.assets.some(o=>o.id==='metal-shelf'))
  assert(p.elements.some(o=>o.type==='stove')&&p.elements.some(o=>o.type==='sink'))
  assert(p.layouts[0].items.every(item=>!itemFindings(p,item).issues.length))
  p.roofWindows[0].x=3500
  assert.throws(()=>validateProject(p),/innerhalb der Schräge/)
})

test('preview edits can move a column, wall point and window independently while guarding window overlap',()=>{
  const p=makeSchoeneberg(), target={kind:'element',id:'column'}
  const originalWall=JSON.stringify(p.walls), originalPoints=JSON.stringify(p.points)
  movePlanTarget(p,target,6200,3300)
  assert.equal(p.elements.find(o=>o.id==='column').x,6200)
  assert.equal(JSON.stringify(p.walls),originalWall)
  assert.equal(JSON.stringify(p.points),originalPoints)
  const o=p.elements.find(item=>item.type==='coffee')
  const before=elementOutline(o)
  o.rotation=90
  assert.notDeepEqual(elementOutline(o),before)
  movePlanTarget(p,{kind:'point',id:'storageLeft'},5800,700)
  assert.deepEqual(p.points.storageLeft,[5800,700])
  movePlanTarget(p,{kind:'opening',id:'kitchen-window'},8600,2750)
  verifyOpenings(p)
  assert.equal(p.openings.find(o=>o.id==='kitchen-window').at,3925)
  validateProject(p)
})

test('existing furniture variants carry over to the new drawing without its removed shelf',()=>{
  const previous=makeSchoeneberg()
  previous.assets.push({...previous.assets[0],id:'metal-shelf'})
  previous.layouts[0].items.push({...previous.layouts[0].items[0],id:'shelf1',asset:'metal-shelf'})
  previous.layouts[0].items[0].x=2190
  const next=carryOverFurniture(previous,makeSchoeneberg())
  assert.equal(next.layouts[0].items[0].x,2190)
  assert(!next.layouts[0].items.some(item=>item.id==='shelf1'))
})


test('the bath has a local roof, an east skylight and editable fixtures along the described walls',()=>{
  const p=makeSchoeneberg(), element=id=>p.elements.find(o=>o.id===id)
  const skylight=p.roofWindows.find(o=>o.id==='bath-window')
  assert.equal(skylight.room,'bath')
  assert(skylight.x>7800)
  assert(ceilingHeight(p,[8450,7700],'bath')<ceilingHeight(p,[6200,7700],'bath'))
  assert.equal(ceilingHeight(p,[8450,5300],'kitchen'),p.roof.level)
  assert.equal(element('column').color,'#f8f7f2')
  assert(Math.min(...elementOutline(element('bath-tub')).map(q=>q[1]))-p.points.bathRight[1]<=60)
  assert(element('bath-toilet').z<p.points.bathLeft[1]+p.openings.find(o=>o.id==='bath-door').at)
  skylight.x=5700
  assert.throws(()=>validateProject(p),/innerhalb der Schräge/)
})

test('upgrading a saved bathroom preserves custom furniture and room edits',()=>{
  const fresh=makeSchoeneberg(), old=structuredClone(fresh)
  delete old.roof.zones
  old.roofWindows=old.roofWindows.filter(o=>o.room!=='bath')
  old.elements=old.elements.filter(o=>!o.id.startsWith('bath-'))
  old.layouts[0].items[0].x=1900
  old.points.nw[0]-=30
  old.elements.find(e=>e.id==='column').x=6100
  const updated=updateBathroom(old,fresh)
  assert.equal(updated.layouts[0].items[0].x,1900)
  assert.deepEqual(updated.points.nw,old.points.nw)
  assert.equal(updated.elements.find(e=>e.id==='column').x,6100)
  assert.equal(updated.elements.filter(e=>e.id.startsWith('bath-')).length,3)
  assert.equal(updated.roofWindows.filter(o=>o.room==='bath').length,1)
})

test('site visit revises the bedroom and pantry without moving saved furniture or wall markers',()=>{
  const previous=makeSchoeneberg()
  delete previous.visitRevision
  Object.assign(previous.points,{recess:[2500,4750],jamb:[2500,5050],bedroomIn:[3850,5050],ns:[6280,0],storageBackLeft:[6280,-220],storageLeft:[6280,380]})
  const oldDoor=previous.openings.find(o=>o.id==='bedroom-entry')
  oldDoor.at=725
  for(const id of ['bedroom-north','bedroom-recess','bedroom-door'])previous.walls.find(w=>w.id===id).thickness=100
  previous.elements=previous.elements.filter(e=>e.id!=='kitchen-wall-return')
  previous.elements.find(e=>e.id==='column').x=6160
  previous.layouts[0].items[0].x+=20
  previous.markers=[{id:1,wall:'kitchen-east',t:4307/5950,side:1,height:678,note:''}]
  const next=updateAfterVisit(previous)
  assert.equal(next.points.jamb[0]+next.openings.find(o=>o.id===oldDoor.id).at,3325)
  assert.equal(next.walls.find(w=>w.id===oldDoor.wall).thickness,180)
  assert.equal(next.points.storageLeft[0],6030)
  assert.equal(next.elements.find(e=>e.id==='column').x,6160)
  assert.deepEqual(next.markers,previous.markers)
  assert.deepEqual(next.layouts,previous.layouts)
  const outline=elementOutline(next.elements.find(e=>e.id==='kitchen-wall-return'))
  assert.equal(outline.length,5)
  assert(Math.max(...outline.map(([,z])=>z))<=3850.001)
  assert(Math.min(...outline.map(([x])=>x))<8050)
  assert.equal(updateAfterVisit(next),next)
  assert.equal(updateAfterVisit({...previous,origin:'openplan'}).visitRevision,undefined)
})
