import {basicFurniture,withStudioLayout} from './furnish.mjs'
import {demo,homeKey,starter,restore,initializeInventory,listingPhoto} from 'studio-profile'
import {projectStore} from './project-store.mjs'
import {setupPanel} from './setup.mjs'
import {canExtend,insertOpening} from './apartment.mjs'
import { activeLayout, addPartition, area, assetRecord, bounds, ceilingHeight, cm, date, dimensions, evidenceNames, fieldLabels, freePosition, importOpenPlan, intervalInside, isMountedOn, itemFindings, itemPose, known, mm, mountingTargets, mountPlacement, movePlanTarget, newId, parseDimensions, rimforsa, roomPoly, scenePoints, safeUrl, sizes, validateProject, verifyOpenings, wallDisplays, wallFrame } from './model.mjs'
import { baristaExpress } from './inventory-seed.mjs'
import { categories, categoryOf, inventoryStatus, kinds, lightFor, mounts, preferredMount, properties, statuses } from './inventory.mjs'
import { inventoryEditor } from './inventory-editor.mjs'
import { fileLimit, packFiles, readFile, storeFile, unpackFiles } from './inventory-files.mjs'
import { loadGlb } from './glb.mjs'
import { parseIES } from './photometry.mjs'
import { makePlan, makeThree, thumbnail, previewAsset } from './view.mjs'
import {validPhotoQuad} from './photo-texture.mjs'
import {markerReference, markerRoom} from './markers.mjs'
import { makeSunPanel } from './sun-panel.mjs'
import { makeInteriorNavigation } from './photo-camera.mjs'
import { addShootingLayout,applyShootingLights,availableShootingSetups,shootingLayoutId } from './shooting.mjs'
import { kleinanzeigenLink, listingKinds, readListing, suggestListingKind } from './listing.mjs'


const markup={
  brand:'<path fill="currentColor" stroke="none" d="M1 6.3 12 0l11 6.3-4.1 2.4L12 4.8 5.1 8.7zM1 9l4.1 2.4v4.7l4 2.3v-4.7l4.1 2.3v8L1 17.1zm5.9 1.1L12 7.2l4.8 2.7-5 2.9zm7.9 5.4 8.2-4.7v6.3l-8.2 4.8z"/>',
  palette:'<path d="M21 11a9 9 0 1 0-11 10c6 1 1-4 4-6 2-1 7 1 7-4Z"/><circle cx="7" cy="12" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="8" r="1"/>',
  cloud:'<path d="M6 18a4.5 4.5 0 1 1 .3-9A6.2 6.2 0 0 1 18 10a4 4 0 0 1 0 8M9 16l2 2 4-5"/>',
  expand:'<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>',
  shrink:'<path d="M9 4v5H4m11-5v5h5M4 15h5v5m11-5h-5v5"/>',
  ruler:'<path d="m3 15 12-12 6 6L9 21zM7 11l2 2m1-5 2 2m1-5 2 2"/>',
  moon:'<path d="M20 14A8 8 0 0 1 10 4 8.4 8.4 0 1 0 20 14z"/>',
  spark:'<path d="m10 3 2.5 7L19 12l-6.5 2L10 21l-2.5-7L1 12l6.5-2zM19 2v5m-2.5-2.5h5"/>',
  sunset:'<path d="M2 17h20M6 20h12M6 17a6 6 0 0 1 12 0M12 3v5M4 8l2 2m14-2-2 2"/>',
  sofa:'<path d="M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3M5 18v2m14-2v2"/><path d="M4 18a2 2 0 0 1-2-2v-3a2 2 0 1 1 4 0v1h12v-1a2 2 0 1 1 4 0v3a2 2 0 0 1-2 2z"/>',
  kitchen:'<path d="M4 3v5a3 3 0 0 0 6 0V3M7 3v18m12 0V3q-5 2-5 10h5"/>',
  bed:'<path d="M3 19v-6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v6M3 16h18M5 11V5h14v6m-7-6v6"/>',
  bath:'<path d="M2 12h20m-18 0v2a5 5 0 0 0 5 5h6a5 5 0 0 0 5-5v-2m-14 0V5a2 2 0 0 1 4 0v1M8 6h4m-5 13-1 2m11-2 1 2"/>',
  door:'<path d="M3 21h18M6 21V4h12v17m-3-9v1"/>',
  storage:'<path d="M3 5h18v4H3zm2 4v11h14V9m-9 4h4"/>',
  'check-circle':'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  check:'<path d="m5 12 4 4 10-9"/>',
  upload:'<path d="M4 16v4h16v-4M12 16V4m-5 5 5-5 5 5"/>',download:'<path d="M4 16v4h16v-4M12 4v12m-5-5 5 5 5-5"/>',
  columns:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M12 5v14"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',
  play:'<path d="m8 5 12 7-12 7z"/>',pause:'<path d="M9 5v14m6-14v14"/>',
  walk:'<circle cx="13" cy="4" r="2"/><path d="m8 20 3-6 3 2 2 4m-8-9 3-3h3l2 4h3m-8-4-1 6"/>',
  pin:'<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.25"/>',
  camera:'<rect x="3" y="6" width="18" height="14" rx="2"/><circle cx="12" cy="13" r="3.2"/><path d="M7 6l2-3h6l2 3"/>',
  cube:'<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Zm0 9 8-4.5M12 12 4 7.5m8 4.5v9"/>',
  plan:'<path d="M4 4h16v16H4zm0 7h8V4m1 16v-5h7"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
  wall:'<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M3 12h18M9 5v7m6 0v7"/>',
  roof:'<path d="m3 16 18-8m-15 7v5m12-10v10M4 20h16"/>',
  magnet:'<path d="M5 14V6h4v8a3 3 0 0 0 6 0V6h4v8a7 7 0 0 1-14 0ZM5 9h4m6 0h4"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 10.5v5.5M12 7.5v.2"/>',
  focus:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/><circle cx="12" cy="12" r="2.3"/>',
  sliders:'<path d="M4 7h16M4 17h16"/><rect x="8" y="4.5" width="3" height="5" rx="1" fill="currentColor"/><rect x="14" y="14.5" width="3" height="5" rx="1" fill="currentColor"/>',
  shield:'<path d="m12 3 8 3v5c0 4-3 7-8 10-5-3-8-6-8-10V6l8-3Z"/><path d="m9 12 2 2 4-4"/>',
  undo:'<path d="m8 6-5 5 5 5m-5-5h11a5 5 0 0 1 5 5v2"/>',redo:'<path d="m16 6 5 5-5 5m5-5H10a5 5 0 0 0-5 5v2"/>',
  rotate:'<path d="M20 10a8 8 0 1 1-2-4l2 4m0-5v5h-5"/>',
  copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>',
  trash:'<path d="M5 7h14m-1 0-1 13H7L6 7m3 0V4h6v3m-5 3v7m4-7v7"/>',
  warning:'<path d="m12 3 10 17H2L12 3Zm0 6v4.5m0 3v.1"/>',
  link:'<path d="m10 13 4-4m-6 7-1 1a3 3 0 0 1-4-4l4-4a3 3 0 0 1 4-.3m2-.7 1-1a3 3 0 0 1 4 4l-4 4a3 3 0 0 1-4 .3" transform="translate(1 1)"/>',
  folder:'<path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
  eye:'<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.5"/>',
  chevron:'<path d="m7 10 5 5 5-5"/>',
  'arrow-left':'<path d="M19 12H5m6-6-6 6 6 6"/>',
  'arrow-right':'<path d="M5 12h14m-6-6 6 6-6 6"/>',
  search:'<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 4 4"/>',
  x:'<path d="m6 6 12 12M18 6 6 18"/>',
  fit:'<path d="M5 19h14M7 16v-4m5 4V8m5 8V5"/>',
}
const icon = name => `<i data-icon="${name}"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${markup[name]??''}</svg></i>`
const $=selector=>document.querySelector(selector)
const E=(id)=>document.getElementById(id)
const esc=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]))
const displayText=value=>String(value??'').replace(/\s*[·—]\s*/g,', ')
const label=value=>esc(displayText(value))
for(const i of document.querySelectorAll('i[data-icon]'))i.innerHTML=icon(i.dataset.icon).replace(/^<i[^>]*>|<\/i>$/g,'')
const store=projectStore(homeKey)
let storageKey=homeKey,project,loadMessage=''
try{
  storageKey=store.initial(new URL(location.href).searchParams.get('flat'))
  project=restore(store.read(storageKey),message=>loadMessage=message)
}catch{
  storageKey=store.keyForNew()
  project=starter()
  loadMessage='Der gespeicherte Stand war nicht lesbar. Das Beispiel wurde separat geöffnet.'
}
let itemId=activeLayout(project).items[0]?.id??null,assetId=null
let inspect='room',mode='3d',roofOn=false,snapOn=true,editMode=false
let selection=null,requestedSection=null,focusRoomId='',photoRoomId='',currentSun=null
let wallId=project.walls[0]?.id,openingId=project.openings.find(o=>o.leaves===2)?.id??project.openings[0]?.id,balconyId=project.balconies[0]?.id
let roofWindowId=project.roofWindows?.[0]?.id,elementId=project.elements?.[0]?.id
let recover=[],foresee=[],proposal=null,saveTimer,toastTimer
let dragStart=null,dragError=null,armedAsset=null,draggingAsset=null,marking=false,markerId=null
let wallTool=null,wallStart=null
let shootingSetupId=null
const assetOf=id=>project.assets.find(a=>a.id===id)
const picked=()=>activeLayout(project).items.find(i=>i.id===itemId)
const currentAsset=()=>assetOf(picked()?.asset??assetId)
const currentView=()=>mode==='2d'?plan:three
const focusRoom=()=>project.rooms.find(r=>r.id===focusRoomId)
const rotatable=()=>selection?.kind==='element'?project.elements?.find(o=>o.id===selection.id):inspect==='object'?picked():null
const updateAssetSelect=()=>{if(picked())assetId=picked().asset}
const ui=E('inspector-body')
const dialog=E('dialog')
const dialogContent=E('dialog-content')
const plainSize=a=>known(a)?sizes(a).map(cm).join(' × ')+' cm':'Maße offen'
const exactLabel={exact:'Exakter Treffer',unknown:'Identität offen',likely:'Wahrscheinlicher Treffer',similar:'Ähnliches Produkt',example:'Beispielmöbel'}
const link=(url,label)=>safeUrl(url)?`<a class="click-source" href="${esc(safeUrl(url))}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`:''
const findingsCache=new WeakMap()
function findingsFor(scene,item){
  if(!findingsCache.has(scene))findingsCache.set(scene,new Map())
  const cached=findingsCache.get(scene)
  if(!cached.has(item))cached.set(item,itemFindings(scene,item))
  return cached.get(item)
}
const summaryFindings=layout=>{
  const sample=layout.id===project.active?project:{...project,active:layout.id}
  return layout.items.filter(item=>inventoryStatus(assetOf(item.asset))!=='excluded').map(item=>({item,asset:assetOf(item.asset),...findingsFor(sample,item)}))
}
const studioLight={ambient:1.55,vector:[-.91,.36,-.21],direct:1,elevation:21}
const stageHint=E('stage-hint')
const areaFormat=new Intl.NumberFormat('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1})
const money=new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR',maximumFractionDigits:2})
const sceneEvents={select:chooseTarget,inspect:chooseTarget,startDrag,endDrag,move:drag,pending:()=>Boolean(armedAsset),marking:()=>marking,mark:addMarker,markers:positionMarkers,
  wallTool:()=>wallTool,wallStart:()=>wallStart,cycleWall,drawWall,findings:findingsFor}
const plan=makePlan(E('canvas-2d'),sceneEvents)
const three=makeThree(E('canvas-3d'),{...sceneEvents,lensChange:syncPhotoLens,cameraRoom:id=>{
  photoRoomId=id
  E('photo-room').value=id
  syncRoomButtons()
},tourChange:running=>{
  const button=E('tour-toggle')
  button.setAttribute('aria-pressed',String(running))
  const label=running?'Rundflug stoppen':'Rundflug starten'
  button.setAttribute('aria-label',label)
  button.title=label
  button.innerHTML=icon(running?'pause':'play')+'<span>Rundflug</span>'
}})
if(!three){
  mode='2d'
  for(const view of ['3d','photo']){
    E('switch-'+view).disabled=true;E('switch-'+view).title='WebGL 2 ist in diesem Browser nicht verfügbar.'
  }
}
const newSunPanel=()=>makeSunPanel(()=>project,light=>{
  currentSun=light;three?.setDaylight(light);plan.setDaylight(light)
  highlightPreset(!light?'':light.elevation< -6?'night':light.elevation<7?'evening':'day')
},storageKey===homeKey&&project.origin==='schematic'?'':'-'+storageKey)
let sunPanel=newSunPanel()

function notice(msg) {
  E('toast').textContent=displayText(msg)
  E('toast').hidden=false
  clearTimeout(toastTimer)
  toastTimer=setTimeout(()=>{E('toast').hidden=true},4800)
}
function persist() {
  clearTimeout(saveTimer)
  const menu=E('project-menu'), status=E('save-status'), control=menu.querySelector('summary')
  if(store.save(storageKey,project)){
    status.innerHTML=icon('cloud')+'Lokal gespeichert'
    status.removeAttribute('title')
    if(menu.hasAttribute('data-save-error')){
      delete menu.dataset.saveError
      control.title='Wohnung wechseln oder importieren'
    }
    return true
  }else{
    status.innerHTML=icon('warning')+'Nur in diesem Tab'
    if(!menu.hasAttribute('data-save-error')){
      menu.dataset.saveError='';status.title='Speichern fehlgeschlagen'
      control.title='Nur in diesem Tab gespeichert. Exportiere die Wohnung vor dem Schließen.'
      notice(control.title)
    }
  }
}
function scheduleSave(){clearTimeout(saveTimer);saveTimer=setTimeout(persist,150)}
addEventListener('pagehide',persist)
function log(before) {
  recover.push(before)
  if(recover.length>40)recover.shift()
  foresee=[]
}
function change(write,{fit=false}={}) {
  findingsCache.delete(project)
  const old=structuredClone(project)
  const previousUI={itemId,assetId,inspect,selection}
  try{
    write()
    validateProject(project)
    if(JSON.stringify(old)===JSON.stringify(project))return true
  }catch(error){
    project=old;({itemId,assetId,inspect,selection}=previousUI);notice(error.message);renderInspector();return false
  }
  log(old);proposal=null;scheduleSave();render(fit);return true
}
function history(useRedo) {
  const source=useRedo?foresee:recover,target=useRedo?recover:foresee
  if(!source.length)return
  target.push(project);project=source.pop()
  if(itemId&&!picked())itemId=null
  updateAssetSelect();proposal=null;render(true);scheduleSave()
}
function choose(id) {
  marking=false
  selection={kind:'item',id};itemId=id;proposal=null;updateAssetSelect();inspect='object';render()
}
function chooseTarget(target) {
  if(target.kind==='item'){choose(target.id);return}
  selection=target;inspect='room'
  const sections={wall:'wall',point:'wall',opening:'opening',balcony:'balcony','roof-window':'roof-windows',element:'elements'}
  requestedSection=sections[target.kind]
  if(target.kind==='wall')wallId=target.id
  if(target.kind==='point')wallId=project.walls.find(w=>w.a===target.id||w.b===target.id)?.id
  if(target.kind==='opening'){
    openingId=target.id;wallId=project.openings.find(o=>o.id===openingId)?.wall
  }
  if(target.kind==='balcony')balconyId=target.id
  if(target.kind==='roof-window')roofWindowId=target.id
  if(target.kind==='element')elementId=target.id
  render()
}
function rotateSelection(delta){
  const object=rotatable()
  if(object)change(()=>{object.rotation=((object.rotation??0)+delta+540)%360-180})
}
function startDrag(){dragStart=structuredClone(project);dragError=null;proposal=null}
function drag(target,x,z) {
  if(!Number.isFinite(x)||!Number.isFinite(z))return
  const round=n=>Math.max(-2e5,Math.min(2e5,Math.round(n/(snapOn?50:1))*(snapOn?50:1)))
  const next=structuredClone(project)
  try{
    movePlanTarget(next,target,round(x),round(z))
    if(target.kind!=='item'&&target.kind!=='element')validateProject(next)
    if(target.kind==='opening'||target.kind==='point')verifyOpenings(next)
  }catch(error){dragError=error.message;return}
  project=next;dragError=null
  renderStage()
}
function endDrag(cancel=false){
  if(cancel&&dragStart)project=dragStart
  else if(dragStart&&JSON.stringify(dragStart)!==JSON.stringify(project)){log(dragStart);scheduleSave()}
  if(!cancel&&dragError)notice(dragError)
  dragStart=null;dragError=null
  render()
}
function setStageHint(){
  E('markers-open').setAttribute('aria-pressed',String(marking))
  E('wall-tools').setAttribute('aria-pressed',String(Boolean(wallTool)))
  $('.stage').classList.toggle('placing-marker',marking)
  $('.stage').classList.toggle('picking-wall',Boolean(wallTool))
  const prompt=marking?'Wand antippen. Esc beendet.':wallTool==='cycle'?'Wand anklicken, um die Darstellung zu wechseln.':
    wallTool==='draw'?(wallStart?'Endpunkt am Boden anklicken':'Startpunkt am Boden anklicken'):armedAsset?'Zum Platzieren in die Wohnung klicken.':''
  const tip=mode==='photo'?'WASD zum Gehen · Pfeiltasten zum Umsehen':editMode
    ?mode==='3d'?'Möbel und Bauteile ziehen':'Grüne Punkte für Wände, blaue für Türen und Fenster'
    :mode==='3d'?'Ziehen zum Drehen':'Ziehen zum Verschieben'
  if(stageHint.textContent!==(prompt||tip))stageHint.textContent=prompt||tip
  stageHint.classList.toggle('is-action',Boolean(prompt))
}
function setWallTool(tool){
  wallTool=wallTool===tool?null:tool;wallStart=null;marking=false;armedAsset=null
  inspect='room';requestedSection='wall';render()
  if(mode==='photo'&&wallTool)E('canvas-3d').focus({preventScroll:true})
}
function setWallDisplay(id,display){
  const wall=project.walls.find(w=>w.id===id)
  if(!wall)return
  wallId=id;selection={kind:'wall',id};inspect='room';requestedSection='wall'
  if(wall.display===display||(!wall.display&&display==='auto')){render();return}
  change(()=>{wall.display=display})
}
function cycleWall(id){
  if(!id){notice('Klicke eine sichtbare Wand oder wähle sie unter Raumdaten.');return}
  const display=project.walls.find(w=>w.id===id)?.display
  const next={translucent:'outline',outline:'hidden',hidden:'solid'}[display]??'translucent'
  setWallDisplay(id,next)
}
function drawWall(point){
  const inside=at=>at&&project.rooms.some(room=>intervalInside(roomPoly(project,room),at))
  if(!inside(point)){notice('Klicke auf den Boden innerhalb der Wohnung.');return}
  const rounded=point.map(value=>Math.round(value/(snapOn?50:1))*(snapOn?50:1))
  const at=inside(rounded)?rounded:point
  if(!wallStart){wallStart=at;setStageHint();renderStage();return}
  const idBefore=wallId
  if(change(()=>{
    const wall=addPartition(project,wallStart,at)
    wallId=wall.id;selection={kind:'wall',id:wall.id};inspect='room';requestedSection='wall'
  })){
    wallTool=null;wallStart=null;setStageHint();renderInspector();renderStage()
    notice('Freie Wand angelegt. Ihre Maße kannst du unter Raumdaten ändern.')
  }else wallId=idBefore
}
function removeFreeWall(){
  const wall=project.walls.find(w=>w.id===wallId&&w.custom)
  if(!wall)return
  if(project.openings.some(o=>o.wall===wall.id)||project.markers?.some(mark=>mark.wall===wall.id)||
    project.layouts.some(layout=>layout.items.some(item=>item.mount?.wall===wall.id))){
    notice('Löse zuerst die Öffnungen, Markierungen oder Möbel von dieser Wand.');return
  }
  change(()=>{
    project.walls=project.walls.filter(w=>w!==wall)
    for(const point of [wall.a,wall.b]){
      if(!project.walls.some(w=>w.a===point||w.b===point)&&!project.rooms.some(room=>room.points.includes(point)))delete project.points[point]
    }
    selection=null;wallId=project.walls[0]?.id
  })
}
function syncPhotoLens(value){
  E('photo-lens').value=value
  E('photo-lens').setAttribute('aria-valuetext',value+' Millimeter')
  E('photo-lens-value').value=value+' mm'
}
function fitPhoto(reset=false){
  if(reset){syncPhotoLens(19);three.setLens(19)}
  three.fitPhoto(project,project.rooms.find(r=>r.id===photoRoomId))
}
function frameMode(requested,{fit=false}={}) {
  const wasPhoto=mode==='photo'
  mode=requested!=='2d'&&three?requested:'2d'
  const photo=mode==='photo'
  E('stage-view').dataset.mode=mode
  if(mode!=='3d')three?.stopTour()
  E('tour-toggle').hidden=mode!=='3d'
  E('model-save').hidden=mode!=='3d'
  E('section-toggle').hidden=mode!=='3d'
  E('canvas-3d').hidden=mode==='2d'
  E('canvas-3d').setAttribute('aria-label',photo?'Innenansicht auf Augenhöhe':'3D-Ansicht der Wohnung')
  E('canvas-2d').hidden=mode!=='2d'
  E('view-menu').open=false
  for(const id of ['planning-options','focus-room','planning-zoom'])E(id).hidden=photo
  for(const id of ['photo-light','photo-room','photo-controls'])E(id).hidden=!photo
  E('rotation-bar').hidden=photo||!rotatable()
  for(const name of ['2d','3d','photo']){
    E('switch-'+name).classList.toggle('current',mode===name)
    E('switch-'+name).setAttribute('aria-pressed',mode===name)
  }
  if(photo!==wasPhoto){
    three.setPhoto(photo)
    three.setDaylight(photo?(currentSun??studioLight):currentSun)
  }
  if(photo){if(!wasPhoto&&focusRoomId)photoRoomId=focusRoomId;fitPhoto()}
  setStageHint();renderStage();syncRoomButtons()
  if(!photo&&(fit||focusRoomId))currentView()?.fit(project,focusRoom())
  else currentView()?.resize()
}
function renderStage(){
  if(mode==='2d')plan.update(project,itemId,roofOn,editMode,selection)
  else three?.update(project,itemId,roofOn,mode==='3d'&&editMode,selection)
}
function render(fit=false){
  if(armedAsset&&!assetOf(armedAsset))armedAsset=null
  setStageHint()
  renderMarkerPins()
  renderStage()
  if(fit){
    plan.fit(project,focusRoom());three?.fit(project,focusRoom())
    if(mode==='photo')fitPhoto()
  }
  const selector=E('focus-room')
  selector.innerHTML='<option value="">Ganze Wohnung</option>'+project.rooms.map(r=>'<option value="'+esc(r.id)+'">'+label(r.name)+'</option>').join('')
  selector.value=focusRoom()?.id??''
  const cameraRoom=E('photo-room')
  if(!project.rooms.some(room=>room.id===photoRoomId))photoRoomId=(project.rooms.find(room=>room.id==='living')??project.rooms[0]).id
  cameraRoom.innerHTML=project.rooms.map(room=>'<option value="'+esc(room.id)+'">'+label(room.name)+'</option>').join('')
  cameraRoom.value=photoRoomId
  const name=project.name
  E('project-name').textContent=name
  document.title=name
  E('roof-toggle').setAttribute('aria-pressed',String(roofOn))
  E('section-toggle').disabled=editMode||roofOn
  E('edit-toggle').setAttribute('aria-pressed',String(editMode))
  E('stage-view').classList.toggle('editing',editMode)
  E('status-toggle').setAttribute('aria-pressed',String(project.showStatus!==false))
  E('rotation-bar').hidden=mode==='photo'||!rotatable()
  renderLayouts()
  const conflicts=summaryFindings(activeLayout(project)).filter(f=>f.issues.length).length
  const status=E('scene-status')
  status.hidden=!conflicts
  status.querySelector('span').textContent=`${conflicts} ${conflicts===1?'Konflikt':'Konflikte'}`
  E('undo').disabled=!recover.length
  E('redo').disabled=!foresee.length
  renderInspector()
  renderLibrary()
}
let layoutMarkup=''
function renderLayouts(){
  const list=E('layouts'), focused=document.activeElement?.dataset.layout
  const suggest=!STUDIO_PORTABLE&&project.origin==='schematic'&&!project.layouts.some(l=>l.id==='studio')&&project.layouts.length<25&&project.assets.length<=110&&project.walls.some(w=>w.id==='bedroom-north')&&!project.assets.some(a=>a.id.startsWith('studio-'))
  const markup=(suggest?'<button data-layout="studio" title="Studio als zusätzliche Variante anlegen">+ Studio</button>':'')+project.layouts.map(({id,name})=>`<button data-layout="${esc(id)}" title="${label(name)}">${label(name)}</button>`).join('')
  if(markup!==layoutMarkup){list.innerHTML=markup;layoutMarkup=markup}
  for(const button of list.children){
    const active=button.dataset.layout===project.active
    button.classList.toggle('current',active);button.setAttribute('aria-pressed',String(active))
    if(button.dataset.layout===focused&&document.activeElement!==button)button.focus({preventScroll:true})
    if(!active)continue
    const a=button.getBoundingClientRect(), b=list.getBoundingClientRect()
    if(a.left<b.left)list.scrollLeft+=a.left-b.left-4
    if(a.right>b.right)list.scrollLeft+=a.right-b.right+4
    if(a.top<b.top)list.scrollTop+=a.top-b.top-4
    if(a.bottom>b.bottom)list.scrollTop+=a.bottom-b.bottom+4
  }
}
function cardPicture(asset) {
  return asset.image?`<img src="${esc(asset.image)}" alt="" decoding="async" draggable="false">`:`<canvas width="100" height="96" data-thumb="${esc(asset.id)}" aria-hidden="true"></canvas>`
}
const tileObserver=three&&new IntersectionObserver(entries=>{
  for(const entry of entries){
    if(!entry.isIntersecting)continue
    tileObserver.unobserve(entry.target)
    const canvas=entry.target
    const a=assetOf(canvas.dataset.thumb)
    if(canvas.isConnected&&known(a))three.catalogPreview(canvas,a)
  }
},{root:E('library-cards'),rootMargin:'0px 120px'})
function drawThumbnails(el) {
  if(el===libraryCards)tileObserver?.disconnect()
  for(const c of el.querySelectorAll('canvas[data-thumb]')){
    const a=assetOf(c.dataset.thumb)
    if(!a)continue
    thumbnail(c,a)
    if(el===libraryCards)tileObserver?.observe(c)
    else if(three&&known(a))three.catalogPreview(c,a)
  }
}
const libraryCards=E('library-cards')
function syncLibraryNavigation(){
  const {scrollLeft,scrollWidth,clientWidth}=libraryCards
  E('library-back').disabled=scrollLeft<=1
  E('library-forward').disabled=scrollLeft+clientWidth>=scrollWidth-1
}
let previousCards=[]
function renderLibrary(){
  const list=libraryCards
  const search=displayText(E('inventory-search').value.trim()).toLocaleLowerCase('de')
  const category=E('category-filter').value, status=E('status-filter').value
  const matching=project.assets.filter(a=>(!status||inventoryStatus(a)===status)&&(!category||categoryOf(a)===category)&&
    (!search||[a.name,a.manufacturer,a.model,kinds[a.kind],categories[categoryOf(a)]].filter(Boolean).map(displayText).join(' ').toLocaleLowerCase('de').includes(search)))
  const count=E('library-summary'), summary=matching.length===project.assets.length?`${matching.length}`:`${matching.length} von ${project.assets.length}`
  if(count.textContent!==summary)count.textContent=summary
  const cards=matching.map(a=>[a.id,a.name,a.kind,a.color,a.image,inventoryStatus(a),...sizes(a),a.plant?.potColor,a.plant?.leafColor,a.light?.type])
  const selected=inspect==='object'?currentAsset()?.id:null
  const updateSelection=()=>{
    for(const card of list.querySelectorAll('[data-asset]')){
      const active=String(card.dataset.asset===selected)
      if(card.getAttribute('aria-pressed')!==active)card.setAttribute('aria-pressed',active)
    }
  }
  if(list.firstElementChild&&cards.length===previousCards.length&&cards.every((values,i)=>values.every((v,j)=>v===previousCards[i][j]))){updateSelection();return}
  previousCards=cards
  const left=list.scrollLeft
  list.innerHTML=matching.map(a=>{
    const status=inventoryStatus(a), draggable=known(a)&&status!=='excluded'
    return `<button class="asset-card" data-asset="${esc(a.id)}" aria-pressed="${a.id===selected}" draggable="${draggable}" title="${label(a.name)} · ${statuses[status]}${draggable?' (ins Modell ziehen)':''}">
      <span class="asset-media-tile" aria-hidden="true">${cardPicture(a)}</span><span class="asset-info"><strong>${label(a.name)}</strong>
      <small>${plainSize(a)}</small></span></button>`
  }).join('')||'<p>Keine passenden Inventareinträge.</p>'
  drawThumbnails(list)
  list.scrollLeft=left
  syncLibraryNavigation()
}
function field(label,key,value,unit='mm',group='item-field',step=1){
  return `<label class="small-field"><span>${esc(label)}</span><span class="input-shell"><input type="number" aria-label="${esc(label)}" data-${group}="${esc(key)}" value="${esc(value)}" step="${step}"><span class="unit">${unit}</span></span></label>`
}
function selectField(caption,key,values,current,group){
  return `<label class="small-field"><span>${esc(caption)}</span><select aria-label="${esc(caption)}" data-${group}="${key}">${values.map(([v,name])=>`<option value="${esc(v)}"${String(v)===String(current)?' selected':''}>${label(name)}</option>`).join('')}</select></label>`
}
function button(label,action,ico,classes='quiet') {
  return `<button class="${classes}" data-action="${action}">${ico?icon(ico):''}${esc(label)}</button>`
}
function shootingPanel(){
  if(STUDIO_PORTABLE||project.origin!=='schematic')return ''
  if(project.active!==shootingLayoutId){
    const saved=project.layouts.some(layout=>layout.id===shootingLayoutId)
    const seed=project.layouts.find(layout=>layout.id==='baseline')??activeLayout(project)
    return `<section class="shooting-panel">
      <h3>Drehvorschlag</h3>
      <p>Porträt am West-Erker, Kaffee im Hoflicht und eine Einstellung unter der Dachschräge.${saved?'':` Grundlage ist die Variante „${label(seed.name)}“.`}</p>
      <button type="button" class="quiet outline" data-shooting="open">${icon('camera')}${saved?'Variante öffnen':'Als Variante anlegen'}</button>
    </section>`
  }
  const setups=availableShootingSetups(project)
  return `<section class="shooting-panel">
    <h3>Drehvorschlag</h3>
    <p>Vorschläge mit geschätzten Maßen, Materialien und Lichtwerten. Die Sonne folgt Datum und Grundriss. Der Vorhang zeigt die Stoffwirkung als Vorschau.</p>
    <div class="item-actions shooting-presets" role="group" aria-label="Licht für den Drehvorschlag">
      <button type="button" class="quiet outline" data-shooting="day">Tageslicht</button>
      <button type="button" class="quiet outline" data-shooting="home">Wohnabend</button>
      <button type="button" class="quiet outline" data-shooting="filming">Drehabend</button>
    </div>
    ${setups.map(setup=>`<details class="geometry" ${shootingSetupId===setup.id?'open':''}>
      <summary>${label(setup.label)}</summary>
      <p>${esc(setup.note)}</p>
      <button type="button" class="quiet outline" data-shooting-camera="${esc(setup.id)}" ${!three?'disabled title="WebGL 2 ist nicht verfügbar"':''}>${icon('camera')}Kamera zeigen</button>
    </details>`).join('')||'<p>Die gespeicherten Blickpunkte passen nicht mehr in diesen Grundriss.</p>'}
  </section>`
}

function openShootingLayout(){
  let skipped=[]
  const ok=change(()=>{
    skipped=addShootingLayout(project)
    project.active=shootingLayoutId
    inspect='light';selection=null;itemId=null;assetId=null
  })
  if(ok&&skipped.length)notice('Für diese Vorschläge fehlt ein passender Platz: '+skipped.join(', '))
}
function showShootingCamera(id){
  const setup=availableShootingSetups(project).find(shot=>shot.id===id)
  if(!setup||!three)return
  const stand=makeInteriorNavigation(project).stand([setup.eye[0],setup.eye[2]])
  photoRoomId=setup.room
  shootingSetupId=id
  frameMode('photo')
  if(stand?.room===setup.room){
    three.setPhotoView({...setup,eye:[setup.eye[0],Math.min(setup.eye[1],stand.eye[1]),setup.eye[2]]})
    syncPhotoLens(setup.lens)
  }else notice('Die vorgeschlagene Kameraposition ist belegt. Der Rundgang zeigt stattdessen den Raum.')
  renderInspector()
}
function showShootingLight(scene){
  if(!change(()=>applyShootingLights(project,scene)))return
  const setup=availableShootingSetups(project).find(shot=>shot.id===shootingSetupId)
  if(scene==='day'&&setup)sunPanel.focusSpot(setup.id,setup.minute)
  else sunPanel.preset(scene==='day'?'day':'night')
}

function renderInspector(){
  for(const tab of document.querySelectorAll('[data-tab]')){
    const current=tab.dataset.tab===inspect
    tab.classList.toggle('current',current);tab.setAttribute('aria-pressed',current)
  }
  if(inspect==='light'){
    const open=ui.querySelector('.light-fixtures')?.open??project.active!==shootingLayoutId
    sunPanel.mount(ui)
    const lamps=activeLayout(project).items.flatMap(i=>{
      const a=assetOf(i.asset)
      return lightFor(a)&&inventoryStatus(a)!=='excluded'?[lampControls(i,a)]:[]
    })
    ui.insertAdjacentHTML('afterbegin',shootingPanel()+`<details class="geometry light-fixtures" ${open?'open':''}><summary>Leuchten in dieser Variante</summary>${lamps.join('')||'<p>Platziere eine Leuchte aus dem Inventar.</p>'}</details>`)
    return
  }
  sunPanel.unmount()
  sunPanel.refresh()
  if(inspect==='room'){renderRoom();return}
  if(inspect==='checks'){renderChecks();return}
  if(inspect==='markers'){renderMarkerPanel();return}
  const item=picked(),asset=currentAsset()
  if(!asset){ui.innerHTML='<h3>Objekt auswählen</h3><p class="empty-object">Klicke auf ein Möbel in der Wohnung oder in der Bibliothek.</p>';return}
  const expanded=new Set([...ui.querySelectorAll('details[open][data-inventory-section]')].map(el=>el.dataset.inventorySection))
  const badge=exactLabel[asset.exact]??'Identität offen'
  const status=inventoryStatus(asset), blocked=status==='excluded', physical=properties(asset)
  const placed=activeLayout(project).items.filter(i=>i.asset===asset.id).length
  const type=kinds[asset.kind]??asset.kind
  const header=`<div class="item-head">${cardPicture(asset)}<div><h3>${label(asset.name)}</h3>${type!==asset.name?`<p>${label(type)}</p>`:''}</div></div>
    <div class="inline-fields two">${selectField('Status','acquisition',Object.entries(statuses),status,'inventory-field')}
    ${placed>1?`<div class="placement-count">${placed} platziert</div>`:''}</div>`
  const evidence=`<ul class="evidence-stack">${dimensions.map(f=>{const data=asset.evidence[f]
    const source=link(data.source,displayText(evidenceNames[data.status]))||label([evidenceNames[data.status],data.source].filter(Boolean).join(', '))
    return `<li title="${label(data.detail)}"><span>${fieldLabels[f]}</span><strong>${data.value?mm(data.value):'Offen'}, ${source}</strong></li>`}).join('')}</ul>`
  const price=asset.price?.currency==='EUR'&&Number.isFinite(asset.price.amount)?`<p class="quote-source">${money.format(asset.price.amount)} (${asset.price.source==='seller'?'Inseratspreis vom':'geprüft am'} ${esc(asset.price.date)})</p>`:''
  const conflicts=(Array.isArray(asset.conflicts)&&asset.conflicts.length)?`<p class="context-text">Widerspruch in der Quelle. ${asset.conflicts.map(c=>esc((fieldLabels[c?.field]??'Maß')+': '+(Array.isArray(c?.values)?c.values.map(mm).join(' / '):'offen'))).join(', ')}</p>`:''
  const metadata=`<details class="geometry" data-inventory-section="sources"><summary>Quellen und Fotos</summary><p>${label(badge)}</p>${evidence}${price}${conflicts}
    ${asset.model||asset.manufacturer?`<p>${label([asset.manufacturer,asset.model].filter(Boolean).join(', '))}</p>`:''}
    ${link(asset.source,'Produktseite')}${(asset.files??[]).map(file=>`<button type="button" class="quiet file-link" data-reference="${esc(file.id)}">${esc(file.name)}</button>`).join('')}</details>`
  const mainActions=`<div class="item-actions">${button('Bearbeiten','edit-asset','sliders','quiet outline')}${known(asset)?button('3D-Vorschau','preview-asset','cube'):''}</div>`
  const inventoryActions=`<details class="geometry" data-inventory-section="manage"><summary>Inventar verwalten</summary><div class="item-actions">${button('Inventar duplizieren','copy-asset','copy')}${button('Aus Inventar löschen','delete-asset','trash','quiet remove')}</div></details>`
  const mountButtons=item&&mountControls(item)
  if(!item){
    const mount=preferredMount(asset)
    ui.innerHTML=header+`<div class="item-actions">${button('Im Raum platzieren','place','plus','primary')}${button('Im Modell positionieren','arm-placement','plan')}</div>`+
      (mount!=='floor'?`<p class="context-text">Montage: ${esc(mounts[mount])}</p>`:'')+
      mainActions+metadata+inventoryActions
    for(const action of ['place','arm-placement'])ui.querySelector(`[data-action="${action}"]`).disabled=!known(asset)||blocked
  }else{
    const f=findingsFor(project,item),light=lightFor(asset)
    const summary=blocked?'Ausgeblendet':f.issues.length?`${f.issues.length} ${f.issues.length===1?'Konflikt':'Konflikte'}`:'Platzierung frei'
    const taller=f.clearance===null?'':f.clearance<0?`${mm(-f.clearance)} in der Dachschräge`:`${mm(f.clearance)} Luft bis zur Decke`
    const issueNames=f.issues.filter(j=>j.type!=='roof').map(j=>j.name)
    const coordinates=item.mount?.type==='wall'?
      field('Unterkante','y',item.y??1450)+field('Wandposition','mountAt',Math.round(item.mount.at*1000)/10,'%','item-field',.1):
      item.mount?.target?
        field('Seitlich','mountX',Math.round(item.mount.x))+(item.mount.type==='surface'?field('Nach vorn','mountZ',Math.round(item.mount.z)):''):
        field('X','x',item.x)+field('Z','z',item.z)+(item.mount?'':field('Unterkante','y',item.y??0))
    const partControl=physical.components.length?`<label class="small-field motion-control">Bewegliche Teile öffnen
      <input type="range" min="0" max="100" step="5" value="${Math.round((item.opened??0)*100)}" data-item-field="opened"></label>`:''
    ui.innerHTML=header+`<fieldset class="fieldset"><legend>Maße</legend><div class="inline-fields">${dimensions.map(key=>field(fieldLabels[key],key,asset.evidence[key].value,'mm','asset-field')).join('')}</div></fieldset>
      ${partControl}${light?lampControls(item,asset):''}
      ${f.issues.length||blocked?`<div class="notice warn">${icon('warning')}<div><strong>${summary}</strong><small>${label([taller,...issueNames].filter(Boolean).join(', '))}</small></div></div>`:''}
      ${mainActions}
      <details class="geometry" data-inventory-section="position"><summary>Position und Montage</summary><div class="inline-fields two">${coordinates}${field('Drehung','rotation',item.rotation,'°')}</div>${mountButtons}
      ${!f.issues.length&&taller?`<p>${label(taller)}</p>`:''}
      <div class="item-actions">${button('90° drehen','rotate','rotate')}${button('Platzierung duplizieren','duplicate','copy')}${button('Aus Raum entfernen','remove','trash','quiet remove')}</div></details>
      ${f.issues.length&&!item.mount?`<div class="item-actions">${button('Freie Position suchen','suggest','fit')}</div>`:''}
      ${proposal?`<div class="notice">${icon('info')}<div><strong>Vorschlag ${mm(proposal.distance)} entfernt</strong><small>X ${mm(proposal.x)}, Z ${mm(proposal.z)}</small>${button('Anwenden','apply-suggestion','check-circle')}${button('Verwerfen','discard-suggestion','x')}</div></div>`:''}
      ${metadata}${inventoryActions}`
  }
  for(const section of ui.querySelectorAll('[data-inventory-section]'))section.open=expanded.has(section.dataset.inventorySection)
  drawThumbnails(ui)
}

function mountControls(item){
  const type=item.mount?.type??'floor', pose=itemPose(project,item)
  const surfaces=['surface','edge'].includes(type)?mountingTargets(project,item):[]
  const alt=type==='wall'?selectField('Wand','mountTarget',project.walls.map(w=>[w.id,w.name]),item.mount.wall,'inventory-field')+
    selectField('Wandseite','mountSide',[[1,'A'],[-1,'B']],item.mount.side,'inventory-field'):
    surfaces.length?selectField('Ablage','mountTarget',surfaces.map(s=>[s.key,s.name]),item.mount.target,'inventory-field')+
    (type==='edge'?selectField('Tischseite','mountSide',[[1,'Vorn'],[-1,'Hinten']],item.mount.side,'inventory-field'):''):''
  return `<div class="inline-fields two">${selectField('Befestigung','mountType',Object.entries(mounts),type,'inventory-field')}${alt}</div>
    ${item.mount?`<small>Unterkante ${mm(pose.y)}, X ${mm(pose.x)}, Z ${mm(pose.z)}</small>`:''}`
}

function lampControls(item,asset){
  const l=lightFor(asset), on=item.lightOn??l.on
  return `<div class="lamp-control"><label class="sun-check"><input type="checkbox" data-lamp-on="${esc(item.id)}"${on?' checked':''}> ${label(asset.name)} an</label>
    ${l.dimmable?`<label class="small-field">Helligkeit (${item.brightness??l.brightness} %)<input type="range" min="0" max="100" step="5" value="${item.brightness??l.brightness}" data-lamp-brightness="${esc(item.id)}"></label>`:''}</div>`
}
const markerLayer=E('wall-markers')

function addMarker(anchor){
  if(!anchor){notice('Tippe auf eine sichtbare Wand.');return}
  if((project.markers??[]).length>=100){notice('Es sind bis zu 100 Wandmarkierungen möglich.');return}
  marking=false
  change(()=>{
    project.markers??=[]
    const id=project.markerSequence??(Math.max(0,...project.markers.map(m=>m.id))+1)
    project.markerSequence=id+1
    project.markers.push({...anchor,id,note:''})
    markerId=id;inspect='markers'
  })
  E('marker-note')?.focus()
}
function toggleMarking(){
  marking=!marking;armedAsset=null;wallTool=null;wallStart=null;inspect='markers'
  setStageHint();renderInspector();renderStage()
}
function renderMarkerPins(){
  markerLayer.innerHTML=(project.markers??[]).map(mark=>{
    const wall=project.walls.find(w=>w.id===mark.wall)
    return '<button hidden class="marker-pin" id="markierung-'+mark.id+'" data-mark-pin="'+mark.id+
      '" aria-label="Markierung '+mark.id+', '+label(wall.name)+'" title="'+label(markerReference(project,mark))+
      '" aria-pressed="'+(markerId===mark.id)+'">'+mark.id+'</button>'
  }).join('')
}
function positionMarkers(points){
  for(const pin of markerLayer.children){
    const point=points.get(Number(pin.dataset.markPin))
    pin.hidden=!point
    if(point){pin.style.left=point[0]+'px';pin.style.top=point[1]+'px'}
  }
}
function selectMarker(id,show){
  const mark=project.markers?.find(m=>m.id===id)
  if(!mark)return
  markerId=id;marking=false;inspect='markers'
  if(show){
    const room=markerRoom(project,mark)
    if(mode==='photo'){photoRoomId=room?.id??photoRoomId;fitPhoto();three.aimMarker(project,mark)}
    else if(mode==='2d'){focusRoomId=room?.id??'';plan.fit(project,room)}
    else{focusRoomId=room?.id??'';three.fit(project,room)}
  }
  render()
}
function openMarkerHash(){
  const match=location.hash.match(/^#markierung-(\d+)$/)
  if(match&&project.markers?.some(mark=>mark.id===Number(match[1]))){
    frameMode('2d');selectMarker(Number(match[1]),true)
  }
}
function renderMarkerPanel(){
  const list=project.markers??[], selected=list.find(m=>m.id===markerId)
  ui.innerHTML='<div class="marker-heading"><h3>Markierungen</h3>'+
    button(marking?'Beenden':'Neue Markierung','marker-add','pin',marking?'quiet outline':'primary')+'</div>'+
    (list.length?'<div class="marker-list">'+list.map(mark=>{
      const wall=project.walls.find(w=>w.id===mark.wall)
      return '<button class="check-row" data-marker-show="'+mark.id+'" aria-pressed="'+(mark===selected)+
        '"><span class="marker-number">'+mark.id+'</span><span>'+label(wall.name)+'</span></button>'
    }).join('')+'</div>':'')+
    (selected?'<div class="marker-detail"><label class="small-field">Notiz zu Markierung '+selected.id+' <textarea id="marker-note" maxlength="500" rows="2">'+esc(selected.note)+'</textarea></label>'+
      '<div class="item-actions">'+button('Referenz kopieren','marker-copy','copy')+button('Wand öffnen','marker-wall','wall')+
      button('Entfernen','marker-remove','x','quiet remove')+'</div></div>':'')
  if(selected){
    const control=E('marker-note')
    let edited=false
    control.onblur=()=>{edited=false}
    control.oninput=()=>{
      const note=control.value.trim().slice(0,500)
      if(selected.note===note)return
      if(!edited){log(structuredClone(project));edited=true}
      selected.note=note
      E('undo').disabled=false;E('redo').disabled=true;scheduleSave()
      const ref=displayText(markerReference(project,selected))
      const pin=E('markierung-'+selected.id);if(pin)pin.title=ref
    }
  }
}
E('markers-open').onclick=()=>{
  if(inspect==='markers')toggleMarking()
  else{inspect='markers';toggleMarking()}
}
markerLayer.addEventListener('click',e=>{
  const pin=e.target.closest('[data-mark-pin]')
  if(pin)selectMarker(Number(pin.dataset.markPin),false)
})
ui.addEventListener('click',async e=>{
  const row=e.target.closest('[data-marker-show]')
  if(row)selectMarker(Number(row.dataset.markerShow),true)
  const action=e.target.closest('[data-action]')?.dataset.action
  if(action==='marker-add'){toggleMarking();return}
  const mark=project.markers?.find(m=>m.id===markerId)
  if(!mark)return
  if(action==='marker-wall'){marking=false;chooseTarget({kind:'wall',id:mark.wall})}
  if(action==='marker-remove')change(()=>{project.markers=project.markers.filter(m=>m!==mark);markerId=null})
  if(action==='marker-copy'){
    const url=new URL(location.href);url.searchParams.set('flat',storageKey);url.hash='markierung-'+mark.id
    const ref=displayText(markerReference(project,mark))+'\n'+url.href
    try{await navigator.clipboard.writeText(ref);notice('Markierungsreferenz kopiert.')}
    catch{openDialog('Markierungsreferenz','<textarea rows="5" class="marker-copy" readonly>'+esc(ref)+'</textarea>');dialogContent.querySelector('textarea').select()}
  }
})

function syncRoomButtons(){
  const focused=mode==='photo'?photoRoomId:focusRoomId
  for(const path of ui.querySelectorAll('[data-map-room]'))path.classList.toggle('focused',path.dataset.mapRoom===focused)
  for(const row of ui.querySelectorAll('[data-room-focus]')){
    row.setAttribute('aria-pressed',String(row.dataset.roomFocus===focused))
  }
}
function setRoomFocus(id){
  if(mode==='photo'){
    photoRoomId=id
    E('photo-room').value=id
    fitPhoto();E('canvas-3d').focus({preventScroll:true})
  }else{
    focusRoomId=id
    E('focus-room').value=id
    currentView()?.fit(project,focusRoom())
  }
  syncRoomButtons()
}
function roomIcon(name){
  return [/wohn|living/i,/küch|kitchen/i,/schlaf|bed/i,/bad|bath|wc/i,/flur|hall/i,/abstell|storage/i].reduce((result,re,i)=>re.test(name)?['sofa','kitchen','bed','bath','door','storage'][i]:result,'plan')
}
function miniPlan(p){
  const b=bounds(scenePoints(p)), width=b.right-b.left, depth=b.back-b.front, pad=Math.max(width,depth)*.054
  const lines=p.walls.map(w=>'<path d="M'+p.points[w.a]+' L'+p.points[w.b]+'" stroke-width="'+w.thickness+'"/>').join('')
  const openings=p.openings.map(o=>{
    const f=wallFrame(p,p.walls.find(w=>w.id===o.wall))
    const pt=t=>f.a.map((v,i)=>v+t*f.dir[i])
    return '<path d="M'+pt(o.at-o.width/2)+' L'+pt(o.at+o.width/2)+'" stroke-width="'+(p.walls.find(w=>w.id===o.wall).thickness+40)+'"/>'
  }).join('')
  return `<svg viewBox="${b.left-pad} ${b.front-pad} ${width+pad*2} ${depth+pad*2}" aria-label="Grundriss">
    ${p.balconies.map(b=>`<polygon points="${b.polygon.join(' ')}" fill="none" stroke="var(--muted)" stroke-width="65"/>`).join('')}
    ${p.rooms.map(r=>`<polygon data-map-room="${esc(r.id)}" points="${roomPoly(p,r).join(' ')}"><title>${label(r.name)}</title></polygon>`).join('')}
    <g pointer-events="none" stroke="currentColor" stroke-linecap="square">${lines}</g>
    <g pointer-events="none" stroke="var(--white)">${openings}</g></svg>`
}
function renderRoom(){
  const wasOpen=new Set([...ui.querySelectorAll('details[open]')].map(d=>d.dataset.section))
  const opened=section=>wasOpen.has(section)||requestedSection===section?' open':''
  const p=project, roof=p.roof
  const heights=Object.values(p.points).map(v=>ceilingHeight(p,v))
  const wall=p.walls.find(w=>w.id===wallId)??p.walls[0];wallId=wall?.id
  const o=p.openings.find(a=>a.id===openingId)??p.openings[0];openingId=o?.id
  const b=p.balconies.find(a=>a.id===balconyId)??p.balconies[0];balconyId=b?.id
  const roofWindow=p.roofWindows?.find(x=>x.id===roofWindowId)??p.roofWindows?.[0];roofWindowId=roofWindow?.id
  const element=p.elements?.find(x=>x.id===elementId)??p.elements?.[0];elementId=element?.id
  const inner=canExtend(p)&&p.walls.filter(w=>!w.custom).every(w=>w.thickness===p.wallSize)
  const rooms=p.rooms.map(room=>{
    const poly=roomPoly(p,room),b=bounds(poly)
    return {room,size:inner?(b.right-b.left-p.wallSize)*(b.back-b.front-p.wallSize)/1e6:area(poly)}
  })
  const basis=inner?'Innenfläche':'Modellfläche entlang der Wandachsen'
  const total=rooms.reduce((sum,{size})=>sum+size,0)
  const source=`<details class="geometry" data-section="source"${opened('source')}><summary>Grundrissquelle</summary>
    ${p.geometryNote?`<p>${label(p.geometryNote)}</p>`:''}
    <p>${basis} insgesamt ${areaFormat.format(total)} m².</p></details>`
  const zoneUi=(roof.zones??[]).map(zone=>{
    const r=p.rooms.find(r=>r.id===zone.room), right=bounds(roomPoly(p,r)).right
    return `<details class="geometry" data-section="roof-${esc(zone.room)}"${opened('roof-'+zone.room)}><summary>Dachschräge im ${label(r.name)}</summary><div class="inline-fields two">${field('Höhe an rechter Wand',zone.room+':height',Math.round(zone.base+zone.rx*right),'mm','zone-field')}${field('Steigung X',zone.room+':rx',zone.rx*100,'%','zone-field',.1)}</div><p>Geschätztes Profil. Dachfenster separat verschiebbar.</p></details>`
  }).join('')
  const roofControls=`<details class="geometry" data-section="roof"${opened('roof')}><summary>${roof.room?'Dachschräge im Schlafzimmer':'Deckenhöhe und Neigung'}</summary><div class="inline-fields two">${field(roof.room?'Höhe bei 0/0':'Deckenhöhe','base',roof.base,'mm','roof-field')}${roof.room?field('Volle Deckenhöhe','level',roof.level,'mm','roof-field'):''}${field('Steigung X','rx',+(roof.rx*100).toFixed(2),'%','roof-field',.1)}${field('Steigung Z','rz',+(roof.rz*100).toFixed(2),'%','roof-field',.1)}</div><p>${mm(Math.min(...heights))} bis ${mm(Math.max(...heights))} (${label(evidenceNames[roof.source]??roof.source)})</p><label class="small-field">Messbeleg <input aria-label="Messbeleg der Dachfläche" data-roof-note value="${esc(roof.note)}"></label></details>`
  const objectFields=(obj,tag)=>`<div class="inline-fields two">${[['x','Mitte X'],['z','Mitte Z'],['width','Breite X'],['depth','Tiefe Z'],...(tag==='element-field'?[['bottom','Unterkante'],['height','Höhe'],['rotation','Drehung']]:[])].map(([id,label])=>field(label,id,obj[id]??0,id==='rotation'?'°':'mm',tag)).join('')}</div>`
  const roofWindowsUi=roofWindow?`<details class="geometry" data-section="roof-windows"${opened('roof-windows')}><summary>Dachfenster</summary>${selectField('Fenster','pick',p.roofWindows.map(x=>[x.id,x.name]),roofWindow.id,'roof-window-field')}${objectFields(roofWindow,'roof-window-field')}<p>Lage und Maße vorläufig.</p></details>`:''
  const elementsUi=element?`<details class="geometry" data-section="elements"${opened('elements')}><summary>Bauteile</summary>${selectField('Bauteil','pick',p.elements.map(x=>[x.id,x.name]),element.id,'element-field')}${objectFields(element,'element-field')}<label><input type="checkbox" data-element-visible ${element.visible?'checked':''}> In der Szene anzeigen</label><p>${label(element.note)}</p></details>`:''
  const wallTools=`<div class="wall-editor-actions"><button type="button" class="quiet outline" data-wall-tool="cycle" aria-pressed="${wallTool==='cycle'}">${icon('wall')} Wandklick</button><button type="button" class="quiet outline" data-wall-tool="draw" aria-pressed="${wallTool==='draw'}">${icon('plus')} Freie Wand</button></div>`
  const wallFields=wall?`${selectField('Wand','pick',p.walls.map(w=>[w.id,w.name]),wall.id,'wall-field')}
    <div class="wall-display-options" role="group" aria-label="Wanddarstellung">${Object.entries(wallDisplays).map(([key,label])=>`<button type="button" class="quiet outline" data-wall-display="${key}" aria-pressed="${key===(wall.display??'auto')}">${label}</button>`).join('')}</div>
    ${wall.custom?`<label class="small-field">Name <input data-wall-field="name" maxlength="180" value="${esc(wall.name)}"></label>`:''}
    <div class="inline-fields two">${field('Wandlänge','length',Math.round(wallFrame(p,wall).length),'mm','wall-field')}${field('Wandstärke','thickness',wall.thickness,'mm','wall-field')}${wall.custom?field('Höhe (leer = Decke)','height',wall.height,'mm','wall-field'):''}</div>
    <details class="geometry wall-endpoints"><summary>Wandpunkte</summary><div class="inline-fields two">${['ax','az','bx','bz'].map((key,i)=>field(['Start X','Start Z','Ende X','Ende Z'][i],key,p.points[wall[key[0]]][i%2],'mm','wall-field')).join('')}</div>
    <p>${wall.custom?'Freie Endpunkte.':'Gemeinsame Ecken werden mit verschoben.'}</p></details>
    ${wall.custom?'<button type="button" class="quiet remove" id="remove-free-wall">Freie Wand entfernen</button>':(wall.display??'auto')==='auto'?`<label class="sun-check"><input type="checkbox" data-wall-full ${wall.fullHeight?'checked':''}> In der 3D-Übersicht in voller Höhe</label>`:''}`:''
  const wallUi=`<details class="geometry" data-section="wall"${opened('wall')}><summary>Wände</summary>${wallTools}${wallFields}</details>`
  const openingUi=o?`<details class="geometry" data-section="opening"${opened('opening')}><summary>Türen und Fenster</summary>${selectField('Öffnung','pick',p.openings.map(a=>[a.id,a.name]),o.id,'opening-field')}<div class="inline-fields two">${field('Mitte ab Wandstart','at',Math.round(o.at),'mm','opening-field')}${field('Breite','width',o.width,'mm','opening-field')}${field('Höhe','height',o.height,'mm','opening-field')}${field('Brüstung','sill',o.sill,'mm','opening-field')}${field('Geländerhöhe (0 = aus)','guardHeight',o.guardHeight??0,'mm','opening-field')}</div><div class="inline-fields two">${selectField('Bewegung','motion',[['hinged','Drehflügel'],['sliding','Schiebetür'],['fixed',o.type==='door'&&p.origin==='schematic'?'Anschlag offen':'Fest']],o.motion,'opening-field')}${selectField('Flügel','leaves',[[1,'Einflügelig'],[2,'Zweiflügelig']],o.leaves??1,'opening-field')}${selectField('Anschlag','hinge',[['left','Wandstart'],['right','Wandende']],o.hinge,'opening-field')}${selectField('Schwenkseite','side',[[1,'Links der Wand'],[-1,'Rechts der Wand']],o.side,'opening-field')}</div>${button('Öffnung entfernen','remove-opening','trash','quiet remove')}</details>`:''
  const balconyUi=b?`<details class="geometry" data-section="balcony"${opened('balcony')}><summary>Balkonflächen</summary>${selectField('Balkon','pick',p.balconies.map(a=>[a.id,a.name]),b.id,'balcony-field')}<div class="inline-fields two">${selectField('Brüstung','railing',[['plain','Schlichtes Metall'],['masonry','Mauerwerk'],['ornate','Verziertes Metall']],b.railing??'plain','balcony-field')}${field('Brüstungshöhe','railingHeight',b.railingHeight??610,'mm','balcony-field')}</div><div class="inline-fields two">${b.polygon.map(([x,z],i)=>field('Ecke '+(i+1)+' X',i+'x',x,'mm','balcony-field')+field('Ecke '+(i+1)+' Z',i+'z',z,'mm','balcony-field')).join('')}</div></details>`:''
  ui.innerHTML=`<div class="room-heading"><h3>Räume</h3><span title="${basis}">${p.origin==='schematic'?'≈ ':''}${areaFormat.format(total)} m²</span></div>
    <div class="map-preview">${miniPlan(project)}
      <button class="icon-button" data-action="map" title="Grundriss öffnen" aria-label="Grundriss öffnen">${icon('expand')}</button>
    </div>
    <ul class="room-list">${rooms.map(({room,size})=>`<li><button class="room-row" data-room-focus="${esc(room.id)}" title="${basis}">${icon(roomIcon(room.name))}<span class="room-name">${label(room.name)}</span><small>${areaFormat.format(size)} m²</small></button></li>`).join('')}</ul>
    ${STUDIO_PORTABLE&&p.active==='example'?`<div class="try-own"><strong>Deine Wohnung in 3D</strong><p>Starte mit einem Raum, Fotos und deinen Innenmaßen.</p>${button('Eigenes Projekt starten','start-flat','plus','primary')}</div>`:
      `<div class="room-actions">${canExtend(p)?button('Raum hinzufügen','append-room','plus','quiet outline'):''}
      ${button('Fotos & Aufmaß'+(p.references?.length?' ('+p.references.length+')':''),'show-photos','camera','quiet outline')}</div>`}
    <div class="room-sections"><h4 class="section-label">Grundriss bearbeiten</h4><div class="opening-actions">${button('Tür','add-door','plus','quiet outline')}${button('Fenster','add-window','plus','quiet outline')}</div>${wallUi+openingUi+elementsUi+roofControls+zoneUi+roofWindowsUi+balconyUi+source}</div>`
  syncRoomButtons()
  if(requestedSection){
    const detail=ui.querySelector(`[data-section="${requestedSection}"]`)
    if(detail)ui.scrollTop+=detail.getBoundingClientRect().top-ui.getBoundingClientRect().top-12
    requestedSection=null
  }
}
function renderChecks(){
  const report=summaryFindings(activeLayout(project))
  const conflictCount=report.filter(f=>f.issues.length).length
  ui.innerHTML=`<h3>Platzierungsprüfung</h3>${project.origin==='schematic'?'<p>Die Prüfung verwendet vorläufige Modellmaße.</p>':''}<p>${conflictCount?conflictCount+' Möbel mit Konflikt':'Alle platzierten Möbel sind frei.'}</p>
    <div class="check-list">${report.map(f=>`<button class="check-row ${f.issues.length?'warn':''}" data-pick="${esc(f.item.id)}">${icon(f.issues.length?'warning':'check-circle')}<span>${label(f.asset.name)}</span><span>${f.issues.length?`${f.issues.length} Konflikte`:f.clearance===null?'Balkon':mm(f.clearance)+' frei'}</span></button>`).join('')||'<p class="context-text">Platziere zuerst ein Möbel aus der Bibliothek.</p>'}</div>
    <details class="geometry"><summary>Wie geprüft wird</summary><p>Körper und Nutzungsfreiräume werden gegen Wände, Bauteile und platzierte Möbel geprüft. Raumtüren werden über 90° geprüft. Ablagen und Dachschrägen verwenden die jeweiligen Modellhöhen.</p><p>Die Prüfung verwendet quaderförmige Kollisionskörper. Schiebetüren und Fensterflügel haben hier keinen Bewegungsraum.</p></details>`
}

const placementRoom=()=>mode==='photo'?project.rooms.find(r=>r.id===photoRoomId):focusRoom()
function placementCandidate(asset,from=null){
  const room=placementRoom()
  const bb=bounds(roomPoly(project,room??project.rooms[0]))
  const x=Math.round((bb.left+bb.right)/100)*50,z=Math.round((bb.front+bb.back)/100)*50
  const item={id:newId(),asset:asset.id,x:from?from.x+250:x,z:from?from.z+250:z,rotation:from?.rotation??0,...(from?.y?{y:Math.max(0,from.y)}:{})}
  const found=freePosition(project,item,room?.id)
  if(found){item.x=found.x;item.z=found.z}
  return {item,found}
}
function createPlacement(asset,{from=null,point=null}={}){
  if(!known(asset)||inventoryStatus(asset)==='excluded')return false
  if(activeLayout(project).items.length>=180){notice('In dieser Variante sind bereits 180 Platzierungen vorhanden.');return false}
  const mount=from?from.mount?.type??'floor':preferredMount(asset)
  const pose=from&&itemPose(project,from)
  const room=placementRoom()??project.rooms[0], bb=bounds(roomPoly(project,room))
  const center=[(bb.left+bb.right)/2,(bb.front+bb.back)/2]
  let item, found=true
  if(mount==='floor'&&!point)({item,found}=placementCandidate(asset,pose))
  else{
    const round=n=>Math.round(n/(snapOn?50:1))*(snapOn?50:1)
    const [x,z]=(point??(from?[pose.x+250,pose.z+180]:center)).map(round)
    item={id:newId(),asset:asset.id,x,z,rotation:from?.rotation??0}
    const target=from?.mount?.target??from?.mount?.wall
    if(!mountPlacement(project,item,mount,[x,z],target,{auto:!point})){
      notice({surface:'Wähle eine passende Ablagefläche.',edge:'Wähle eine Tischkante.',wall:'Wähle eine Wand.',ceiling:'Wähle einen Punkt innerhalb eines Raums.'}[mount]??'Die Position konnte nicht übernommen werden.')
      return false
    }
  }
  if(from)for(const key of ['opened','lightOn','brightness']){
    if(from[key]!==undefined)item[key]=from[key]
  }
  if(!change(()=>{activeLayout(project).items.push(item);itemId=item.id;assetId=asset.id;selection={kind:'item',id:item.id};inspect='object'}))return false
  if(!found)notice('Keine freie Position im Suchraster gefunden. Prüfe die markierte Platzierung.')
  return true
}
function removeItems(layout,remove){
  const ids=new Set(layout.items.filter(remove).map(item=>item.id)), sample={...project,active:layout.id}
  const detached=layout.items.filter(item=>!ids.has(item.id)&&[...ids].some(id=>isMountedOn(item,id)))
  const poses=detached.map(item=>itemPose(sample,item))
  detached.forEach((item,i)=>{Object.assign(item,poses[i],{y:Math.max(0,poses[i].y)});delete item.mount})
  layout.items=layout.items.filter(item=>!ids.has(item.id))
}
function replaceAsset(record){
  const index=project.assets.findIndex(a=>a.id===record.id)
  if(index<0){project.assets.push(record);return}
  const previous=project.assets[index], validSurfaces=new Set(properties(record).surfaces.map(surface=>surface.id))
  for(const layout of project.layouts){
    const sample={...project,active:layout.id}, hosts=layout.items.filter(item=>item.asset===previous.id)
    const dependents=layout.items.filter(item=>item.mount?.target&&hosts.some(host=>isMountedOn(item,host.id))&&
      !validSurfaces.has(JSON.parse(item.mount.target)[2]))
    const poses=dependents.map(item=>itemPose(sample,item))
    dependents.forEach((item,i)=>{Object.assign(item,poses[i],{y:Math.max(0,poses[i].y)});delete item.mount})
  }
  project.assets[index]=record
}
function runAction(action){
  if(action==='start-flat'){setup.start();return}
  if(action==='show-photos'){setup.guide(project,mode==='photo'?photoRoomId:focusRoomId);return}
  if(action==='append-room'){setup.start(project);return}
  if(action==='add-window'||action==='add-door'){newOpening(action==='add-door'?'door':'window');return}
  if(action==='remove-opening'){
    change(()=>{project.openings=project.openings.filter(o=>o.id!==openingId);selection=null})
    return
  }
  if(action==='map'){frameMode('2d',{fit:true});return}
  if(action?.startsWith('marker-'))return
  const item=picked(),asset=currentAsset()
  if(action==='place'){createPlacement(asset);return}
  if(action==='arm-placement'){marking=false;wallTool=null;wallStart=null;armedAsset=asset.id;if(mode==='photo')frameMode('3d');setStageHint();renderStage();E('focus-room').scrollIntoView({block:'nearest'});return}
  if(action==='edit-asset'){openAsset(asset);return}
  if(action==='preview-asset'){
    openDialog(asset.name,'<canvas class="asset-preview" aria-label="Drehbare 3D-Vorschau"></canvas><p class="form-hint">Ziehen zum Drehen, scrollen zum Zoomen</p>')
    const closePreview=previewAsset(dialog.querySelector('canvas'),asset)
    if(closePreview)dialog.addEventListener('close',closePreview,{once:true})
    else dialog.querySelector('.form-hint').textContent='WebGL ist in diesem Browser nicht verfügbar.'
    return
  }
  if(action==='copy-asset'){
    if(project.assets.length>=120){notice('Das Inventar ist voll.');return}
    change(()=>{
      const copy={...structuredClone(asset),id:newId(),name:asset.name.slice(0,170)+' (Kopie)'}
      project.assets.push(copy);assetId=copy.id;itemId=null;selection=null
    })
    return
  }
  if(action==='delete-asset'){
    const count=project.layouts.reduce((sum,l)=>sum+l.items.filter(i=>i.asset===asset.id).length,0)
    openDialog('Inventareintrag löschen',`<form id="delete-inventory"><p>${label(asset.name)} entfernen?${count?` Dabei werden ${count} zugehörige Platzierungen entfernt.`:''} Der Schritt ist rückgängig zu machen.</p>${dialogButtons('Löschen')}</form>`)
    wireCancel()
    E('delete-inventory').onsubmit=e=>{
      e.preventDefault()
      if(change(()=>{
        for(const layout of project.layouts)removeItems(layout,i=>i.asset===asset.id)
        project.assets=project.assets.filter(a=>a.id!==asset.id);assetId=null;itemId=null;selection=null
      }))dialog.close()
    }
    return
  }
  if(!item)return
  if(action==='remove')change(()=>{removeItems(activeLayout(project),i=>i.id===item.id);itemId=null;selection=null})
  if(action==='duplicate')createPlacement(asset,{from:item})
  if(action==='rotate')change(()=>{item.rotation=(item.rotation+90)%360})
  if(action==='suggest'){
    proposal=freePosition(project,item)
    if(!proposal)notice('Im 200-mm-Raster wurde keine freie Position gefunden.')
    renderInspector()
  }
  if(action==='discard-suggestion'){proposal=null;renderInspector()}
  if(action==='apply-suggestion'&&proposal)change(()=>{item.x=proposal.x;item.z=proposal.z})
}

ui.addEventListener('click',e=>{
  const target=e.target.closest('button')
  if(e.target.dataset.mapRoom){setRoomFocus(e.target.dataset.mapRoom);return}
  if(!STUDIO_PORTABLE&&target?.dataset.shooting==='open'){openShootingLayout();return}
  if(!STUDIO_PORTABLE&&target?.dataset.shooting){showShootingLight(target.dataset.shooting);return}
  if(!STUDIO_PORTABLE&&target?.dataset.shootingCamera){showShootingCamera(target.dataset.shootingCamera);return}
  if(target?.hasAttribute('data-room-focus')){
    const id=target.dataset.roomFocus
    setRoomFocus(mode!=='photo'&&focusRoomId===id?'':id)
  }
  if(target?.dataset.wallTool)setWallTool(target.dataset.wallTool)
  if(target?.dataset.wallDisplay)setWallDisplay(wallId,target.dataset.wallDisplay)
  if(target?.id==='remove-free-wall')removeFreeWall()
  if(target?.dataset.action)runAction(target.dataset.action)
  if(target?.dataset.pick)choose(target.dataset.pick)
  if(target?.dataset.reference){
    const file=currentAsset()?.files?.find(f=>f.id===target.dataset.reference)
    if(file)readFile(file.id).then(blob=>{
      if(!blob)throw new Error('Die Referenzdatei fehlt.')
      download(blob,file.name)
    }).catch(error=>notice(error.message))
  }
})
ui.addEventListener('change',e=>{
  const {dataset,value,valueAsNumber}=e.target
  const {inventoryField,lampOn,lampBrightness,itemField,assetField,roofField,roofNote,wallField,wallFull,zoneField,openingField,balconyField,roofWindowField,elementField,elementVisible}=dataset
  if(lampOn||lampBrightness)change(()=>{
    const item=activeLayout(project).items.find(i=>i.id===(lampOn??lampBrightness))
    if(lampOn)item.lightOn=e.target.checked
    else item.brightness=valueAsNumber
  })
  if(inventoryField){
    const item=picked(), asset=currentAsset()
    if(inventoryField==='acquisition')change(()=>{asset.acquisition=value})
    else if(item)change(()=>{
      const pose=itemPose(project,item)
      if(inventoryField==='mountSide'){item.mount.side=Number(value);return}
      const type=inventoryField==='mountType'?value:item.mount.type
      const key=inventoryField==='mountTarget'?value:undefined
      if(!mountPlacement(project,item,type,[pose.x,pose.z],key,{auto:true}))throw new Error('Für diese Befestigung fehlt eine geeignete Fläche.')
    })
  }
  if(itemField){
    const item=picked()
    if(item)change(()=>{
      const field={mountX:'x',mountZ:'z',mountAt:'at'}[itemField]
      if(field)item.mount[field]=itemField==='mountAt'?valueAsNumber/100:valueAsNumber
      else item[itemField]=itemField==='opened'?valueAsNumber/100:valueAsNumber
    })
  }
  if(assetField){
    const a=currentAsset()
    if(a&&a.evidence[assetField].value!==valueAsNumber)change(()=>{a.evidence[assetField]={value:valueAsNumber,status:'manual',source:'',detail:'Im Studio aktualisiert',date:date()}})
  }
  if(roofField||roofNote!==undefined)change(()=>{
    if(roofField){project.roof[roofField]=['rx','rz'].includes(roofField)?valueAsNumber/100:valueAsNumber;project.roof.source='estimate';if(project.roof.note===demo.roof.note)project.roof.note=''}
    else project.roof.note=value
  })
  if(zoneField)change(()=>{
    const [id,key]=zoneField.split(':'), zone=project.roof.zones.find(item=>item.room===id)
    const right=bounds(roomPoly(project,project.rooms.find(r=>r.id===id))).right
    const height=zone.base+zone.rx*right
    if(key==='rx')zone.rx=valueAsNumber/100
    zone.base=(key==='height'?valueAsNumber:height)-zone.rx*right
  })
  if(wallFull!==undefined)change(()=>{project.walls.find(w=>w.id===wallId).fullHeight=e.target.checked})
  if(wallField==='pick')chooseTarget({kind:'wall',id:value})
  else if(wallField)change(()=>{
    const w=project.walls.find(w=>w.id===wallId)
    if(wallField==='name'){w.name=value.trim();return}
    if(wallField==='length'){
      if(valueAsNumber<20)throw new Error('Die Wand muss mindestens 20 mm lang sein.')
      const {a,dir}=wallFrame(project,w)
      project.points[w.b]=a.map((n,i)=>Math.round((n+dir[i]*valueAsNumber)*100)/100)
    }else if(wallField==='height'){
      if(value==='')delete w.height
      else w.height=valueAsNumber
    }else if(wallField==='thickness')w.thickness=valueAsNumber
    else project.points[w[wallField[0]]][wallField[1]==='x'?0:1]=valueAsNumber
    w.source='estimate'
    verifyOpenings(project)
  })
  if(openingField==='pick'){openingId=value;renderInspector()}
  else if(openingField)change(()=>{
    const o=project.openings.find(a=>a.id===openingId)
    if(openingField==='leaves'){
      if(value==='2')o.leaves=2
      else delete o.leaves
    }else if(openingField==='guardHeight'&&valueAsNumber===0)delete o.guardHeight
    else o[openingField]=['motion','hinge'].includes(openingField)?value:openingField==='side'?Number(value):valueAsNumber
    verifyOpenings(project)
  })
  if(roofWindowField==='pick'){roofWindowId=value;renderInspector()}
  else if(roofWindowField)change(()=>{project.roofWindows.find(o=>o.id===roofWindowId)[roofWindowField]=valueAsNumber})
  if(elementField==='pick'){chooseTarget({kind:'element',id:value})}
  else if(elementField)change(()=>{project.elements.find(o=>o.id===elementId)[elementField]=valueAsNumber})
  if(elementVisible!==undefined)change(()=>{project.elements.find(o=>o.id===elementId).visible=e.target.checked})
  if(balconyField==='pick'){balconyId=value;renderInspector()}
  else if(balconyField)change(()=>{
    const b=project.balconies.find(o=>o.id===balconyId)
    if(balconyField==='railing')b.railing=value
    else if(balconyField==='railingHeight')b.railingHeight=valueAsNumber
    else b.polygon[Number(balconyField[0])][balconyField[1]==='x'?0:1]=valueAsNumber
  })
})
for(const tab of document.querySelectorAll('[data-tab]'))tab.addEventListener('click',()=>{
  inspect=tab.dataset.tab;selection=null;render()
})
E('scene-status').onclick=()=>document.querySelector('[data-tab="checks"]').click()
libraryCards.addEventListener('click',e=>{const node=e.target.closest('[data-asset]');if(node){assetId=node.dataset.asset;itemId=null;selection=null;inspect='object';proposal=null;render()}})
libraryCards.addEventListener('scroll',syncLibraryNavigation,{passive:true})
new ResizeObserver(syncLibraryNavigation).observe(libraryCards)
for(const [id,direction] of [['library-back',-1],['library-forward',1]]){
  E(id).onclick=()=>libraryCards.scrollBy({
    left:direction*libraryCards.clientWidth*.85,
    behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',
  })
}
function filterLibrary(){
  libraryCards.scrollLeft=0
  renderLibrary()
}
for(const [id,options] of [['category-filter',categories],['status-filter',statuses]]){
  for(const [key,label] of Object.entries(options))E(id).add(new Option(label,key))
  E(id).onchange=filterLibrary
}
E('inventory-search').oninput=filterLibrary
E('library-cards').addEventListener('dragstart',e=>{
  const card=e.target.closest('[data-asset]')
  if(!card||!card.draggable){e.preventDefault();return}
  draggingAsset=card.dataset.asset
  e.dataTransfer.effectAllowed='copy'
  e.dataTransfer.setData('application/x-first-floor-inventory',draggingAsset)
})
E('library-cards').addEventListener('dragend',()=>{draggingAsset=null;$('.stage').classList.remove('drop-target')})
for(const canvas of [E('canvas-2d'),E('canvas-3d')]){
  canvas.addEventListener('dragover',e=>{
    if(marking||!draggingAsset)return
    e.preventDefault();e.dataTransfer.dropEffect='copy';$('.stage').classList.add('drop-target')
  })
  canvas.addEventListener('dragleave',()=>$('.stage').classList.remove('drop-target'))
  canvas.addEventListener('drop',e=>{
    if(marking||!draggingAsset)return
    e.preventDefault();$('.stage').classList.remove('drop-target')
    const asset=assetOf(draggingAsset)
    draggingAsset=null
    if(asset){
      const point=currentView().dropPoint(e,preferredMount(asset))
      if(point)createPlacement(asset,{point})
      else notice('Ziehe das Objekt auf eine sichtbare Fläche oder platziere es im Grundriss.')
    }
  })
  canvas.addEventListener('pointerdown',e=>{
    if(marking||mode==='photo'||!armedAsset||e.button!==0)return
    e.preventDefault();e.stopImmediatePropagation()
    const asset=assetOf(armedAsset), point=asset&&currentView().dropPoint(e,preferredMount(asset))
    if(point&&createPlacement(asset,{point})){armedAsset=null;setStageHint()}
  },{capture:true})
}
E('status-toggle').onclick=()=>change(()=>{project.showStatus=project.showStatus===false})
const paletteMenu=E('palette-menu')
const paletteChoices=[...paletteMenu.querySelectorAll('[data-palette-choice]')]
const paletteKey='first-floor-studio-palette-v1'
function applyPalette(palette){
  const selected=paletteChoices.find(button=>button.dataset.paletteChoice===palette)??paletteChoices[0]
  document.documentElement.dataset.palette=selected.dataset.paletteChoice
  for(const button of paletteChoices)button.setAttribute('aria-pressed',String(button===selected))
  plan.updatePalette()
  window.webkit?.messageHandlers?.studioAppearance?.postMessage(selected.dataset.paletteChoice)
}
let savedPalette=null
try{savedPalette=localStorage.getItem(paletteKey)}catch{}
applyPalette(savedPalette)
for(const button of paletteChoices)button.onclick=()=>{
  const palette=button.dataset.paletteChoice
  applyPalette(palette)
  try{localStorage.setItem(paletteKey,palette)}catch{}
  closeMenu(paletteMenu)
}
const menus=[E('project-menu'),E('view-menu'),paletteMenu]
document.addEventListener('click',e=>{
  for(const menu of menus)if(menu.open&&!menu.contains(e.target))menu.open=false
})
function closeMenu(menu){
  if(menu.open){menu.open=false;menu.querySelector('summary').focus({preventScroll:true})}
}
E('layouts').addEventListener('click',e=>{
  const button=e.target.closest('[data-layout]')
  if(!button)return
  if(!STUDIO_PORTABLE&&button.dataset.layout==='studio'&&!project.layouts.some(l=>l.id==='studio')){
    change(()=>{project=withStudioLayout(project,true);itemId=null;assetId=null;selection=null;inspect='room'},{fit:true})
    return
  }
  if(!STUDIO_PORTABLE&&button.dataset.layout===shootingLayoutId){
    if(project.active===shootingLayoutId){inspect='light';renderInspector()}
    else openShootingLayout()
    return
  }
  change(()=>{project.active=button.dataset.layout;itemId=activeLayout(project).items.find(i=>i.id===itemId)?.id??activeLayout(project).items[0]?.id??null;updateAssetSelect()})
})
E('undo').onclick=()=>history(false);E('redo').onclick=()=>history(true)
E('focus-room').onchange=e=>setRoomFocus(e.target.value)
E('fit-view').onclick=()=>setRoomFocus('')
E('tour-toggle').onclick=()=>three?.toggleTour()
E('wall-tools').onclick=()=>setWallTool(wallTool?null:'cycle')
E('edit-toggle').onclick=()=>{
  editMode=!editMode;setStageHint();render()
}
for(const button of E('rotation-bar').querySelectorAll('[data-degrees]')){
  button.onclick=()=>rotateSelection(Number(button.dataset.degrees))
}
E('zoom-out').onclick=()=>currentView()?.zoom(.84);E('zoom-in').onclick=()=>currentView()?.zoom(1.19)
for(const view of ['3d','2d','photo'])E('switch-'+view).onclick=()=>{
  frameMode(view)
  if(view==='photo')E('canvas-3d').focus({preventScroll:true})
}
E('photo-room').onchange=e=>setRoomFocus(e.target.value)
E('photo-lens').oninput=e=>{syncPhotoLens(e.target.valueAsNumber);three.setLens(e.target.valueAsNumber)}
E('photo-reset').onclick=()=>fitPhoto(true)
const photoLights=document.querySelectorAll('[data-photo-light]')
function highlightPreset(key){
  for(const button of photoLights)button.setAttribute('aria-pressed',String(button.dataset.photoLight===key))
}
highlightPreset('studio')
for(const button of photoLights)button.onclick=()=>{
  const key=button.dataset.photoLight
  if(key==='studio'){
    sunPanel.pause()
    currentSun=null;three.setDaylight(studioLight)
  }else sunPanel.preset(key)
  highlightPreset(key)
}
E('expand').onclick=()=>{
  const expanded=document.body.classList.toggle('expanded')
  const b=E('expand')
  b.innerHTML=icon(expanded?'shrink':'expand')
  b.title=expanded?'Zurück zum Editor':'Ansicht vergrößern'
  b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(expanded))
  if(mode==='photo')E('canvas-3d').focus({preventScroll:true})
}
E('model-save').onclick=E('photo-save').onclick=async event=>{
  const button=event.currentTarget
  const name=mode==='3d'?'modell':photoRoomId||'foto'
  button.disabled=true
  try{
    const blob=await three.capturePhoto()
    download(blob,'first-floor-studio-'+name+'.png')
    notice('Foto als PNG gespeichert.')
  }catch(error){notice(error.message)}
  finally{button.disabled=false}
}
E('section-toggle').onclick=()=>{
  const button=E('section-toggle')
  const active=button.getAttribute('aria-pressed')!=='true'
  button.setAttribute('aria-pressed',String(active));three.setLowerFront(active)
}
E('roof-toggle').onclick=()=>{roofOn=!roofOn;E('section-toggle').disabled=editMode||roofOn;E('roof-toggle').setAttribute('aria-pressed',roofOn);renderStage()}
E('snap-toggle').onclick=()=>{snapOn=!snapOn;E('snap-toggle').setAttribute('aria-pressed',snapOn);notice(snapOn?'50-mm-Raster aktiv.':'Freie Platzierung aktiv.')}
document.addEventListener('keydown',e=>{
  if(dialog.open)return
  const key=e.key.toLowerCase()
  if(key==='escape'){
    const menu=menus.find(panel=>panel.open)
    if(menu){e.preventDefault();closeMenu(menu);return}
  }
  if(key==='escape'&&document.body.classList.contains('expanded')){E('expand').click();return}
  if(key==='escape'&&wallTool){setWallTool(null);return}
  if(key==='escape'&&marking){marking=false;setStageHint();renderInspector();return}
  if(key==='escape'&&armedAsset){armedAsset=null;setStageHint();return}
  if(e.target.matches('input,textarea,select,[contenteditable]'))return
  if((e.metaKey||e.ctrlKey)&&!e.altKey&&key==='z'){
    e.preventDefault();history(e.shiftKey)
  }
  if(mode!=='photo'&&rotatable()&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&['q','e'].includes(key)){
    e.preventDefault();rotateSelection(key==='q'?-15:15)
  }
})

function openDialog(title,body,wide=false){
  dialog.classList.toggle('dialog-wide',wide)
  dialogContent.innerHTML=`<div class="dialog-inner"><header class="dialog-header"><h2 id="dialog-title">${label(title)}</h2><button class="icon-button" data-dialog-close aria-label="Schließen">${icon('x')}</button></header>${body}</div>`
  dialog.scrollTop=0
  dialog.setAttribute('aria-labelledby','dialog-title')
  dialogContent.querySelector('[data-dialog-close]').onclick=()=>dialog.close()
  if(!dialog.open)dialog.showModal()
}
const dialogButtons=(verb)=>`<footer class="dialog-foot"><button class="quiet" type="button" data-cancel>Abbrechen</button><button class="primary" type="submit">${esc(verb)}</button></footer>`
const wireCancel=()=>{const b=dialogContent.querySelector('[data-cancel]');if(b)b.onclick=()=>dialog.close()}
E('new-layout').onclick=()=>{
  openDialog('Variante duplizieren',`<form id="layout-form"><label class="small-field">Name <input id="layout-label" required maxlength="80" value="Variante ${project.layouts.length}" autofocus></label>${dialogButtons('Variante erstellen')}</form>`);wireCancel()
  E('layout-form').onsubmit=e=>{
    e.preventDefault()
    const name=E('layout-label').value.trim()
    if(!name)return
    if(project.layouts.length>=25){notice('Es sind bis zu 25 Varianten möglich.');return}
    change(()=>{const variant={...structuredClone(activeLayout(project)),id:newId(),name};project.layouts.push(variant);project.active=variant.id})
    dialog.close()
  }
}
E('compare').onclick=()=>{
  const rows=project.layouts.map(l=>{
    const findings=summaryFindings(l)
    const costs=findings.map(f=>f.asset.price).filter(p=>p?.currency==='EUR'&&Number.isFinite(p.amount))
    const total=money.format(costs.reduce((s,p)=>s+p.amount,0))
    return `<tr><th scope="row">${label(l.name)}</th><td>${findings.length}</td><td>${findings.filter(f=>f.issues.length).length}</td><td>${costs.length?total:'–'}</td></tr>`
  }).join('')
  openDialog('Varianten vergleichen',`<table class="compare-table"><thead><tr><th>Variante</th><th>Objekte</th><th>Konflikte</th><th>Belegte Preise</th></tr></thead><tbody>${rows}</tbody></table><p class="context-text">Die Summe enthält nur platzierte Produkte mit Preisquelle. Preisstand steht am jeweiligen Objekt.</p>`)
}

function newOpening(type){
  const window=type==='window'
  openDialog(window?'Fenster hinzufügen':'Tür hinzufügen',`<form id="opening-form">
    <label class="small-field">Wand<select name="wall">${project.walls.map(w=>`<option value="${esc(w.id)}" ${w.id===wallId?'selected':''}>${esc(w.name)} · ${cm(wallFrame(project,w).length)} cm</option>`).join('')}</select></label>
    <div class="inline-fields two">${[['at','Mitte ab Wandstart',0],['width','Breite',window?120:88],['height','Höhe',window?125:204],['sill','Unterkante über Boden',window?85:0]].map(([key,title,v])=>`<label class="small-field">${title} (cm)<input type="number" step="any" name="${key}" required min="0" value="${v}"></label>`).join('')}</div>
    <p role="alert" data-error></p>${dialogButtons('Einfügen')}</form>`)
  wireCancel()
  const form=E('opening-form'),f=form.elements
  const wall=()=>project.walls.find(w=>w.id===f.wall.value)
  f.wall.onchange=()=>{f.at.value=Math.round(wallFrame(project,wall()).length/2)/10}
  f.wall.onchange()
  form.onsubmit=e=>{
    e.preventDefault()
    const next=structuredClone(project)
    try{
      const o=insertOpening(next,wall(),type,...['at','width','height','sill'].map(key=>Math.round(f[key].valueAsNumber*10)))
      validateProject(next)
      if(change(()=>{project=next;openingId=o.id;requestedSection='opening'}))dialog.close()
    }catch(error){form.querySelector('[data-error]').textContent=error.message}
  }
}
function switchProject(fresh,key){
  validateProject(fresh)
  persist()
  if(!key){key=store.keyForNew();fresh.name=store.uniqueName(fresh.name)}
  storageKey=key;project=fresh
  if(persist())store.select(storageKey)
  if(location.hash||location.search)try{window.history.replaceState(null,'',location.pathname)}catch{}
  recover=[];foresee=[];proposal=null;marking=false;markerId=null;wallTool=null;wallStart=null
  armedAsset=draggingAsset=selection=assetId=requestedSection=shootingSetupId=null
  wallId=openingId=balconyId=roofWindowId=elementId=null
  focusRoomId=photoRoomId='';inspect='room';editMode=false;roofOn=false
  itemId=activeLayout(project).items[0]?.id??null
  for(const id of ['inventory-search','category-filter','status-filter'])E(id).value=''
  libraryCards.scrollLeft=0;ui.replaceChildren()
  sunPanel.dispose();sunPanel=newSunPanel();currentSun=null;highlightPreset('studio')
  three?.setDaylight(null);plan.setDaylight(null)
  const view=project.origin==='schematic'||project.active==='example'?'photo':'3d'
  if(mode==='photo'&&view==='photo')three?.setDaylight(studioLight)
  frameMode(view,{fit:true});render(true)
  ui.scrollTop=0;closeMenu(E('project-menu'))
  return true
}
const setup=setupPanel({dialog,openDialog,esc,icon,miniPlan,download,
  importFile:()=>E('project-file').click(),
  create:flat=>{
    switchProject(flat)
    if(!E('project-menu').hasAttribute('data-save-error'))notice(flat.references?.length?'Wohnung erstellt. Unter „Räume“ findest du deine Fotos und Maße.':'Wohnung erstellt. Ziehe Möbel ins Modell oder öffne den Rundgang.')
    return true
  },
  extend:flat=>{
    const result=change(()=>{project=flat;selection=null;focusRoomId='';photoRoomId=flat.rooms.at(-1).id},{fit:true})
    if(result)frameMode('3d',{fit:true})
    return result
  },
  saveFiles:files=>change(()=>{project.references=files})
})
E('new-project').onclick=()=>setup.start()
E('rename-project').onclick=()=>{
  closeMenu(E('project-menu'))
  openDialog('Wohnung umbenennen',`<form id="rename"><label class="small-field">Wohnungsname<input name="title" value="${esc(project.name)}" required maxlength="180" autofocus></label>${dialogButtons('Speichern')}</form>`)
  wireCancel()
  E('rename').onsubmit=event=>{
    event.preventDefault()
    const title=event.target.elements.title.value.trim()
    if(title&&change(()=>{project.name=title===project.name?title:store.uniqueName(title)}))dialog.close()
  }
}
E('guide').onclick=()=>{closeMenu(E('project-menu'));setup.guide(project,mode==='photo'?photoRoomId:focusRoomId)}
E('export-copy').onclick=()=>E('project-export').click()
E('project-menu').addEventListener('toggle',()=>{
  if(!E('project-menu').open)return
  const list=E('project-list')
  list.replaceChildren()
  for(const entry of store.entries()){
    const button=document.createElement('button')
    button.className='quiet';button.textContent=entry.name+(entry.temporary?' (nur im Tab)':'')
    button.setAttribute('aria-pressed',String(storageKey===entry.key))
    button.onclick=()=>{
      if(entry.key===storageKey){closeMenu(E('project-menu'));return}
      try{switchProject(validateProject(JSON.parse(store.read(entry.key))),entry.key)}
      catch(e){notice(e.message)}
    }
    list.append(button)
  }
})
E('project-import').onclick=()=>{closeMenu(E('project-menu'));E('project-file').click()}
E('project-file').onchange=async e=>{
  const file=e.target.files[0];e.target.value=''
  if(!file)return
  try{
    if(file.size>180*1024*1024)throw new Error('Die Datei ist größer als 180 MiB.')
    const data=JSON.parse(await file.text())
    const fresh=initializeInventory(data?.format==='first-floor-studio'?validateProject(data):importOpenPlan(data,{assets:basicFurniture(),inventoryVersion:1,showStatus:false}))
    await unpackFiles(fresh)
    switchProject(fresh)
    if(!E('project-menu').hasAttribute('data-save-error'))notice('Als eigene Wohnung geöffnet. Über den Wohnungsnamen wechselst du zurück.')
  }catch(error){notice(error instanceof SyntaxError?'Die Datei enthält kein lesbares JSON.':error.message)}
}
function download(blob,name){
  const src=URL.createObjectURL(blob),a=document.createElement('a')
  a.href=src;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(src),1100)
}
E('project-export').onclick=async()=>{
  closeMenu(E('project-menu'))
  E('project-export').disabled=true
  try{
    const snapshot=await packFiles(structuredClone(project))
    download(new Blob([JSON.stringify(snapshot,null,2)+'\n'],{type:'application/json'}),'first-floor-studio.json')
    notice('Projekt-JSON inklusive Referenzen exportiert.')
  }catch(error){notice(error.message)}
  finally{E('project-export').disabled=false}
}

function publicUrl(value) {
  const url=safeUrl(value)
  if(!url)return ''
  const p=new URL(url)
  if(p.protocol!=='https:'||!p.hostname.includes('.')||p.hostname.endsWith('.local')||p.hostname.endsWith('.internal')||/^\d+\./.test(p.hostname)||p.port)return ''
  return url
}
async function localPhoto(file,limit=480) {
  if(!['image/jpeg','image/png','image/webp','image/avif','image/gif'].includes(file.type)||file.size>20e6)throw new Error('Bitte verwende ein JPG-, PNG- oder WebP-Bild bis 20 MB.')
  const bitmap=await createImageBitmap(file), factor=Math.min(1,limit/Math.max(bitmap.width,bitmap.height))
  try{
    const c=document.createElement('canvas');c.width=Math.max(1,Math.floor(bitmap.width*factor));c.height=Math.max(1,Math.floor(bitmap.height*factor))
    const ctx=c.getContext('2d');ctx.fillStyle='#f0e9df';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(bitmap,0,0,c.width,c.height)
    const image=c.toDataURL('image/jpeg',limit>480?.87:.76)
    return image.length<490000?image:c.toDataURL('image/jpeg',.67)
  }finally{bitmap.close()}
}
async function fetchProduct(url) {
  const response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:AbortSignal.timeout(7000)})
  if(!response.ok||!/text\/(html|plain)/i.test(response.headers.get('content-type')??''))throw new Error('Keine abrufbare Produktseite')
  const reader=response.body.getReader()
  let html='', seen=0
  const decoder=new TextDecoder()
  try {
    while(seen<750000){
      const {done,value}=await reader.read()
      if(done){html+=decoder.decode();break}
      seen+=value.length;html+=decoder.decode(value,{stream:true})
    }
  }finally{reader.cancel().catch(()=>{})}
  const template=document.createElement('template')
  template.innerHTML=html
  const doc=template.content
  const title=doc.querySelector('meta[property="og:title"]')?.getAttribute('content')||doc.querySelector('title')?.textContent||''
  const image=doc.querySelector('meta[property="og:image"]')?.getAttribute('content')??''
  for(const e of doc.querySelectorAll('script,style,noscript,template,svg'))e.remove()
  const clean=[...doc.querySelectorAll('p,li,dt,dd,td')].slice(0,1600).map(n=>n.textContent.trim()).join('\n')
  return {title,image,content:clean||doc.textContent.slice(0,200000)}
}
async function fetchProductPhoto(image,url){
  const src=publicUrl(new URL(image,url).href)
  if(!src)throw new Error('Kein öffentliches Produktfoto gefunden.')
  const response=await fetch(src,{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:AbortSignal.timeout(7000)})
  if(!response.ok)throw new Error('Das Produktfoto ist gerade nicht erreichbar.')
  return localPhoto(await response.blob(),960)
}

E('add-asset').onclick=()=>openAsset()
function openAsset(existing=null){
  const source=safeUrl(existing?.source??''), original=listingPhoto(source)
  const suggested=existing&&!existing.image?original:null
  let image=existing?.image||suggested?.image||'', candidates={},price=existing?.price??null, files=[...(existing?.files??[])], pendingFiles=0
  let conflicts=existing?.conflicts??[], resolvedKnown=null, checkedUrl=''
  let photoQuad=structuredClone(existing?.photoQuad??suggested?.quad??[]),photoRotate=existing?.photoRotate??suggested?.rotate??false
  let closeModelPreview=null
  const size=existing?sizes(existing):[null,null,null]
  openDialog(existing?'Möbel bearbeiten':'Möbel hinzufügen',`<form id="asset-form">
    <div class="asset-edit-body">
      <section class="asset-basics" aria-label="Name und Maße">
        <label class="small-field">Name <input id="product-name" maxlength="100" required value="${esc(existing?.name)}" placeholder="z. B. Werkbank"></label>
        <div class="inline-fields">${dimensions.map((f,i)=>field(fieldLabels[f],f,size[i],'mm','form-dimension')).join('')}</div>
      </section>
      <div class="asset-media">
        <section class="asset-media-card" aria-labelledby="asset-visual-heading">
          <div class="asset-media-heading"><h3 id="asset-visual-heading">Vorschaubild &amp; 3D-Modell</h3><button type="button" class="quiet outline" id="model-preview" aria-pressed="false">3D ansehen</button></div>
          <div class="asset-visual" id="asset-visual"><img id="product-preview" alt="Vorschaubild des Möbelstücks" hidden><div id="photo-empty">${icon('camera')}<span>Kein Vorschaubild</span></div><canvas id="editor-model-preview" aria-label="Drehbare 3D-Vorschau" hidden></canvas></div>
          <div class="asset-media-actions">
            <label class="quiet outline file-action">${icon('upload')} Bild wählen <input aria-label="Vorschaubild wählen" id="product-photo" type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/gif"></label>
            <button class="quiet" type="button" id="clear-photo" aria-label="Vorschaubild entfernen" title="Vorschaubild entfernen" hidden>${icon('x')}</button>
            <label class="quiet outline file-action">GLB wählen <input aria-label="3D-Modell ersetzen" id="model-file" type="file" accept=".glb,model/gltf-binary"></label>
          </div>
          <div id="asset-model-file"></div>
          <details class="texture-editor" id="texture-crop" hidden><summary>Oberflächentextur bearbeiten</summary>
            <p class="context-text">Die vier Ecken im Uhrzeigersinn antippen. Oben links beginnen.</p>
            <div class="texture-preview"><img id="texture-image" alt="Foto zur Auswahl der Texturfläche"><div id="texture-points" aria-hidden="true"></div></div>
            <div class="asset-media-actions"><button class="quiet outline" type="button" id="texture-reset">Ecken neu setzen</button><label class="sun-check"><input type="checkbox" id="texture-rotate"> Um 90° drehen</label></div>
          </details>
        </section>
        <section class="asset-media-card" aria-labelledby="asset-reference-heading">
          <div class="asset-media-heading"><h3 id="asset-reference-heading">Referenzfotos</h3></div>
          <div id="listing-reference" class="listing-reference" hidden><img alt="Originalfoto der Anzeige"><div><strong>Anzeigenfoto</strong><a id="image-source-link" target="_blank" rel="noopener noreferrer">Kleinanzeigen öffnen ${icon('link')}</a></div></div>
          <p class="asset-reference-empty" id="reference-empty">Keine Referenzfotos hinzugefügt.</p>
          <div id="asset-references"></div>
          <div class="asset-media-actions">
            <label class="quiet outline file-action">${icon('plus')} Fotos hinzufügen <input aria-label="Referenzfotos hinzufügen" id="reference-photos" type="file" accept="image/*,.heic" multiple></label>
            <label class="quiet outline file-action">Scan hinzufügen <input aria-label="LiDAR- oder RoomPlan-Scan hinzufügen" id="reference-scans" type="file" accept=".usdz,.ply,.obj,.las,.laz,.e57,.xyz,.pts,.json,.glb,.zip" multiple></label>
          </div>
        </section>
      </div>
      <section aria-labelledby="asset-provenance-heading">
        <h3 id="asset-provenance-heading">Produktdaten</h3>
        <div class="inline-fields two">${selectField('Identifikation','exact',Object.entries(exactLabel).filter(([v])=>v!=='example'||existing?.exact==='example'),existing?.exact??'unknown','form-exact')}${selectField('Herkunft manueller Werte','status',[['manual','Manuell bestätigt'],['estimate','Geschätzt'],['photo','Fotoschätzung'],['scan','Scanschätzung'],['generic','Generische Annahme'],['seller','Verkäuferangabe']],'manual','form-status')}</div>
        <details class="geometry asset-source-details"><summary>Link und Verkäuferangaben</summary>
          <div class="dialog-row"><label class="small-field">Produktlink <input id="product-url" type="url" placeholder="https://…" value="${esc(source)}"></label><button class="quiet" type="button" id="inspect-source">Link prüfen</button></div>
          <div class="dialog-row"><label class="small-field">Verkäufertext oder Datenblatt <textarea id="product-text" rows="2" maxlength="15000" placeholder="Breite 120 cm, Tiefe 63,5 cm, Höhe 92 cm"></textarea></label><button class="quiet" type="button" id="read-text">Maße lesen</button></div>
        </details>
      </section>
      <div id="inventory-editor"></div>
    </div>
    <footer class="asset-edit-footer"><p class="form-hint" id="form-hint" role="status"></p><div class="dialog-foot"><button class="quiet" type="button" data-cancel>Abbrechen</button><button class="primary" type="submit">${existing?'Änderungen speichern':'Hinzufügen'}</button></div></footer></form>`,true)
  wireCancel()
  const hint=(message,error=false)=>{const node=E('form-hint');if(node){node.textContent=message;node.classList.toggle('error',error)}}
  const controls=inventoryEditor(E('inventory-editor'),existing,esc)
  controls.onNotice(hint)
  const form=E('asset-form'), submit=form.querySelector('[type="submit"]')
  const markPending=delta=>{pendingFiles+=delta;submit.disabled=pendingFiles>0}
  const showFiles=()=>{
    if(!form.isConnected)return
    const row=file=>`<div class="reference-row"><span>${esc(file.name)}</span><button class="quiet" type="button" data-remove-ref="${esc(file.id)}" aria-label="Datei ${esc(file.name)} entfernen">${icon('x')}</button></div>`
    E('asset-references').innerHTML=files.filter(file=>file.kind!=='model').map(row).join('')
    E('asset-model-file').innerHTML=files.filter(file=>file.kind==='model').map(row).join('')
    E('reference-empty').hidden=Boolean(files.some(file=>file.kind==='photo')||listingPhoto(E('product-url').value.trim()))
  }
  showFiles()
  form.addEventListener('click',e=>{
    const button=e.target.closest('[data-remove-ref]')
    if(button){files=files.filter(file=>file.id!==button.dataset.removeRef);showFiles();resetPreview()}
  })
  for(const [id,kind] of [['model-file','model'],['reference-photos','photo'],['reference-scans','scan']]){
    E(id).onchange=async e=>{
      const input=e.target, selected=[...input.files];input.value=''
      if(!selected.length)return
      input.disabled=true;markPending(1)
      try{
        const count=files.filter(file=>kind!=='model'||file.kind!=='model').length
        if(count+selected.length>16)throw new Error('Bis zu 16 Referenzdateien pro Eintrag.')
        const attached=[]
        for(const file of selected){
          if(kind==='model'){
            if(file.size>fileLimit)throw new Error('Ein Modell darf bis zu 32 MiB groß sein.')
            const model=await loadGlb(await file.arrayBuffer())
            if(!form.isConnected||!dialog.open)return
            const modelSizes=[model.size.x,model.size.z,model.size.y].map(n=>Math.round(n*1000))
            dimensions.forEach((field,i)=>{
              const input=el(field), size=modelSizes[i]
              if(!input.value&&size>=1&&size<=15000){
                input.value=size
                candidates[field]={value:size,status:'mesh',source:file.name,detail:'Aus den GLB-Modellgrenzen in Metern abgeleitet',date:date()}
              }
            })
          }
          attached.push(await storeFile(file,kind))
        }
        if(!form.isConnected||!dialog.open)return
        const next=files.filter(file=>kind!=='model'||file.kind!=='model').concat(attached)
        if(next.length>16)throw new Error('Bis zu 16 Referenzdateien pro Eintrag.')
        files=next;showFiles();resetPreview();hint(kind==='model'?'GLB-Modell übernommen.':'Referenzdateien übernommen.')
      }catch(error){if(form.isConnected&&dialog.open)hint(error.message,true)}
      finally{input.disabled=false;markPending(-1)}
    }
  }
  E('inventory-editor').addEventListener('change',async e=>{
    if(e.target.name!=='ies'||!e.target.files[0])return
    const input=e.target,file=input.files[0]
    markPending(1)
    try{
      if(file.size>256000)throw new Error('Das IES-Profil darf bis zu 250 KiB groß sein.')
      const text=await file.text(), profile=parseIES(text)
      if(input.isConnected&&dialog.open)controls.setProfile(text,file,profile.hasBacklight)
    }catch(error){if(input.isConnected&&dialog.open)hint(error.message,true)}
    finally{markPending(-1)}
  })
  const el=field=>dialogContent.querySelector(`[data-form-dimension="${field}"]`)
  const exact=dialogContent.querySelector('[data-form-exact]')
  const status=dialogContent.querySelector('[data-form-status]')
  const fill=(record,{overwrite=false}={})=>{
    if(!E('product-name').value||overwrite)E('product-name').value=record.name
    if(overwrite){exact.value=record.exact;price=record.price;controls.setKind(record.kind,record)
      for(const key of ['manufacturer','model'])form.elements[key].value=record[key]??''
    }
    candidates={}
    for(const k of dimensions){
      const evidence=record.evidence[k], val=el(k).valueAsNumber
      if(overwrite||!Number.isFinite(val))el(k).value=evidence.value??''
      if(evidence.value!==null&&el(k).valueAsNumber===evidence.value)candidates[k]=evidence
    }
  }
  const fromText=(input,url)=>{
    checkedUrl=url
    const data=parseDimensions(input)
    conflicts=data.conflicts
    fill(assetRecord({name:E('product-name').value,sizes:data.sizes,status:'seller',source:url,detail:'Aus dem vorliegenden Quelltext ausgelesen'}))
    const count=data.sizes.filter(Boolean).length
    hint(conflicts.length?`Widersprüchliche Werte. ${conflicts.map(c=>fieldLabels[c.field]+': '+c.values.map(mm).join(' / ')).join(', ')}`:count?`${count} von 3 Maßangaben übernommen. Bitte prüfe ihre Zuordnung.`:'Keine beschrifteten Maße erkannt. Ergänze fehlende Angaben manuell.',conflicts.length>0)
  }
  E('read-text').onclick=()=>fromText(E('product-text').value,safeUrl(E('product-url').value.trim()))
  const textureImage=E('texture-image')
  const photoOption=()=>form.querySelector('[name="photoTexture"]')
  if(suggested&&photoOption())photoOption().checked=true
  const modelCanvas=E('editor-model-preview'), modelButton=E('model-preview')
  const previewImage=E('product-preview'), emptyPhoto=E('photo-empty')
  const showVisual=()=>{
    const model=Boolean(closeModelPreview)
    modelCanvas.hidden=!model
    modelButton.textContent=model?'Foto ansehen':'3D ansehen'
    modelButton.setAttribute('aria-pressed',String(model))
    previewImage.hidden=model||!image;emptyPhoto.hidden=model||Boolean(image)
    if(image&&previewImage.getAttribute('src')!==image)previewImage.src=image
    E('clear-photo').hidden=!image
  }
  function resetPreview(){
    closeModelPreview?.();closeModelPreview=null
    showVisual()
  }
  dialog.addEventListener('close',()=>closeModelPreview?.(),{once:true})
  const draftMeasures=()=>dimensions.map(k=>el(k).value===''?null:el(k).valueAsNumber)
  modelButton.onclick=()=>{
    if(closeModelPreview){resetPreview();return}
    const sizes=draftMeasures()
    if(sizes.some(n=>!Number.isFinite(n)||n<1||n>15000)){hint('Ergänze Breite, Tiefe und Höhe für die 3D-Vorschau.',true);return}
    const specs=controls.read()
    const asset=assetRecord({design:existing?.design??existing?.id,name:E('product-name').value,...specs,sizes,image,files,
      ...(validPhotoQuad(photoQuad)?{photoQuad,photoRotate}:{})})
    closeModelPreview=previewAsset(modelCanvas,asset)
    if(!closeModelPreview){hint('Die 3D-Vorschau braucht WebGL.',true);return}
    showVisual()
  }
  const drawCrop=()=>{
    E('texture-crop').hidden=!image||!photoOption()
    if(image&&textureImage.getAttribute('src')!==image)textureImage.src=image
    E('texture-rotate').checked=photoRotate
    E('texture-points').innerHTML=photoQuad.map(([x,y],i)=>
      '<span style="left:'+x*100+'%;top:'+y*100+'%">'+(i+1)+'</span>').join('')
    const url=E('product-url').value.trim(), reference=listingPhoto(url), card=E('listing-reference')
    card.hidden=!reference
    if(reference){card.querySelector('img').src=reference.image;E('image-source-link').href=kleinanzeigenLink(url).url}
    resetPreview()
  }
  drawCrop()
  form.addEventListener('change',e=>{if(['kind','photoTexture'].includes(e.target.name)||e.target.matches('[data-form-dimension]'))drawCrop()})
  E('texture-rotate').onchange=e=>{photoRotate=e.target.checked;drawCrop()}
  E('texture-reset').onclick=()=>{photoQuad=[];drawCrop()}
  textureImage.onclick=e=>{
    if(photoQuad.length===4)return
    const rect=textureImage.getBoundingClientRect()
    const relative=(n,a,b)=>Math.min(1,Math.max(0,Math.round((n-a)/b*10000)/10000))
    photoQuad.push([relative(e.clientX,rect.left,rect.width),relative(e.clientY,rect.top,rect.height)])
    if(photoQuad.length===4){
      if(validPhotoQuad(photoQuad)){
        const option=photoOption()
        if(option)option.checked=true
        hint('Texturfläche ausgewählt.')
      }else{photoQuad=[];hint('Die Ecken bitte im Uhrzeigersinn setzen.',true)}
    }
    drawCrop()
  }
  const adoptPhoto=(next,quad=[],rotate=false)=>{
    image=next;photoQuad=structuredClone(quad);photoRotate=rotate
    const option=photoOption()
    if(option)option.checked=validPhotoQuad(photoQuad)
    drawCrop();showFiles()
  }
  E('clear-photo').onclick=()=>{E('product-photo').value='';adoptPhoto('')}
  const useLocalPhoto=async file=>{
    if(!file)return
    markPending(1)
    try{
      const photo=await localPhoto(file,960)
      if(form.isConnected&&dialog.open){adoptPhoto(photo);hint('Vorschaubild übernommen.')}
    }catch(error){if(form.isConnected&&dialog.open)hint(error.message,true)}
    finally{markPending(-1)}
  }
  E('product-photo').onchange=e=>useLocalPhoto(e.target.files[0])
  form.addEventListener('paste',e=>{
    const file=[...e.clipboardData.files].find(f=>f.type.startsWith('image/'))
    if(file){e.preventDefault();useLocalPhoto(file)}
  })
  E('inspect-source').onclick=async e=>{
    const input=E('product-url').value.trim(), url=publicUrl(input)
    if(!url){hint('Bitte gib eine vollständige HTTPS-Produktadresse ein.',true);return}
    if(!existing&&kleinanzeigenLink(url)){resetPreview();openListing(url);return}
    const reference=listingPhoto(url)
    if(reference){adoptPhoto(reference.image,reference.quad,reference.rotate);hint('Originalfoto der Anzeige übernommen.');return}
    const u=new URL(url)
    const product=/^(www\.)?ikea\.com$/.test(u.hostname)&&/90399284\/?$/i.test(u.pathname)?rimforsa():
      /^(www\.)?sageappliances\.com$/.test(u.hostname)&&/\/product\/bes875\/?$/i.test(u.pathname)?baristaExpress():null
    if(product){
      resolvedKnown=product;conflicts=[];checkedUrl=url
      fill(product,{overwrite:true});hint('Alle drei Herstellermaße wurden übernommen.')
      return
    }
    const button=e.currentTarget, form=E('asset-form')
    button.disabled=true;hint('Produktseite wird geprüft …')
    try{
      const data=await fetchProduct(url)
      if(!form.isConnected||!dialog.open)return
      if(!E('product-name').value)E('product-name').value=data.title.slice(0,100)
      fromText(data.content,url)
      if(!image&&data.image){
        const photo=await fetchProductPhoto(data.image,url)
        if(form.isConnected&&dialog.open&&!image){adoptPhoto(photo);hint('Produktfoto übernommen. Prüfe die Maßangaben.')}
      }
    }catch{
      if(form.isConnected&&dialog.open)hint('Die Quelle ist im Browser nur eingeschränkt verfügbar. Du kannst das Anzeigenfoto einfügen und Maße ergänzen.',true)
    }finally{button.disabled=false}
  }
  E('asset-form').onsubmit=e=>{
    e.preventDefault()
    if(pendingFiles)return
    const name=E('product-name').value.trim(), url=safeUrl(E('product-url').value.trim())
    if(!name){hint('Bitte gib einen Namen ein.',true);return}
    if(E('product-url').value.trim()&&!url){hint('Bitte gib eine gültige Produktadresse ein.',true);return}
    if(project.assets.length>=120&&!existing){hint('Es sind bis zu 120 Bibliothekseinträge möglich.',true);return}
    const measures=draftMeasures()
    if(measures.some(n=>n!==null&&(!Number.isFinite(n)||n<1||n>15000))){hint('Maße müssen zwischen 1 und 15.000 mm liegen.',true);return}
    if(existing&&measures.some(n=>n===null)&&project.layouts.some(l=>l.items.some(i=>i.asset===existing.id))){hint('Platzierte Möbel benötigen vollständige Maße.',true);return}
    const sameSource=url===checkedUrl
    const match=resolvedKnown&&sameSource&&name===resolvedKnown.name
    const useExistingSource=existing&&safeUrl(existing.source)===url
    const specs=controls.read()
    if(image&&validPhotoQuad(photoQuad)){specs.photoQuad=photoQuad;specs.photoRotate=photoRotate}
    const record=assetRecord({id:existing?.id,design:existing?.design,name,...specs,sizes:measures,status:status.value,source:url,image,
      exact:resolvedKnown&&!match&&exact.value==='exact'?'unknown':exact.value,price:(match||useExistingSource)?price:null,conflicts,files})
    for(const [i,key] of dimensions.entries()){
      const candidate=candidates[key]
      const eligible=candidate&&(candidate.status==='mesh'||sameSource&&(candidate.status!=='manufacturer'||match))
      const data=(eligible?candidate:null)??(useExistingSource?existing.evidence[key]:null)
      const evidence=record.evidence[key]
      if(data?.value===measures[i]&&data.value!==null)record.evidence[key]=data
      else if(measures[i]===null)evidence.source=''
      else{
        evidence.source=specs.measureReference||(status.value==='seller'?url:'')
        evidence.detail=evidenceNames[status.value]
      }
    }
    if(!change(()=>{
      replaceAsset(record)
      assetId=record.id;inspect='object'
      if(!existing){itemId=null;selection=null}
    })){hint('Prüfe die Abmessungen und Ablagen. Eine Ablage muss innerhalb der Objekttiefe bleiben.',true);return}
    dialog.close();notice('Inventareintrag gespeichert.')
  }
}


E('add-listing').onclick=()=>openListing()
function openListing(initial=''){
  let candidate=null, captured=null
  openDialog('Kleinanzeigen übernehmen',`<form id="listing-form">
    <div class="dialog-row"><label class="small-field">Anzeigenlink <input type="url" id="listing-url" required value="${esc(initial)}" placeholder="https://www.kleinanzeigen.de/s-anzeige/…"></label><a class="quiet outline" id="listing-source" target="_blank" rel="noreferrer" hidden>Anzeige öffnen</a></div>
    <div class="listing-photo-row"><img id="listing-preview" class="listing-image" alt="Vorschaubild der Anzeige" hidden><button type="button" class="quiet outline" id="listing-photo" disabled>Foto aus Anzeige laden</button></div>
    <div class="dialog-row"><label class="small-field">Beschreibung aus der Anzeige <textarea id="listing-text" rows="3" maxlength="15000" placeholder="Breite 120 cm, Tiefe 60 cm, Höhe 75 cm. Preis 40 €"></textarea></label><button class="quiet" type="button" id="listing-read">Maße lesen</button></div>
    <label class="small-field">Name <input id="listing-name" maxlength="100" required placeholder="z. B. Sideboard aus Eiche"></label>
    <div class="inline-fields">${dimensions.map(k=>field(fieldLabels[k],k,null,'mm','listing-dimension')).join('')}</div>
    <div class="inline-fields two">
      <label class="small-field">Angebotspreis in € <input type="number" id="listing-price" min="0" max="999999" step=".01"></label>
      ${selectField('Eigene Maßangaben','status',[['estimate','Geschätzt'],['manual','Gemessen'],['seller','Verkäuferangabe']],'estimate','listing-status')}
    </div>
    <div class="inline-fields two">
      ${selectField('Möbeltyp','kind',[['auto','Automatischer Vorschlag'],...Object.entries(listingKinds)],'auto','listing-kind')}
      <p class="context-text" id="listing-model" aria-live="polite">Modellvorschlag: Maßbox</p>
    </div>
    <p class="form-hint" id="listing-hint" role="status">Du kannst die Anzeige auch ohne Maße merken.</p>
    <footer class="dialog-foot listing-actions">
      <button class="quiet" type="button" data-cancel>Abbrechen</button>
      <button class="quiet outline" type="submit" value="save">Merken</button>
      <button class="primary" type="submit" value="place" id="listing-place" disabled>Speichern &amp; platzieren</button>
    </footer>
  </form>`)
  wireCancel()
  const form=E('listing-form'), urlField=E('listing-url'), name=E('listing-name'), amount=E('listing-price')
  const hint=(text,error=false)=>{
    E('listing-hint').textContent=text
    E('listing-hint').classList.toggle('error',error)
  }
  const fields=[...form.querySelectorAll('[data-listing-dimension]')]
  const kindControl=form.querySelector('[data-listing-kind]')
  const kind=()=>kindControl.value==='auto'?suggestListingKind(name.value,E('listing-text').value):kindControl.value
  const syncModel=()=>{
    E('listing-model').textContent=(kindControl.value==='auto'?'Modellvorschlag':'Modelltyp')+': '+listingKinds[kind()]
  }
  const values=()=>fields.map(el=>el.value===''?null:el.valueAsNumber)
  const full=()=>values().every(n=>Number.isFinite(n)&&n>=1&&n<=15000)
  const photoButton=E('listing-photo'), photoPreview=E('listing-preview')
  const displayPhoto=(source)=>{
    const photo=listingPhoto(source?.url)??(captured?.id===source?.id?captured:null)
    photoPreview.hidden=!photo
    if(photo)photoPreview.src=photo.image
    photoButton.disabled=!source||Boolean(photo)
    photoButton.hidden=Boolean(photo)
    return photo
  }
  function syncLink(){
    const source=kleinanzeigenLink(urlField.value.trim()), a=E('listing-source')
    a.hidden=!source
    if(source){a.href=source.url;if(!name.value)name.value=source.title}
    displayPhoto(source)
    return source
  }
  photoButton.onclick=async()=>{
    const source=syncLink()
    if(!source)return
    photoButton.disabled=true
    try{
      const product=await fetchProduct(source.url)
      if(!product.image)throw new Error('Kein Foto in der Quelle gefunden.')
      const image=await fetchProductPhoto(product.image,source.url)
      if(form.isConnected&&dialog.open&&kleinanzeigenLink(urlField.value)?.id===source.id){
        captured={id:source.id,image};displayPhoto(source)
      }
    }catch{
      if(form.isConnected&&dialog.open)hint('Das Anzeigenfoto kann hier nicht automatisch geladen werden. Du kannst einen Screenshot ins Formular einfügen.',true)
    }finally{if(form.isConnected&&dialog.open)syncLink()}
  }
  form.addEventListener('paste',async e=>{
    const source=kleinanzeigenLink(urlField.value), file=[...e.clipboardData.files].find(f=>f.type.startsWith('image/'))
    if(!file||!source)return
    e.preventDefault()
    try{
      const image=await localPhoto(file,960)
      if(form.isConnected&&dialog.open&&kleinanzeigenLink(urlField.value)?.id===source.id){
        captured={id:source.id,image};displayPhoto(source);hint('Vorschaubild übernommen.')
      }
    }catch(error){if(form.isConnected&&dialog.open)hint(error.message,true)}
  })
  form.addEventListener('input',()=>{E('listing-place').disabled=!full();syncModel()})
  urlField.oninput=()=>{syncLink();syncModel()}
  kindControl.onchange=syncModel
  E('listing-read').onclick=()=>{
    const source=syncLink()
    if(!source){hint('Füge zuerst den Link zur einzelnen Anzeige ein.',true);return}
    const data=readListing(E('listing-text').value)
    candidate={...data,source:source.url}
    data.sizes.forEach((value,i)=>{if(value!==null&&!fields[i].value)fields[i].value=value})
    if(data.price!==null&&!amount.value)amount.value=data.price
    const count=data.sizes.filter(n=>n!==null).length
    const conflict=data.conflicts.map(c=>fieldLabels[c.field]+': '+c.values.map(mm).join(' / ')).join(', ')
    hint(conflict?'Widerspruch in der Anzeige: '+conflict+'. Bitte prüfen.':
      count?count+' von 3 Maßen erkannt. Prüfe sie vor dem Platzieren.':
      data.ambiguousSize?'Die Reihenfolge der Maße ist offen. Ordne Breite, Tiefe und Höhe zu.':'Trage die Maße ein oder merke die Anzeige.',Boolean(conflict))
    E('listing-place').disabled=!full()
  }
  form.onsubmit=e=>{
    e.preventDefault()
    const source=syncLink()
    if(!source){hint('Der Link muss zu einer einzelnen Kleinanzeigen-Anzeige führen.',true);return}
    const existing=project.assets.find(a=>kleinanzeigenLink(a.source)?.id===source.id)
    if(existing){
      itemId=null;assetId=existing.id;inspect='object';selection=null;render()
      dialog.close();notice('Die Anzeige ist bereits in deiner Bibliothek.');return
    }
    if(project.assets.length>=120){hint('Die Bibliothek ist voll.',true);return}
    const dims=values(), title=name.value.trim()
    if(!title){hint('Ergänze einen Namen.',true);return}
    if(dims.some(n=>n!==null&&(!Number.isFinite(n)||n<1||n>15000))){hint('Maße müssen zwischen 1 und 15.000 mm liegen.',true);return}
    const shouldPlace=e.submitter?.value==='place'
    if(shouldPlace&&!full()){hint('Zum Platzieren brauchst du alle drei Maße.',true);return}
    const evidence=candidate?.source===source.url?candidate:null
    const photo=displayPhoto(source)
    const record=assetRecord({name:title,kind:kind(),sizes:dims,image:photo?.image,acquisition:'planned',source:source.url,status:form.querySelector('[data-listing-status]').value,
      exact:'unknown',conflicts:evidence?.conflicts??[],
      price:amount.value===''?null:{amount:amount.valueAsNumber,currency:'EUR',date:date(),source:'seller'}})
    if(record.kind==='lowboard'){
      record.physical=properties(record)
      record.physical.components[0].reach=Math.min(6000,Math.round((dims[0]??800)/2))
    }
    if(photo?.quad&&['rug','canvas'].includes(record.kind)){
      record.photoQuad=photo.quad;record.photoRotate=photo.rotate;record.physical={...properties(record),photoTexture:true}
    }
    for(const [i,key] of dimensions.entries()){
      const field=record.evidence[key]
      if(dims[i]!==null&&evidence?.sizes[i]===dims[i]){
        field.status='seller';field.detail='Aus kopiertem Anzeigentext übernommen'
      }else if(field.status!=='seller')field.source=''
    }
    let placed=false
    if(!change(()=>{
      project.assets.push(record);itemId=null;assetId=record.id;inspect='object';selection=null
      if(shouldPlace&&activeLayout(project).items.length<180){
        const {item,found}=placementCandidate(record)
        if(found){activeLayout(project).items.push(item);itemId=item.id;placed=true}
      }
    }))return
    dialog.close();notice(placed?'Anzeige gespeichert und Möbel platziert.':shouldPlace?
      'Anzeige gespeichert. Für dieses Möbel wurde kein Platz zugewiesen.':'Anzeige in der Bibliothek gemerkt.')
  }
  syncLink();syncModel()
}
const directModel=new URL(location.href).searchParams.get('view')==='3d'
frameMode(!directModel&&(project.origin==='schematic'||project.active==='example')?'photo':'3d',{fit:true})
render(true)
persist()
openMarkerHash()
window.addEventListener('hashchange',openMarkerHash)
if(loadMessage)notice(loadMessage)
