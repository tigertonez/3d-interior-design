import {strict as assert} from 'node:assert'
import {test} from 'node:test'
import {loadGlb,fitModel} from '../src/glb.mjs'
import {initializeInventory} from '../src/inventory-seed.mjs'
import {activeLayout,itemFindings,itemPose,mountPlacement,movePlanTarget,validateProject} from '../src/model.mjs'
import {parseIES} from '../src/photometry.mjs'
import {makeSchoeneberg} from '../src/schoeneberg.mjs'

const projectWithInventory=()=>initializeInventory(makeSchoeneberg())
const add=(project,asset,x,z,rotation=0)=>{
  const items=activeLayout(project).items
  const item={id:'test-'+asset+'-'+items.length,asset,x,z,rotation}
  items.push(item)
  return item
}

test('migrates the existing layout once and keeps inventory separate',()=>{
  const project=makeSchoeneberg()
  const layouts=structuredClone(project.layouts)
  initializeInventory(project)
  validateProject(project)
  assert.deepEqual(project.layouts,layouts)
  assert.equal(project.assets.find(a=>a.id==='eiermann').acquisition,'owned')
  assert.equal(project.assets.find(a=>a.id==='rimforsa').acquisition,'planned')
  assert.equal(project.assets.find(a=>a.id==='sofa').acquisition,'conditional')
  assert.equal(project.assets.find(a=>a.id==='inventory-metal-shelf').acquisition,'excluded')
  assert.deepEqual(Object.values(project.assets.find(a=>a.id==='sage-express').evidence).map(m=>[m.value,m.status]),
    [[318,'manufacturer'],[351,'manufacturer'],[404,'manufacturer']])
  project.assets=project.assets.filter(a=>a.id!=='eiermann')
  assert.equal(initializeInventory(project).assets.some(a=>a.id==='eiermann'),false)
})

test('surface and clamp attachments follow host height, translation, and rotation',()=>{
  const project=projectWithInventory(), desk=add(project,'eiermann',2500,2100)
  const lamp=add(project,'clamp-lamp',2750,2600), machine=add(project,'sage-express',2290,2050)
  assert.equal(mountPlacement(project,lamp,'edge',[2750,2600],JSON.stringify(['item',desk.id,'top'])),true)
  assert.equal(mountPlacement(project,machine,'surface',[2290,2050],JSON.stringify(['item',desk.id,'top'])),true)
  assert.deepEqual(itemPose(project,lamp),{x:2750,z:2600,y:695,rotation:0})
  assert.equal(itemPose(project,machine).y,740)
  assert.equal(itemFindings(project,machine).issues.some(issue=>issue.name==='Eiermann-Schreibtisch'),false)
  movePlanTarget(project,{kind:'item',id:desk.id},2800,1950)
  desk.rotation=90
  assert.deepEqual(itemPose(project,lamp),{x:2300,z:2200,y:695,rotation:90})
  assert.ok(validateProject(JSON.parse(JSON.stringify(project))))
})

test('wall and ceiling mounts use architecture and respect opening and roof geometry',()=>{
  const project=projectWithInventory()
  const ceiling=add(project,'ceiling-lamp',3100,2600)
  assert.equal(mountPlacement(project,ceiling,'ceiling'),true)
  assert.equal(itemPose(project,ceiling).y,2505)
  assert.equal(itemFindings(project,ceiling).clearance,0)
  const art=add(project,'large-canvas',8000,2700)
  assert.equal(mountPlacement(project,art,'wall',[8400,2700],'kitchen-east'),true)
  art.mount.at=project.openings.find(o=>o.id==='court-door').at/4650
  assert.equal(itemFindings(project,art).issues.some(issue=>issue.type==='mount'),true)
})

test('rugs allow furniture, while the column and functional volume remain collision candidates',()=>{
  const project=projectWithInventory()
  const table=add(project,'eiermann',3000,1800)
  const rug=add(project,'medium-rug',3000,1800)
  assert.equal(itemFindings(project,table).issues.some(issue=>issue.name.includes('Teppich')),false)
  assert.equal(itemFindings(project,rug).issues.some(issue=>issue.name=== 'Eiermann-Schreibtisch'),false)
  const cabinet=add(project,'extra-storage',3500,1200)
  assert.ok(itemFindings(project,cabinet).issues.some(issue=>issue.type==='clearance'&&issue.name.includes('Eiermann')))
  const column=project.elements.find(e=>e.type==='column')
  const pan=add(project,'frying-pan',column.x,column.z)
  pan.y=1000
  assert.ok(itemFindings(project,pan).issues.some(issue=>issue.name===column.name))
  const lamp=add(project,'floor-lamp',650,7000)
  assert.ok(itemFindings(project,lamp).issues.some(issue=>issue.type==='roof'))
})

test('mount cycles fail validation instead of corrupting a variant',()=>{
  const project=projectWithInventory(), a=add(project,'eiermann',2500,1900), b=add(project,'eiermann',2500,1900)
  const attach=host=>({type:'surface',target:JSON.stringify(['item',host.id,'top']),x:0,z:0,side:1})
  a.mount=attach(b);b.mount=attach(a)
  assert.throws(()=>validateProject(project),/Befestigung/)
})

const sampleIES=`IESNA:LM-63-2002
TILT=NONE
1 1000 1 3 1 1 2 0 0 0
1 1 10
0 45 90
0
600 100 0`

test('interpolates the measured IES candela distribution and rejects unsupported tilt',()=>{
  const profile=parseIES(sampleIES)
  assert.equal(profile.sample(22.5,235),350)
  assert.equal(profile.sample(110,0),0)
  assert.throws(()=>parseIES(sampleIES.replace('TILT=NONE','TILT=INCLUDE')),/TILT/)
})

function triangleGlb(extensionsRequired=[]){
  const binary=Buffer.from(new Float32Array([1,2,3,3,2,5,1,6,5]).buffer)
  const raw={asset:{version:'2.0'},extensionsRequired,buffers:[{byteLength:binary.length}],
    bufferViews:[{buffer:0,byteLength:binary.length}],accessors:[{bufferView:0,componentType:5126,count:3,type:'VEC3'}],
    meshes:[{primitives:[{attributes:{POSITION:0}}]}],nodes:[{mesh:0}],scenes:[{nodes:[0]}]}
  const json=Buffer.from(JSON.stringify(raw).padEnd(Math.ceil(JSON.stringify(raw).length/4)*4))
  const blob=Buffer.alloc(28+json.length+binary.length)
  blob.writeUInt32LE(0x46546c67,0);blob.writeUInt32LE(2,4);blob.writeUInt32LE(blob.length,8)
  blob.writeUInt32LE(json.length,12);blob.writeUInt32LE(0x4e4f534a,16);json.copy(blob,20)
  blob.writeUInt32LE(binary.length,20+json.length);blob.writeUInt32LE(0x004e4942,24+json.length)
  binary.copy(blob,28+json.length)
  return blob.buffer.slice(blob.byteOffset,blob.byteOffset+blob.byteLength)
}

test('loads a static GLB and scales its geometry to the editable inventory dimensions',async()=>{
  const model=await loadGlb(triangleGlb())
  assert.deepEqual(model.size.toArray(),[2,4,2])
  assert.deepEqual(fitModel(model,[1000,2000,800]).scale.toArray(),[.5,.2,1])
  await assert.rejects(loadGlb(triangleGlb(['KHR_draco_mesh_compression'])),/Kompressions-Erweiterungen/)
})
