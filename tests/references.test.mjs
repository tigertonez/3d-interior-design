import assert from 'node:assert/strict'
import {test} from 'node:test'
import {markerReference,nearestMarkedWall,wallAnchor,wallMarkerPosition} from '../src/markers.mjs'
import {validateProject,wallFrame} from '../src/model.mjs'
import {photoUv,validPhotoQuad} from '../src/photo-texture.mjs'
import {makeSchoeneberg} from '../src/schoeneberg.mjs'

test('wall references preserve the side, relative position, height and note through export',()=>{
  const project=makeSchoeneberg(),wall=project.walls.find(w=>w.id==='high-wall-4')
  const frame=wallFrame(project,wall)
  const at=t=>frame.a.map((start,i)=>start+frame.dir[i]*frame.length*t)
  const [x,z]=at(.4).map((point,i)=>point+frame.normal[i]*(wall.thickness/2+5))
  const marker={...wallAnchor(project,wall,x,z,1475),id:1,note:'Hier endet die Nische.'}
  project.markers=[marker];project.markerSequence=2
  const restored=validateProject(JSON.parse(JSON.stringify(project)))
  const [px,py,pz]=wallMarkerPosition(restored,restored.markers[0])
  assert(Math.hypot(px-x,pz-z)<.001)
  assert.equal(py,1475)
  assert.equal(nearestMarkedWall(restored,x,z,20).wall,wall.id)
  assert.match(markerReference(restored,marker),/Markierung 1.*high-wall-4.*1475 mm.*Hier endet die Nische\./)
  restored.markers[0].wall='missing'
  assert.throws(()=>validateProject(restored),/Wandmarkierung/)
})

test('a perspective photo crop maps all four corners and rotates a portrait source',()=>{
  const points=[[.21,.105],[.78,.112],[.792,.74],[.23,.76]]
  assert(validPhotoQuad(points))
  assert(!validPhotoQuad([points[0],points[2],points[1],points[3]]))
  const corners=[[0,0],[1,0],[1,1],[0,1]]
  corners.forEach(([u,v],i)=>{
    for(const rotate of [false,true]){
      const [x,y]=photoUv(points,u,v,rotate), [s,t]=points[(i+(rotate?3:0))%4]
      assert(Math.hypot(x-s,y-t)<1e-9)
    }
  })
})
