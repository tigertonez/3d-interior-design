import {test} from 'node:test'
import assert from 'node:assert/strict'
import {classify,planDepth} from '../src/photo-import.mjs'
import {storeReferences,fileLimit} from '../src/inventory-files.mjs'
import {validateProject} from '../src/model.mjs'
import {starter} from '../src/portable-profile.mjs'

test('photos, camera uploads, plans and scans have separate import paths',()=>{
  const file=(name,type='',size=1)=>({name,type,size})
  for(const name of ['Raum.JPEG','Bad.heic','Flur.webp','Scan.png'])assert.equal(classify(file(name)),'photo')
  assert.equal(classify(file('camera','image/jpeg')),'photo')
  for(const name of ['Plan.PDF','Room.usdz','Test.glb','Video.mov'])assert.equal(classify(file(name)),'scan')
  assert.equal(classify(file('Video','video/mp4')),'scan')
  assert.throws(()=>classify(file('Test.svg','image/svg+xml')),/Wähle ein Foto/)
  assert.throws(()=>classify(file('Test.jpg','',0)),/32 MiB/)
  assert.throws(()=>classify(file('Test.jpg','',fileLimit+1)),/32 MiB/)
})

test('plan depth accounts for image aspect ratio, normalized points and either diagonal',()=>{
  const corners=[[.25,.25],[.75,.75]]
  assert.equal(planDepth(corners,1200,600,500),250)
  assert.equal(planDepth([...corners].reverse(),2400,1200,500),250)
  assert.equal(planDepth([[.75,.25],[.25,.75]],1200,600,500),250)
  assert.equal(planDepth(corners,600,800,400),533.3)
  for(const pts of [[],[[0,0]],[[1,1],[0,NaN]],[[0,0],[1,1.1]]])
    assert.throws(()=>planDepth(pts,100,100,500),/Innenecken/)
  assert.throws(()=>planDepth([[0,0],[.01,.5]],200,200,500),/zu klein/)
  assert.throws(()=>planDepth(corners,100,100,NaN),/Innenbreite/)
  assert.throws(()=>planDepth(corners,100,1000,500),/Tiefe/)
})

test('projects retain existing references as well as room assignments, captions and roles',()=>{
  const p=starter()
  const ref={id:'photo-001',kind:'photo',name:'Fenster.jpg'}
  p.references=[ref,{...ref,id:'photo-002',roomId:p.rooms[0].id,note:'Blick nach Süden',role:'detail'}]
  assert.deepEqual(validateProject(structuredClone(p)).references,p.references)
  for(const fields of [{roomId:'missing'},{note:'a'.repeat(241)},{note:42},{role:'invalid'}]){
    assert.throws(()=>validateProject({...p,references:[{...ref,...fields}]}),/Wohnungsreferenzen/)
  }
  p.references=Array.from({length:48},(_,i)=>({...ref,id:'file-ref-'+i}))
  assert.doesNotThrow(()=>validateProject(p))
  p.references.push(ref)
  assert.throws(()=>validateProject(p),/Wohnungsreferenzen/)
})

test('an oversized batch is rejected before any browser storage access',async()=>{
  const entry=size=>({file:{name:'Rundgang.mp4',size},ref:{kind:'scan'}})
  await assert.rejects(storeReferences([entry(fileLimit+1)],[]),/32 MiB/)
  await assert.rejects(storeReferences(Array.from({length:5},()=>entry(fileLimit)),[]),/128 MiB/)
  assert.deepEqual(await storeReferences([],[]),[])
})
