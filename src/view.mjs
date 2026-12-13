import * as T from '../vendor/three.module.min.js'
import {reflections} from './mirror.mjs'
import {floorShadows} from './floor-shadows.mjs'
import {interiorPiece} from './interior-pieces.mjs'
import {windowLight,makeFinishingPass,courtyard,slabShadow} from './atmosphere.mjs'
import { OrbitControls } from '../vendor/OrbitControls.js'
import {detailFurniture,furnitureFinish} from './furniture-view.mjs'
import {lightFor,inventoryStatus,statusColors,properties} from './inventory.mjs'
import {fitModel,savedModel} from './glb.mjs'
import {lampLight} from './photometry.mjs'
import {nearestMarkedWall,wallAnchor,wallMarkerPosition} from './markers.mjs'
import {interiorView,makeInteriorNavigation} from './photo-camera.mjs'
import {beveledBox,contactTexture,interiorTextures,makeInteriorEnvironment} from './photo-render.mjs'
import { ceilingSections } from './sunlight.mjs'
import { activeLayout, bounds, ceilingHeight, elementOutline, footprint, intervalInside, itemFindings, itemPose, known, planeHeight, roomPoly, roomSlope, roofProfiles, scenePoints, sizes, slopedOutline, swingLeaves, wallFrame, wallHeight, windowOutline } from './model.mjs'
const M = n => n / 1000
const hex = n => new T.Color(n)
const clamp = (n,a,b) => Math.min(b,Math.max(a,n))
const shift=(p,d,t)=>p.map((v,i)=>v+d[i]*t)
const wallOrder = (a,b)=>a.at-b.at
const paths = (p,plane) => p.map(([x,z])=>[x,plane([x,z]),z])
const planText=value=>value.replace(/\s*[·—]\s*/g,', ')
const material = (color,other={}) => new T.MeshStandardMaterial({color,roughness:.83,...other})
const shapeOf = polygon => new T.Shape(polygon.map(([x,z])=>new T.Vector2(M(x),M(z))))
function shell(geometry, mat, parent) {
  const obj=new T.Mesh(geometry,mat);obj.receiveShadow=true;obj.castShadow=true;parent.add(obj);return obj
}
function floor(p,height,thickness,mat,parent) {
  const geo=new T.ExtrudeGeometry(shapeOf(p),{depth:M(thickness),bevelEnabled:false})
  const mesh=shell(geo,mat,parent)
  mesh.rotation.x=Math.PI/2;mesh.position.y=M(height)
  if(height<=0)mesh.userData.skipFloorShadow=true
  return mesh
}
function box(parent,x,y,z,w,h,d,mat) {
  const obj=shell(new T.BoxGeometry(M(w),M(h),M(d)),mat,parent)
  obj.position.set(M(x),M(y),M(z))
  return obj
}
function surface(parent, points, texture, holes=[]) {
  const plan=shape=>shape.map(([x,,z])=>new T.Vector2(x,z))
  const vertices=[...points,...holes.flat()].map(([x,y,z])=>new T.Vector3(M(x),M(y),M(z)))
  const geometry=new T.BufferGeometry().setFromPoints(vertices)
  geometry.setAttribute('uv',new T.Float32BufferAttribute(vertices.flatMap(v=>[v.x,v.z]),2))
  const indices=T.ShapeUtils.triangulateShape(plan(points),holes.map(plan)).flat()
  geometry.setIndex(indices);geometry.computeVertexNormals()
  return shell(geometry,texture,parent)
}
function verticalWall(parent,frame,thickness,from,to,bottom,h0,h1,mat) {
  const mid=(from+to)/2, span=to-from
  if(span<1||Math.max(h0,h1)<=bottom)return
  const shape=new T.Shape()
  shape.moveTo(-M(span)/2,M(bottom));shape.lineTo(M(span)/2,M(bottom))
  shape.lineTo(M(span)/2,M(Math.max(h1,bottom)));shape.lineTo(-M(span)/2,M(Math.max(h0,bottom)));shape.closePath()
  const geo=new T.ExtrudeGeometry(shape,{depth:M(thickness),bevelEnabled:false})
  geo.translate(0,0,-M(thickness)/2)
  const m=shell(geo,mat,parent), pt=shift(frame.a,frame.dir,mid)
  m.position.set(M(pt[0]),0,M(pt[1]));m.rotation.y=-Math.atan2(frame.dir[1],frame.dir[0])
  return m
}

function railing(parent,a,b,bottom,height,kind,mat,cap) {
  const span=Math.hypot(b[0]-a[0],b[1]-a[1])
  if(span<5)return
  const frame={a,dir:[(b[0]-a[0])/span,(b[1]-a[1])/span]}
  const top=bottom+height
  if(kind==='masonry'){
    verticalWall(parent,frame,140,0,span,bottom,top-45,top-45,mat)
    verticalWall(parent,frame,173,0,span,top-45,top,top,cap)
    return
  }
  verticalWall(parent,frame,38,0,span,top-41,top,top,mat)
  const count=Math.max(2,Math.ceil(span/(kind==='ornate'?175:165)))
  for(let i=0;i<=count;i++){
    const point=shift(a,frame.dir,span*i/count)
    box(parent,point[0],bottom+height/2,point[1],i%count===0?37:16,height,18,mat)
  }
  if(kind!=='ornate')return
  verticalWall(parent,frame,26,0,span,bottom+160,bottom+183,bottom+183,mat)
  const panels=Math.max(1,Math.round(span/440))
  for(let i=0;i<panels;i++){
    const mid=(i+.5)*span/panels, radius=Math.min(90,span/panels*.23)
    for(const side of [-1,1]){
      const curve=new T.CatmullRomCurve3(Array.from({length:16},(_,j)=>{
        const t=j/15, angle=t*2.35*Math.PI, width=radius*(1-t*.84)
        const [x,z]=shift(a,frame.dir,mid+side*(radius+Math.sin(angle)*width))
        return new T.Vector3(M(x),M(bottom+height*(.30+side*.16)+Math.cos(angle)*width),M(z))
      }))
      shell(new T.TubeGeometry(curve,16,.007,5,false),mat,parent)
    }
  }
}

function makeFurniture(asset,options) {
  const modeled=interiorPiece(asset,options)??detailFurniture(asset,options)
  if(modeled)return modeled
  const [w,d,h]=sizes(asset), group=new T.Group()
  box(group,0,h/2,0,w,h,d,furnitureFinish(asset,options))
  return group
}

function roundedPath(path,w,d,r) {
  const x=-w/2,z=-d/2
  path.moveTo(x+r,z);path.lineTo(-x-r,z);path.quadraticCurveTo(-x,z,-x,z+r)
  path.lineTo(-x,-z-r);path.quadraticCurveTo(-x,-z,-x-r,-z)
  path.lineTo(x+r,-z);path.quadraticCurveTo(x,-z,x,-z-r)
  path.lineTo(x,z+r);path.quadraticCurveTo(x,z,x+r,z)
  return path
}

function ceramicShell(parent,w,d,r,bottom,height,mat,hollow=0) {
  const outside=roundedPath(new T.Shape(),M(w),M(d),M(r))
  if(hollow)outside.holes.push(roundedPath(new T.Path(),M(w-2*hollow),M(d-2*hollow),M(Math.max(4,r-hollow/2))))
  const geo=new T.ExtrudeGeometry(outside,{depth:M(height),bevelEnabled:false,curveSegments:6})
  const mesh=shell(geo,mat,parent)
  mesh.rotation.x=-Math.PI/2;mesh.position.y=M(bottom)
  return mesh
}

function makeElement(o,showCoffee=true) {
  const group=new T.Group(),{width:w,depth:d,height:h}=o
  const body=material('#eeeae0'), edge=material('#d7d3c7'), metal=material('#777e7b',{metalness:.35})
  const dark=material('#383d3b'), oak=material('#fff',interiorTextures().oakFinish)
  const part=(x,y,z,a,b,c,mat=body)=>{
    if(!['fridge','stove','sink','counter','coffee'].includes(o.type))return box(group,x,y,z,a,b,c,mat)
    const obj=shell(beveledBox(M(a),M(b),M(c),.005),mat,group)
    obj.position.set(M(x),M(y),M(z))
    return obj
  }
  if(o.type==='column'||o.type==='beam'){
    const finish=material(o.color??'#f8f7f2')
    if(o.outline)floor(o.outline.map(([x,z])=>[x*w,z*d]),h,h,finish,group)
    else part(0,h/2,0,w,h,d,finish)
  }else if(['bathtub','toilet','basin'].includes(o.type)){
    const ceramic=material('#fffdf7',{roughness:.2}), inner=material('#e4e4dc',{roughness:.34})
    const fitting=(x,y,z,r)=>{
      const mesh=shell(new T.CylinderGeometry(M(r),M(r),.014,16),metal,group)
      mesh.position.set(M(x),M(y),M(z))
    }
    if(o.type==='bathtub'){
      ceramicShell(group,w,d,135,0,h-44,ceramic,65)
      ceramicShell(group,w,d,135,h-44,44,ceramic,48)
      ceramicShell(group,w-105,d-105,83,42,32,inner)
      fitting(-w*.35,80,0,22)
      part(w*.41,h+34,-d*.25,25,68,28,metal)
      part(w*.41,h+61,-d*.18,27,20,d*.16,metal)
    }else if(o.type==='toilet'){
      part(0,h*.66,-d*.35,w*.93,h*.63,d*.29,ceramic)
      part(0,100,d*.11,w*.52,200,d*.47,ceramic)
      const bowl=shell(new T.SphereGeometry(1,20,12),ceramic,group)
      bowl.position.set(0,M(h*.37),M(d*.13));bowl.scale.set(M(w*.48),M(h*.20),M(d*.35))
      const seat=new T.Group();seat.position.z=M(d*.13);group.add(seat)
      ceramicShell(seat,w*.97,d*.71,Math.min(w,d)*.34,h*.50,38,ceramic,35)
      ceramicShell(seat,w*.74,d*.53,Math.min(w,d)*.22,h*.495,7,inner)
      fitting(0,h*.98,-d*.35,18)
    }else{
      part(0,h*.46,0,w*.91,h*.84,d*.88,body)
      ceramicShell(group,w,d,60,h-94,94,ceramic,45)
      ceramicShell(group,w-65,d-65,38,h-90,21,inner)
      fitting(0,h-67,0,17)
      part(0,h+40,-d*.39,23,80,23,metal)
      part(0,h+73,-d*.32,31,15,d*.18,metal)
    }
  }else if(o.type==='radiator'){
    part(0,h/2,0,w*.55,h,d)
    for(let i=0;i<22;i++)part(w*.25,h/2,(i-10.5)*d/22,w*.54,h*.91,d*.029)
  }else if(o.type==='step'){
    if(o.outline)floor(o.outline.map(([x,z])=>[x*w,z*d]),h,h,[oak,edge],group)
    else part(0,h/2,0,w,h,d,oak)
  }else if(o.type==='grille'){
    const count=Math.max(2,Math.round(w/150))
    for(let i=0;i<=count;i++)part((i/count-.5)*w,h/2,0,14,h,d,metal)
    for(const y of [h*.12,h*.87])part(0,y,0,w,23,d,metal)
  }else if(o.type==='fridge'){
    part(0,h/2,0,w,h,d)
    for(const [y,height] of [[h*.19,h*.36],[h*.69,h*.60]]){
      part(0,y,d*.48,w*.97,height,d*.08,body)
      part(w*.35,y,d*.54,19,height*.24,25,metal)
    }
  }else if(o.type==='coffee'){
    part(0,h-17,0,w,34,d,oak)
    for(const x of [-w*.40,w*.40])for(const z of [-d*.34,d*.34])part(x,(h-35)/2,z,35,h-35,35,oak)
    if(showCoffee){
      part(w*.17,h+128,-d*.13,w*.34,256,d*.56,dark)
      part(w*.17,h+35,d*.17,w*.31,70,d*.18,metal)
      part(w*.17,h+174,d*.16,w*.24,30,d*.13,metal)
    }
  }else{
    part(0,h*.05,-30,w-12,h*.1,d-64,material('#807c74'))
    part(0,h*.51,-12,w-3,h*.82,d-25,material('#817e76'))
    const stone=material('#cfc6b8',{map:interiorTextures().stone,bumpMap:interiorTextures().wallBump,bumpScale:.0018,roughness:.43})
    part(0,h-20,0,w+10,40,d+20,stone)
    if(o.type==='sink'||o.type==='stove'){
      part(0,h+285,-d/2+8,w+25,570,16,material('#d9deda',{map:interiorTextures().tile,roughness:.27}))
      part(0,h+18,-d/2+17,w+25,36,23,stone)
    }
    for(const x of [-w*.25,w*.25]){
      part(x,h*.526,d*.477,w*.493,h*.849,20)
      part(x,h*.81,d*.51,w*.24,15,28,metal)
    }
    if(o.type==='sink'){
      part(0,h+5,0,w*.65,10,d*.66,metal)
      part(-w*.13,h+12,0,w*.33,10,d*.46,dark)
      const curve=new T.CatmullRomCurve3([[0,0],[0,212],[24,277],[90,306],[158,277],[182,198]].map(([z,y])=>new T.Vector3(-M(w*.13),M(h+y),M(-d*.293+z))))
      shell(new T.TubeGeometry(curve,24,.013,12,false),metal,group)
      part(-w*.13,h+44,-d*.293,39,88,39,metal)
      for(let i=0;i<8;i++)part(w*(.09+i*.028),h+13,0,9,3,d*.49,edge)
    }
    if(o.type==='stove'){
      part(0,h+8,0,w*.62,16,d*.75,dark)
      for(const x of [-w*.15,w*.15])for(const z of [-d*.17,d*.17]){
        const burner=shell(new T.CylinderGeometry(M(d*.095),M(d*.095),.021,16),metal,group)
        burner.position.set(M(x),M(h+22),M(z))
      }
    }
  }
  group.position.set(M(o.x),M(o.bottom),M(o.z));group.rotation.y=-(o.rotation??0)*Math.PI/180
  return group
}

export function makeThree(canvas, events) {
  let renderer
  try {renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'})}catch{return null}
  renderer.setPixelRatio(Math.min(2,Math.max(1.35,devicePixelRatio||1)))
  renderer.shadowMap.enabled=true
  renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.type=T.PCFShadowMap
  renderer.outputColorSpace=T.SRGBColorSpace
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.04
  const scene=new T.Scene()
  const camera=new T.OrthographicCamera(-7,7,7,-7,.1,175)
  const photoCamera=new T.PerspectiveCamera(48,1,.035,160)
  const reflectionsPass=reflections(renderer), finishFrame=makeFinishingPass(renderer), softLight=floorShadows(renderer), indirect=windowLight(softLight.uniforms)
  let photo=false, photoDrag=null, yaw=0, pitch=0, lens=19, exterior
  const reflectionTarget=makeInteriorEnvironment(renderer)
  scene.environment=reflectionTarget.texture
  interiorTextures(render)
  const pictureRotation=new T.Euler(0,0,0,'YXZ')
  const pictureDirection=new T.Vector3()
  const orbit=new OrbitControls(camera,canvas)
  orbit.enableDamping=false;orbit.enablePan=true;orbit.minZoom=.44;orbit.maxZoom=4.6
  orbit.maxPolarAngle=Math.PI*.48;orbit.minPolarAngle=Math.PI*.03
  const hemi=new T.HemisphereLight('#fffaf0','#9d927e',2.18)
  const sun=new T.DirectionalLight('#fff4e4',3.0);sun.position.set(-3,11,-3);sun.target.position.set(4,0,3)
  sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.009;sun.shadow.radius=5.4
  Object.assign(sun.shadow.camera,{left:-10,right:10,top:9,bottom:-9,near:.2,far:38})
  sun.shadow.camera.updateProjectionMatrix()
  scene.add(hemi,sun,sun.target)
  let ground
  const marker=new T.Mesh(new T.SphereGeometry(.075,14,9),new T.MeshBasicMaterial({color:'#d0893b'}))
  marker.visible=false;scene.add(marker)
  const wallStartDot=new T.Mesh(new T.SphereGeometry(.045,16,10),new T.MeshBasicMaterial({color:'#377961'}))
  wallStartDot.visible=false;scene.add(wallStartDot)
  let root, shadowEnvelope, daylight, moving, picks=[], current, editMode=false, redrawPending=false, radius=7, horizontalRadius=0, tourFrame=null
  let lowerFront=true, focusId=null
  let navigation, walkFrame=null, walkTime=0, walkRoom=null
  const keys=new Set(), directionKeys=new Set(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'])
  function stopWalking(){
    keys.clear();walkTime=0
    if(walkFrame!==null)cancelAnimationFrame(walkFrame)
    walkFrame=null
  }
  function walk(time){
    const seconds=walkTime?Math.min(.045,(time-walkTime)/1000):1/60
    walkTime=time
    const turn=Number(keys.has('arrowleft'))-Number(keys.has('arrowright'))
    const tilt=Number(keys.has('arrowup'))-Number(keys.has('arrowdown'))
    if(turn||tilt)look(turn*1.45*seconds,tilt*1.1*seconds)
    const forward=Number(keys.has('w'))-Number(keys.has('s'))
    const sideways=Number(keys.has('d'))-Number(keys.has('a'))
    if(forward||sideways){
      navigation??=makeInteriorNavigation(current)
      const speed=1450*seconds/Math.hypot(forward,sideways)
      const {x,z}=photoCamera.position
      const step=navigation.move([x*1000,z*1000],speed*(sideways*Math.cos(yaw)-forward*Math.sin(yaw)),speed*(-sideways*Math.sin(yaw)-forward*Math.cos(yaw)))
      if(step){
        photoCamera.position.set(...step.eye.map(M));render()
        if(walkRoom!==step.room){walkRoom=step.room;events.cameraRoom?.(walkRoom)}
      }
    }
    walkFrame=requestAnimationFrame(walk)
  }
  function setDaylight(light){
    daylight=light
    marker.visible=!photo&&Boolean(light?.spot)
    if(light?.spot)marker.position.set(...light.spot.map(M))
    const b=current?bounds(scenePoints(current)):{left:0,right:10000,front:0,back:10000}
    const half=Math.max(4,Math.hypot(M(b.right-b.left),M(b.back-b.front))*.52+1)
    const dir=light?.vector??[-.87,.38,.31]
    sun.target.position.set(M((b.right+b.left)/2),1.2,M((b.front+b.back)/2))
    sun.position.copy(sun.target.position).add(new T.Vector3(...dir).normalize().multiplyScalar(half+7))
    Object.assign(sun.shadow.camera,{left:-half,right:half,top:half,bottom:-half,far:2*half+14})
    sun.shadow.camera.updateProjectionMatrix()
    sun.castShadow=(light?.direct??1)>.015
    sun.intensity=(light?.direct??1)*(photo?6.18:8.7)
    sun.color.set('#fff6e8').lerp(hex('#ffb16a'),clamp(1-(light?.elevation??21)/23,0,.8))
    const ambient=light?.ambient??1.55
    canvas.parentElement.classList.toggle('night-light',!photo&&ambient<.4)
    const daylightFactor=clamp(ambient/1.48,0,1.3)
    scene.environmentIntensity=(photo?.39:.41)*daylightFactor
    scene.background=photo?exterior:null
    scene.backgroundIntensity=daylightFactor**2*1.93
    scene.backgroundBlurriness=.02
    hemi.intensity=ambient*(photo?.27:.32)
    hemi.color.set(ambient<.4?'#7a92c9':'#f6fbff')
    hemi.groundColor.set('#c8b9a6')
    indirect.setPower(daylightFactor)
    renderer.shadowMap.needsUpdate=true
    render()
  }
  function render() {
    if(redrawPending)return
    redrawPending=true
    requestAnimationFrame(()=>{
      redrawPending=false
      if(canvas.hidden||!canvas.clientWidth)return
      const activeCamera=photo?photoCamera:camera
      const point=events.wallStart?.()
      wallStartDot.visible=Boolean(point)
      if(point)wallStartDot.position.set(M(point[0]),.04,M(point[1]))
      reflectionsPass.render(scene,activeCamera)
      finishFrame(scene,activeCamera)
      const points=new Map()
      for(const marker of current?.markers??[]){
        const coords=wallMarkerPosition(current,marker)
        const actual=new T.Vector3(...coords.map(M))
        if(photo){
          markerRay.set(photoCamera.position,actual.clone().sub(photoCamera.position).normalize())
          markerRay.far=photoCamera.position.distanceTo(actual)-.022
          if(markerRay.intersectObjects([...wallPicks,...picks],false).length)continue
        }
        const p=actual.project(activeCamera)
        if([p.x,p.y,p.z].every(n=>n>=-1&&n<=1))points.set(marker.id,[(p.x+1)*canvas.clientWidth/2,(1-p.y)*canvas.clientHeight/2])
      }
      events.markers?.(points)
    })
  }
  function resize() {
    const {clientWidth:w,clientHeight:h}=canvas
    if(!w||!h)return
    renderer.setSize(w,h,false)
    const a=w/h
    const frame=Math.max(radius,horizontalRadius/a)
    camera.left=-frame*a;camera.right=frame*a;camera.top=frame;camera.bottom=-frame
    camera.updateProjectionMatrix()
    photoCamera.aspect=a;setLens(lens);render()
  }
  function setLens(mm){
    lens=clamp(mm,8,48)
    photoCamera.fov=2*Math.atan(36/(2*lens*Math.max(.75,photoCamera.aspect)))*180/Math.PI
    photoCamera.updateProjectionMatrix()
    if(photo)render()
  }
  function applyLook(){
    pictureRotation.set(pitch,yaw,0)
    photoCamera.quaternion.setFromEuler(pictureRotation)
    render()
  }
  function look(dx,dy){
    yaw+=dx
    pitch=clamp(pitch+dy,-.98,.98)
    applyLook()
  }
  function fitPhoto(project,room){
    const view=interiorView(project,room)
    if(view)setPhotoView(view)
  }
  function setPhotoView(view){
    stopWalking()
    walkRoom=view.room
    photoCamera.position.set(...view.eye.map(M))
    aimAt(view.target)
    if(view.lens) setLens(view.lens)
    events.cameraRoom?.(view.room)
  }
  function aimAt(point){
    photoCamera.lookAt(...point.map(M))
    photoCamera.getWorldDirection(pictureDirection)
    yaw=Math.atan2(-pictureDirection.x,-pictureDirection.z)
    pitch=Math.asin(pictureDirection.y)
    applyLook()
  }
  function setPhoto(enabled){
    if(photo===enabled)return
    photo=enabled;orbit.enabled=!enabled;photoDrag=null
    stopWalking()
    stopTour()
    if(enabled)exterior??=courtyard()
    renderer.toneMappingExposure=enabled?1.03:1.04
    setDaylight(daylight)
  }
  async function capturePhoto(){
    const activeCamera=photo?photoCamera:camera
    const [w,h]=[canvas.clientWidth,canvas.clientHeight]
    if(!w||!h)throw new Error('Die Ansicht ist gerade nicht sichtbar.')
    const max=Math.min(2400,renderer.capabilities.maxTextureSize)
    const scale=max/Math.max(w,h), ratio=renderer.getPixelRatio()
    softLight.flush()
    const still=document.createElement('canvas')
    still.width=Math.round(w*scale);still.height=Math.round(h*scale)
    try{
      renderer.setPixelRatio(1);renderer.setSize(still.width,still.height,false)
      reflectionsPass.render(scene,activeCamera)
      finishFrame(scene,activeCamera)
      const ctx=still.getContext('2d')
      if(!photo){
        const palette=getComputedStyle(canvas),w=still.width,h=still.height
        ctx.save();ctx.scale(w,h)
        const paper=ctx.createRadialGradient(.44,.34,0,.44,.34,.72)
        paper.addColorStop(0,palette.getPropertyValue('--canvas-light').trim())
        paper.addColorStop(1,palette.getPropertyValue('--canvas').trim())
        ctx.fillStyle=paper;ctx.fillRect(0,0,1,1);ctx.restore()
      }
      ctx.drawImage(canvas,0,0)
      return new Promise((resolve,reject)=>still.toBlob(blob=>{
        if(blob)resolve(blob)
        else reject(new Error('Das Foto konnte nicht gespeichert werden.'))
      },'image/png'))
    }finally{
      renderer.setPixelRatio(ratio);resize()
    }
  }
  const observer=new ResizeObserver(resize);observer.observe(canvas)
  orbit.addEventListener('change',render)
  function stopTour() {
    if(tourFrame===null)return
    cancelAnimationFrame(tourFrame)
    tourFrame=null
    events.tourChange?.(false)
  }
  function toggleTour() {
    if(tourFrame!==null){stopTour();return}
    const start=performance.now(), from=new T.Spherical().setFromVector3(camera.position.clone().sub(orbit.target))
    const point=new T.Vector3(), step=now=>{
      const t=clamp((now-start)/13500,0,1)
      const eased=t*t*(3-2*t)
      const angle=from.theta+2*Math.PI*eased
      point.setFromSphericalCoords(from.radius,from.phi,angle)
      camera.position.copy(orbit.target).add(point)
      orbit.update()
      if(t===1)stopTour()
      else tourFrame=requestAnimationFrame(step)
    }
    events.tourChange?.(true)
    tourFrame=requestAnimationFrame(step)
  }
  canvas.addEventListener('pointerdown',stopTour,{capture:true})
  canvas.addEventListener('wheel',stopTour,{passive:true})
  function fit(project,room=null) {
    stopTour()
    const previous=focusId
    focusId=room?.id??null
    if(!photo&&lastSelection&&previous!==focusId&&project===current)update(...lastSelection)
    const b=bounds(room?roomPoly(project,room):scenePoints(project)), x=M((b.right+b.left)/2),z=M((b.front+b.back)/2)
    const width=M(b.right-b.left), depth=M(b.back-b.front), span=Math.max(width,depth)
    const points=room?roomPoly(project,room):scenePoints(project)
    const extent=new T.Box3()
    orbit.target.set(x,.85,z)
    camera.position.copy(orbit.target).addScaledVector(new T.Vector3(.85,1.26,-1.14),Math.max(4,span))
    camera.lookAt(orbit.target);camera.updateMatrixWorld()
    for(const point of points){
      for(const height of [-.2,M(ceilingHeight(project,point,room?.id))]){
        const v=new T.Vector3(M(point[0]),height,M(point[1])).applyMatrix4(camera.matrixWorldInverse)
        extent.expandByPoint(v)
      }
    }
    const center=extent.getCenter(new T.Vector3()),size=extent.getSize(new T.Vector3())
    center.z=0;center.applyQuaternion(camera.quaternion)
    orbit.target.add(center);camera.position.add(center)
    horizontalRadius=size.x*.56+.1;radius=Math.max(1.7,size.y*.565)
    camera.zoom=1;orbit.update();resize()
  }
  function update(project,selected,roofOn,editing=false,target=null) {
    current=project;editMode=editing
    navigation=null
    lastSelection=[project,selected,roofOn,editing,target]
    const customCoffee=activeLayout(project).items.flatMap(item=>{
      const asset=project.assets.find(a=>a.id===item.asset)
      if(asset?.kind!=='espresso'||inventoryStatus(asset)==='excluded'||!item.mount?.target)return []
      const [type,id]=JSON.parse(item.mount.target)
      return type==='element'?[id]:[]
    })
    const signature=JSON.stringify([photo,lowerFront,focusId,customCoffee,project.origin,project.points,project.walls,project.rooms,project.openings,project.balconies,project.roof,project.roofWindows,project.elements,roofOn,editing,['element','wall'].includes(target?.kind)?target.id:null])
    if(signature===architectureSignature){drawFurniture(project,selected);return}
    architectureSignature=signature
    if(root){
      scene.remove(root)
      const mats=new Set()
      root.traverse(o=>{o.geometry?.dispose();if(o.material)for(const m of [o.material].flat())mats.add(m)})
      for(const m of mats)m.dispose()
    }
    root=new T.Group();scene.add(root);architecturePicks=[];wallPicks=[];wallEdges=[]
    shadowEnvelope=new T.Group();root.add(shadowEnvelope)
    ground?.material.map.dispose()
    ground=null
    if(!photo){
      const plots=[...project.rooms.map(r=>roomPoly(project,r)),...project.balconies.map(b=>b.polygon)]
      ground=slabShadow(plots,bounds(scenePoints(project)))
      root.add(ground)
    }
    setDaylight(daylight)
    indirect.update(project)
    const photoMaterials=interiorTextures()
    const plaster={bumpMap:photoMaterials.wallBump,bumpScale:.0005,roughness:.93}
    const ceilingMat=photo?material('#faf9f5',{...plaster,side:T.DoubleSide}):null
    const skylight=photo?material('#becfd8',{transparent:true,opacity:.14,side:T.DoubleSide,roughness:.12,depthWrite:false}):null
    const shadowMat=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,side:T.DoubleSide})
    for(const part of ceilingSections(project)){
      const y=([x,z])=>part.base+part.rx*x+part.rz*z
      const outline=paths(part.outline,y), holes=part.holes.map(hole=>paths(hole,y))
      if(photo){
        surface(root,outline,ceilingMat,holes).userData.skipFloorShadow=true
        for(const hole of part.holes){
          const cx=hole.reduce((sum,p)=>sum+p[0],0)/hole.length,cz=hole.reduce((sum,p)=>sum+p[1],0)/hole.length
          const inset=hole.map(([x,z])=>[x+Math.sign(cx-x)*37,z+Math.sign(cz-z)*37])
          surface(root,paths(hole,at=>y(at)-27),ceilingMat,[paths(inset,at=>y(at)-27)]).userData.skipFloorShadow=true
          const glass=surface(root,paths(inset,at=>y(at)+14),skylight)
          glass.castShadow=false
          const opening=(project.roofWindows??[]).find(w=>intervalInside(windowOutline(w),[cx,cz]))
          if(opening){glass.userData.target={kind:'roof-window',id:opening.id};architecturePicks.push(glass)}
        }
      }else surface(shadowEnvelope,outline,shadowMat,holes).receiveShadow=false
    }
    const floorFinish=photoMaterials.oakFinish
    const skirt=material('#f5f2ea',{roughness:.62})
    const wallMat=material('#f5f2eb',plaster), plank=material('#fffaf3',floorFinish)
    const translucentWall=wallMat.clone()
    Object.assign(translucentWall,{transparent:true,opacity:.36,depthWrite:false})
    const wallLine=new T.LineBasicMaterial({color:'#617b71',transparent:true,opacity:.68})
    const chosenLine=new T.LineBasicMaterial({color:'#368569'})
    const edge=material('#54463e'), tile=material('#aa9f90',{map:photoMaterials.tile,roughness:.78}), rail=material('#333737',{metalness:.6,roughness:.42}), masonry=material('#c8baa3'), coping=material('#e1d3bd')
    const glass=material('#d4e5e9',{transparent:true,opacity:photo?.055:.24,roughness:.085,depthWrite:false,envMapIntensity:1.5})
    const handle=material('#917860',{roughness:.27,metalness:.75})
    const frameMat=material('#eee9df',{roughness:.38}), roofMat=material('#a28872',{transparent:true,opacity:.24,depthWrite:false,side:T.DoubleSide})
    const focus=project.rooms.find(r=>r.id===focusId)
    const planBounds=bounds(focus?roomPoly(project,focus):Object.values(project.points)), sx=planBounds.right-planBounds.left, sz=planBounds.back-planBounds.front
    const localRoof=Boolean(project.roof.room)
    const wetTile=material('#cac3b9',{map:photoMaterials.tile,bumpMap:photoMaterials.tile,bumpScale:.007,roughness:.45}), kitchenPlank=material('#f9f2ea',floorFinish)
    for(const r of project.rooms){
      const poly=roomPoly(project,r)
      const finish=r.id==='bath'||/^(Bad|Bathroom|WC|Badezimmer)$/i.test(r.name)?wetTile:r.id==='kitchen'?kitchenPlank:plank
      floor(poly,0,142,[finish,edge],root)
      if(!photo&&roofOn&&!localRoof) {
        const roof=surface(root,paths(poly,p=>planeHeight(project.roof,p)),roofMat)
        roof.castShadow=false
        const perimeter=poly.concat([poly[0]]).map(([x,z])=>new T.Vector3(M(x),M(planeHeight(project.roof,[x,z])),M(z)))
        root.add(new T.Line(new T.BufferGeometry().setFromPoints(perimeter),new T.LineBasicMaterial({color:'#8e6751'})))
      }
    }
    if(!photo&&roofOn&&localRoof){
      const roofGlass=material('#83adbc',{transparent:true,opacity:.67,depthWrite:false,side:T.DoubleSide})
      for(const profile of roofProfiles(project.roof)){
        const outline=slopedOutline(project,true,profile.room)
        if(outline.length<3)continue
        const windows=(project.roofWindows??[]).filter(w=>(w.room??project.roof.room)===profile.room).map(windowOutline)
        const y=p=>planeHeight(profile,p)
        surface(root,paths(outline,y),roofMat,windows.map(poly=>paths(poly,y))).castShadow=false
        for(const polygon of windows){
          const vertices=paths(polygon,p=>y(p)+8)
          surface(root,vertices,roofGlass).castShadow=false
          root.add(new T.LineLoop(new T.BufferGeometry().setFromPoints(vertices.map(p=>new T.Vector3(...p.map(M)))),new T.LineBasicMaterial({color:'#436f79'})))
        }
        root.add(new T.LineLoop(new T.BufferGeometry().setFromPoints(paths(outline,y).map(p=>new T.Vector3(...p.map(M)))),new T.LineBasicMaterial({color:'#a08065'})))
      }
    }
    for(const balcony of project.balconies){
      floor(balcony.polygon,-23,140,[tile,edge],root)
      for(let i=0;i<balcony.polygon.length;i++){
        if((balcony.openEdges??[0]).includes(i))continue
        const a=balcony.polygon[i],b=balcony.polygon[(i+1)%balcony.polygon.length]
        railing(root,a,b,-23,balcony.railingHeight??610,balcony.railing,balcony.railing==='masonry'?masonry:rail,coping)
      }
    }
    const bathTile=material('#e4e6df',{map:photoMaterials.tile,bumpMap:photoMaterials.tile,bumpScale:.003,roughness:.28})
    for(const wall of project.walls){
      const f=wallFrame(project,wall)
      const {display}=wall, simplified=display==='hidden'||display==='outline'
      const selectedWall=target?.kind==='wall'&&target.id===wall.id
      const [ax,az]=f.a, [bx,bz]=f.b
      const taller=(az>planBounds.back-sz*.09&&bz>planBounds.back-sz*.09)||(ax<planBounds.left+sx*.09&&bx<planBounds.left+sx*.09)
      const at = t=>shift(f.a,f.dir,t)
      const adjoining=(photo||focus&&focus.id!==wall.roofRoom)&&wall.roofRoom?project.rooms.filter(r=>r.id!==wall.roofRoom&&r.points.includes(wall.a)&&r.points.includes(wall.b)):[]
      const full=t=>{
        const point=at(t), low=wallHeight(project,wall,point)
        return Math.max(low,...adjoining.map(room=>ceilingHeight(project,point,room.id)))
      }
      const front=Math.max(az,bz)<planBounds.front+sz*.105||Math.min(ax,bx)>planBounds.right-sx*.08
      const section=lowerFront&&front&&!editing&&!roofOn&&!photo&&(!display||display==='auto')&&!wall.custom
      const displayFull=!section&&(display&&display!=='auto'||photo||wall.fullHeight||taller||(!localRoof&&roofOn)||wall.id==='street-return')
      const limit=displayFull?Infinity:section?445:590
      const wallPart=(a,b,low,max=Infinity)=>{
        if(b<=a)return
        const profile=roomSlope(project,wall.roofRoom)
        const raw=t=>profile?planeHeight(profile,at(t)):full(t)
        const ha=raw(a),hb=raw(b)
        const levels=[project.roof.level,wall.height,limit,low,max].filter(Number.isFinite)
        const breaks=[a,...new Set(levels.filter(level=>level>Math.min(ha,hb)&&level<Math.max(ha,hb)).map(level=>a+(b-a)*(level-ha)/(hb-ha)).sort((x,y)=>x-y)),b]
        for(let i=1;i<breaks.length;i++){
          const start=breaks[i-1],end=breaks[i], h0=Math.min(full(start),max), h1=Math.min(full(end),max)
          const finish=simplified?shadowMat:display==='translucent'?translucentWall:wallMat
          const wallMesh=verticalWall(root,f,wall.thickness,start,end,low,Math.min(h0,limit),Math.min(h1,limit),finish)
          if(wallMesh){
            wallMesh.userData.wall=wall
            if(!simplified)wallPicks.push(wallMesh)
            if(display==='outline'||(selectedWall&&display!=='hidden')){
              const edges=new T.LineSegments(new T.EdgesGeometry(wallMesh.geometry),selectedWall?chosenLine:wallLine)
              edges.position.copy(wallMesh.position);edges.rotation.copy(wallMesh.rotation);edges.userData.wall=wall
              root.add(edges)
              if(display==='outline')wallEdges.push(edges)
            }
          }
          if(low===0&&!simplified&&display!=='translucent'){
            if(wall.roofRoom==='bath'||wall.id==='bath-kitchen'||wall.id==='hall-bath'){
              const side=wall.id==='bath-east'||wall.id==='hall-bath'?(wall.id==='bath-east'?1:-1):wall.id==='bath-south'?-1:1
              const face={...f,a:shift(f.a,f.normal,side*(wall.thickness/2+4))}
              const panel=verticalWall(root,face,8,start,end,0,Math.min(h0,limit,1100),Math.min(h1,limit,1100),bathTile)
              if(panel){panel.userData.wall=wall;wallPicks.push(panel)}
            }
            const molding=verticalWall(root,f,wall.thickness+28,start,end,0,Math.min(h0,82),Math.min(h1,82),skirt)
            if(molding)molding.castShadow=false
          }
          if(!displayFull&&Math.max(h0,h1)>limit)verticalWall(shadowEnvelope,f,wall.thickness,start,end,Math.max(low,limit),h0,h1,shadowMat)
        }
      }
      let offset=0
      for(const o of project.openings.filter(o=>o.wall===wall.id).sort(wallOrder)){
        const a=clamp(o.at-o.width/2,0,f.length), b=clamp(o.at+o.width/2,0,f.length)
        wallPart(offset,a,0);wallPart(a,b,0,o.sill);wallPart(a,b,o.sill+o.height)
        if(o.guardHeight&&!simplified){
          const p=shift(at(a),f.normal,123), q=shift(at(b),f.normal,123)
          railing(root,p,q,o.sill,o.guardHeight,'plain',rail,coping)
        }
        const openingPart=mesh=>{
          if(!mesh)return
          mesh.userData.wall=wall;mesh.userData.target={kind:'opening',id:o.id}
          architecturePicks.push(mesh)
        }
        if(o.type==='door'&&!o.glazed&&o.motion!=='sliding'){
          const closed=displayFull&&o.id==='entry'
          if(o.id==='entry'){
            const show=closed&&!simplified
            const slab=verticalWall(show?root:shadowEnvelope,f,36,a,b,o.sill,o.sill+o.height,o.sill+o.height,show?frameMat:shadowMat)
            if(show){
              openingPart(slab)
              if(o.width>450&&o.height>1300){
                const y=o.sill+Math.min(o.height*.52,1040)
                for(const [low,high] of [[o.sill+146,y-120],[y+125,o.sill+o.height-142]]){
                  openingPart(verticalWall(root,f,47,a+126,b-126,low,high,high,skirt))
                  openingPart(verticalWall(root,f,51,a+143,b-143,low+16,high-16,high-16,frameMat))
                }
                const left=o.hinge==='right',knob=left?a+98:b-98
                openingPart(verticalWall(root,f,105,knob-18,knob+18,y-53,y+38,y+38,handle))
                for(const side of [-1,1]){
                  const face={...f,a:shift(f.a,f.normal,side*56)}
                  openingPart(verticalWall(root,face,19,knob-(left?0:112),knob+(left?112:0),y-9,y+10,y+10,handle))
                }
              }
            }
          }
        }
        if(!simplified&&(displayFull||o.glazed||o.id==='kitchen-window')){
          const top=o.sill+o.height
          const jamb=(start,end)=>openingPart(verticalWall(root,f,wall.thickness*.66,start,end,o.sill,top,top,frameMat))
          jamb(a,a+42);jamb(b-42,b)
          openingPart(verticalWall(root,f,wall.thickness*.66,a,b,top-42,top,top,frameMat))
          if(displayFull){
            const trim=(start,end,base,height)=>openingPart(verticalWall(root,f,wall.thickness+32,start,end,base,height,height,skirt))
            trim(a-54,a+6,o.sill,top+54);trim(b-6,b+54,o.sill,top+54)
            trim(a+6,b-6,top-5,top+54)
            if(o.type==='window'||o.glazed){
              const lip=(start,end,base,height)=>openingPart(verticalWall(root,f,wall.thickness*.52,start,end,base,height,height,skirt))
              lip(a+42,a+68,o.sill+36,top-42);lip(b-68,b-42,o.sill+36,top-42)
              lip(a+68,b-68,top-68,top-42)
              if(o.width>1200&&o.leaves!==2)jamb((a+b)/2-24,(a+b)/2+24)
              if(o.height>1700)lip(a+56,b-56,top-415,top-374)
            }
          }
          if(o.type==='window')verticalWall(root,f,wall.thickness+54,a,b,Math.max(0,o.sill-14),o.sill+12,o.sill+12,skirt)
          if(o.type==='window'||o.motion==='sliding'||o.leaves===2||o.glazed){
            if(o.width>410&&o.height>480){
              const stem=o.leaves===2?o.at-17:o.hinge==='right'?a+51:b-51
              const y=o.sill+o.height*.46
              for(const side of [-1,1]){
                const face={...f,a:shift(f.a,f.normal,side*(wall.thickness*.33+16))}
                openingPart(verticalWall(root,face,28,stem-10,stem+10,y-99,y+26,y+26,handle))
              }
            }
            const pane=verticalWall(root,f,18,a+42,b-42,o.sill+42,top-42,top-42,glass)
            if(pane){pane.castShadow=false;openingPart(pane)}
            openingPart(verticalWall(root,f,wall.thickness*.65,a,b,o.sill,o.sill+42,o.sill+42,frameMat))
            if(o.leaves===2)jamb((a+b)/2-21,(a+b)/2+21)
          }
        }
        offset=Math.max(offset,b)
      }
      wallPart(offset,f.length,0)
    }
    const place=(group,target)=>{
      group.traverse(object=>{
        if(object.isMesh){object.userData.target=target;architecturePicks.push(object)}
      })
      root.add(group)
    }
    for(const o of project.elements??[]){
      if(!o.visible)continue
      place(makeElement(o,!customCoffee.includes(o.id)),{kind:'element',id:o.id})
      if(editMode&&target?.kind==='element'&&target.id===o.id){
        const corners=elementOutline(o).map(([x,z])=>new T.Vector3(M(x),.035,M(z)))
        root.add(new T.LineLoop(new T.BufferGeometry().setFromPoints(corners),new T.LineBasicMaterial({color:'#49755e'})))
      }
    }
    if(!photo)addStyling(project)
    indirect.apply(root)
    drawFurniture(project,selected)
  }

  const furnitureRoot=new T.Group()
  scene.add(furnitureRoot)
  const templates=new Map()
  let architecturePicks=[],wallPicks=[],wallEdges=[], architectureSignature, lastSelection
  function disposeTemplate(object){
    const resources=new Set()
    object.traverse(o=>{
      if(o.geometry)resources.add(o.geometry)
      if(o.material)for(const mat of [o.material].flat())resources.add(mat)
    })
    for(const resource of resources)resource.dispose()
  }
  function assetUpdated(){if(lastSelection)update(...lastSelection)}
  function drawFurniture(project,selected){
    for(const object of furnitureRoot.children){
      object.traverse(o=>{
        if(o.isLight)o.shadow?.dispose()
        if(o.isLine||o.userData.photoContact){o.geometry.dispose();o.material.dispose()}
        if(o.userData.litDiffuser)o.material.dispose()
      })
    }
    reflectionsPass.reset()
    furnitureRoot.clear();picks=[...architecturePicks]
    const layout=activeLayout(project), assets=new Map(project.assets.map(a=>[a.id,a]))
    const visible=layout.items.filter(item=>inventoryStatus(assets.get(item.asset))!=='excluded')
    const shadowBudget=visible.filter(item=>{
      const light=lightFor(assets.get(item.asset))
      return light?.shadows&&(item.lightOn??light.on)&&(!light.dimmable||(item.brightness??light.brightness)>0)
    }).sort((a,b)=>Number(b.id===selected)-Number(a.id===selected)).slice(0,4)
    const retained=new Set(),shadowLayout=[]
    for(const item of visible){
      const asset=assets.get(item.asset);if(!known(asset))continue
      const pose=itemPose(project,item), light=lightFor(asset)
      const lod=visible.length>50&&item.id!==selected?0:1
      const opened=item.opened??0
      const file=asset.files?.find(f=>f.kind==='model'), imported=file&&savedModel(file.id,assetUpdated)
      const key=JSON.stringify([asset.id,asset.design,sizes(asset),asset.kind,asset.color,asset.physical,asset.plant,asset.physical?.photoTexture?[asset.image,asset.photoQuad,asset.photoRotate]:null,
        light&&[light.type,light.x,light.y,light.z,light.type==='softbox'?light.pitch:null],opened,lod])
      const shape=new T.Group(), group=new T.Group()
      if(!photo&&item.mount?.type==='wall'&&item.id!==selected){
        const host=project.walls.find(w=>w.id===item.mount.wall)
        const meshes=wallPicks.filter(m=>m.userData.wall===host)
        if(meshes.length&&meshes.every(m=>{
          m.geometry.computeBoundingBox()
          return m.geometry.boundingBox.max.y<M(pose.y)
        }))continue
      }
      if(imported)shape.add(fitModel(imported,sizes(asset)))
      else{
        retained.add(key)
        if(!templates.has(key))templates.set(key,makeFurniture(asset,{opened,detail:lod,ready:render,photo:Boolean(lod)}))
        shape.add(templates.get(key).clone(true))
      }
      group.add(shape)
      if(!light&&asset.kind!=='rug')shadowLayout.push([asset.id,pose,opened,lod,imported?.uuid,sizes(asset),asset.kind,asset.plant,asset.physical?.opacity])
      group.position.set(M(pose.x),M(pose.y),M(pose.z));group.rotation.y=-pose.rotation*Math.PI/180
      const brightness=light&&(item.lightOn??light.on)?(light.dimmable?(item.brightness??light.brightness)/100:1):0
      shape.traverse(object=>{
        if(object.isMesh){
          object.userData.target={kind:'item',id:item.id};picks.push(object)
          if(object.userData.mirror)reflectionsPass.add(object)
          if(light)object.castShadow=false
          if(brightness&&object.material?.userData?.lampDiffuser){
            object.material=object.material.clone()
            object.material.emissive.set(light.kelvin>=3700?'#fff5eb':'#ffc981')
            object.material.emissiveIntensity=brightness*2.35
            object.userData.litDiffuser=true
          }
        }
      })
      furnitureRoot.add(group)
      if(light){
        const source=lampLight(group,sizes(asset),light,item,shadowBudget.includes(item))
        // Match physical candela values to the relative exposure of the daylight preview.
        if(source)source.intensity*=light.distribution==="omni"?.104:.026
      }
      if(asset.kind==='rug')shape.traverse(obj=>{obj.userData.skipFloorShadow=true})
      if(pose.y<3&&pose.y>=0&&asset.kind!=='rug'){
        const [w,d,h]=sizes(asset)
        const shade=new T.Mesh(new T.PlaneGeometry(M(w)*1.34,M(d)*1.34),
          new T.MeshBasicMaterial({map:contactTexture(),opacity:h>500?.62:.36,transparent:true,depthWrite:false}))
        shade.rotation.x=-Math.PI/2;shade.position.y=.003
        shade.userData.photoContact=true;group.add(shade)
      }
      if(photo)continue
      const marked=project.showStatus!==false&&statusColors[inventoryStatus(asset)]
      if(marked||item.id===selected){
        const error=!marked&&(events.findings??itemFindings)(project,item).issues.length>0
        const poly=footprint(pose,asset), base=M(Math.max(0,pose.y)+Math.min(24,sizes(asset)[2]+2))
        const vertices=poly.map(([x,z])=>new T.Vector3(M(x),base,M(z)))
        const color=marked||(error?'#a63727':'#3c6353')
        const outline=new T.LineLoop(new T.BufferGeometry().setFromPoints(vertices),
          new T.LineBasicMaterial({color,transparent:Boolean(marked),opacity:marked?.78:1,depthTest:false}))
        outline.renderOrder=3;furnitureRoot.add(outline)
      }
    }
    indirect.apply(furnitureRoot)
    softLight.update([root,furnitureRoot],bounds(scenePoints(project)),JSON.stringify(shadowLayout),render)
    if(templates.size>90)for(const [key,obj] of templates){
      if(!retained.has(key)){disposeTemplate(obj);templates.delete(key)}
      if(templates.size<=90)break
    }
    renderer.shadowMap.needsUpdate=true
    render()
  }

  function addStyling(project){
    if(project.origin!=='synthetic')return
    const cocoa=material('#a59e88'), weave=material('#d4bda0'), terra=material('#98614b'), stem=material('#62694e'), leaf=material('#71835c')
    box(root,2250,12,2900,2350,20,1660,weave)
    for(let j=0;j<18;j++)box(root,2250,23,2100+j*91,2300,3,4,cocoa)
    const plant=(x,z,scale)=>{
      const pot=shell(new T.CylinderGeometry(.15*scale,.112*scale,.24*scale,16),terra,root);pot.position.set(M(x),.12*scale,M(z))
      box(root,x,230*scale,z,140*scale,26*scale,140*scale,cocoa)
      for(let i=0;i<6;i++){
        const group=new T.Group, length=.45+(i%3)*.09
        group.position.set(M(x),.19*scale,M(z));group.rotation.y=i*1.05;group.rotation.z=.37+i%2*.13
        const twig=shell(new T.CylinderGeometry(.005,.009,length*scale,6),stem,group);twig.position.y=length*scale*.44
        const blade=shell(new T.SphereGeometry(.10*scale,10,6),leaf,group)
        blade.scale.set(.65,1.65,.18);blade.position.y=length*scale*.83
        group.rotateY(.3);root.add(group)
      }
    }
    plant(380,4520,1.14);plant(4020,580,1.22);plant(7510,4900,.8)
  }

  const ray=new T.Raycaster(),markerRay=new T.Raycaster(), groundPlane=new T.Plane(new T.Vector3(0,1,0),0)
  ray.params.Line.threshold=.045
  let toolPress=null
  function cast(e) {
    const rect=canvas.getBoundingClientRect()
    ray.setFromCamera(new T.Vector2((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2),photo?photoCamera:camera)
  }
  function planePoint(e) {cast(e);return ray.ray.intersectPlane(groundPlane,new T.Vector3())}
  function sceneHit(e){
    cast(e)
    return ray.intersectObjects([...wallPicks,...wallEdges,...picks],false)[0]
  }
  function wallClick(e){
    if(events.wallTool()!=='draw'){
      events.cycleWall(sceneHit(e)?.object.userData.wall?.id);return
    }
    const at=planePoint(e)
    const obstruction=photo&&ray.intersectObjects(wallPicks,false)[0]
    const point=at&&(!obstruction||obstruction.distance+.05>=at.distanceTo(ray.ray.origin))?[at.x*1000,at.z*1000]:null
    events.drawWall(point)
  }
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0)return
    if(photo)canvas.focus({preventScroll:true})
    if(events.marking?.()){
      e.stopImmediatePropagation()
      cast(e)
      const hit=ray.intersectObjects([...wallPicks,...picks],false)[0]
      const wall=hit?.object.userData.wall
      if(!wall){events.mark(null);return}
      const [x,y,z]=hit.point.toArray().map(n=>n*1000)
      const frame=wallFrame(current,wall)
      const origin=ray.ray.origin
      const side=Math.sign((origin.x*1000-frame.a[0])*frame.normal[0]+(origin.z*1000-frame.a[1])*frame.normal[1])||1
      events.mark(wallAnchor(current,wall,x,z,y,side));return
    }
    toolPress=events.wallTool?.()?[e.clientX,e.clientY]:null
    if(photo){
      photoDrag=[e.clientX,e.clientY]
      canvas.setPointerCapture(e.pointerId);e.stopImmediatePropagation();return
    }
    if(toolPress||events.pending?.())return
    cast(e)
    const picked=ray.intersectObjects(picks,false).find(hit=>hit.object.userData.target.kind==='item'||editMode&&hit.object.userData.target.kind==='element')
    if(!picked)return
    const target=picked.object.userData.target, where=ray.ray.intersectPlane(groundPlane,new T.Vector3())
    if(!where)return
    const list=target.kind==='item'?activeLayout(current).items:current.elements
    const raw=list.find(candidate=>candidate.id===target.id)
    const object=target.kind==='item'?itemPose(current,raw):raw
    groundPlane.constant=-M(object.y??0)
    const at=ray.ray.intersectPlane(groundPlane,new T.Vector3())??where
    moving={target,x:object.x-at.x*1000,z:object.z-at.z*1000,clientX:e.clientX,clientY:e.clientY,started:false}
    canvas.setPointerCapture(e.pointerId);e.stopImmediatePropagation()
    events.select(target)
  },{capture:true})
  canvas.addEventListener('pointermove',e=>{
    if(photoDrag){
      look((e.clientX-photoDrag[0])*.004,(e.clientY-photoDrag[1])*.004)
      photoDrag=[e.clientX,e.clientY];return
    }
    if(!moving)return
    if(!moving.started&&Math.hypot(e.clientX-moving.clientX,e.clientY-moving.clientY)<4)return
    if(!moving.started){moving.started=true;events.startDrag()}
    const p=planePoint(e)
    if(p)events.move(moving.target,1000*p.x+moving.x,1000*p.z+moving.z)
  })
  const stop=e=>{
    const at=toolPress;toolPress=null;photoDrag=null
    if(moving?.started)events.endDrag(e.type==='pointercancel')
    moving=null;groundPlane.constant=0
    if(at&&events.wallTool()&&e.type==='pointerup'&&Math.hypot(e.clientX-at[0],e.clientY-at[1])<5)wallClick(e)
  }
  canvas.addEventListener('dblclick',e=>{
    if(!current||events.wallTool?.()||events.marking?.()||events.pending?.())return
    const hit=sceneHit(e)?.object.userData
    const target=hit?.target??(hit?.wall?{kind:'wall',id:hit.wall.id}:null)
    if(target){e.preventDefault();events.inspect(target)}
  })
  canvas.addEventListener('wheel',e=>{
    if(!photo)return
    e.preventDefault();setLens(lens-Math.sign(e.deltaY)*2)
    events.lensChange?.(lens)
  },{passive:false})
  canvas.addEventListener('keydown',e=>{
    const key=e.key.toLowerCase()
    if(!photo||!current||!directionKeys.has(key)||e.ctrlKey||e.metaKey||e.altKey)return
    e.preventDefault()
    keys.add(key)
    if(walkFrame===null)walk(performance.now())
  })
  canvas.addEventListener('keyup',e=>{
    if(keys.delete(e.key.toLowerCase())&&!keys.size)stopWalking()
  })
  canvas.addEventListener('blur',stopWalking)
  window.addEventListener('blur',stopWalking)
  canvas.addEventListener('pointerup',stop);canvas.addEventListener('pointercancel',stop)
  // Reuse the main WebGL context to photograph each visible inventory item.
  // Read back only a small tile, never the main viewport.
  const tileScene=new T.Scene(),tileCamera=new T.OrthographicCamera(-1,1,1,-1,.01,200)
  const keyLight=new T.DirectionalLight('#fff4e6',2.24)
  keyLight.position.set(-4,6,3)
  tileScene.add(new T.HemisphereLight('#fff','#cfbda5',1.68),keyLight)
  const tileWidth=288,tileHeight=144
  const tileTarget=new T.WebGLRenderTarget(tileWidth,tileHeight,{samples:4,colorSpace:T.SRGBColorSpace})
  const bytes=new Uint8Array(tileWidth*tileHeight*4)
  function catalogPreview(canvas,asset){
    const object=makeFurniture(asset,{detail:1,photo:true})
    const [w,d,h]=sizes(asset).map(M)
    object.scale.setScalar(1/Math.max(w,d,h))
    const center=new T.Box3().setFromObject(object).getCenter(new T.Vector3())
    object.position.sub(center)
    tileCamera.position.set(1.7,asset.kind==='rug'?4:1.55,4.2)
    tileCamera.lookAt(0,0,0);tileCamera.updateMatrixWorld()
    const projected=new T.Box3().setFromObject(object).applyMatrix4(tileCamera.matrixWorldInverse)
    const extent=projected.getSize(new T.Vector3())
    const span=Math.max(extent.y*.56,extent.x*.29)
    Object.assign(tileCamera,{top:span,bottom:-span,left:-span*2,right:span*2})
    tileCamera.updateProjectionMatrix()
    tileScene.add(object)
    const previous=renderer.shadowMap.needsUpdate
    try{
      renderer.setRenderTarget(tileTarget)
      renderer.render(tileScene,tileCamera)
      renderer.readRenderTargetPixels(tileTarget,0,0,tileWidth,tileHeight,bytes)
      canvas.width=tileWidth;canvas.height=tileHeight
      const ctx=canvas.getContext('2d'),image=ctx.createImageData(tileWidth,tileHeight)
      for(let y=0;y<tileHeight;y++){
        const start=(tileHeight-1-y)*tileWidth*4
        image.data.set(bytes.subarray(start,start+tileWidth*4),y*tileWidth*4)
      }
      ctx.putImageData(image,0,0)
    }finally{
      renderer.shadowMap.needsUpdate=previous;renderer.setRenderTarget(null)
      tileScene.remove(object);disposeTemplate(object)
    }
  }
  return {setLowerFront(value){lowerFront=value;if(lastSelection)update(...lastSelection)},catalogPreview,update,fit,fitPhoto,setPhotoView,aimMarker:(project,mark)=>aimAt(wallMarkerPosition(project,mark)),setPhoto,setLens,capturePhoto,resize,toggleTour,stopTour,setDaylight,dropPoint:(e,mount)=>{
    cast(e)
    const elevated=['edge','surface','wall'].includes(mount)?ray.intersectObjects(mount==='wall'?wallPicks:picks,false)[0]?.point:null
    const p=elevated??ray.ray.intersectPlane(new T.Plane(new T.Vector3(0,1,0),0),new T.Vector3())
    if(photo&&p&&!elevated){
      if(!current.rooms.some(room=>intervalInside(roomPoly(current,room),[p.x*1000,p.z*1000])))return null
      const wallHit=ray.intersectObjects(wallPicks,false)[0]
      if(wallHit&&wallHit.distance+.025<ray.ray.origin.distanceTo(p))return null
    }
    return p?[p.x*1000,p.z*1000]:null
  },zoom:delta=>{stopTour();camera.zoom=clamp(camera.zoom*delta,.44,4.6);camera.updateProjectionMatrix();render()}}
}

export function makePlan(canvas, events) {
  const g=canvas.getContext('2d')
  let current, selected, roofOn, scale, cx=0,cz=0,userZoom=1, interaction, editMode=false, target=null, daylight=null, focusRoom=null
  let paperColors
  function updatePalette(){
    const styles=getComputedStyle(canvas)
    paperColors=['paper','grid','major','legend'].map(name=>styles.getPropertyValue('--plan-'+name).trim())
    draw()
  }
  const measure=()=>{
    if(canvas.hidden||!canvas.clientWidth)return false
    const d=Math.min(devicePixelRatio||1,2)
    const w=Math.round(canvas.clientWidth*d),h=Math.round(canvas.clientHeight*d)
    if(canvas.width!==w)canvas.width=w
    if(canvas.height!==h)canvas.height=h
    g.setTransform(d,0,0,d,0,0)
    return true
  }
  const toPx=([x,z])=>[canvas.clientWidth/2+(x-cx)*scale, canvas.clientHeight/2+(z-cz)*scale]
  const fromPx=(x,y)=>[cx+(x-canvas.clientWidth/2)/scale,cz+(y-canvas.clientHeight/2)/scale]
  const polygon=poly=>{
    g.beginPath();poly.map(toPx).forEach(([x,z],i)=>i?g.lineTo(x,z):g.moveTo(x,z));g.closePath()
  }
  function line(a,b){g.beginPath();g.moveTo(...toPx(a));g.lineTo(...toPx(b));g.stroke()}
  function draw() {
    if(!current||!measure())return
    const [paper,minorGrid,majorGrid,legend]=paperColors
    const room=current.rooms.find(r=>r.id===focusRoom)
    const w=canvas.clientWidth,h=canvas.clientHeight,b=bounds(room?roomPoly(current,room):scenePoints(current))
    if(!interaction?.drag)scale=Math.min(w*.73/(b.right-b.left||1),h*.76/(b.back-b.front||1))*userZoom
    g.clearRect(0,0,w,h);g.fillStyle=paper;g.fillRect(0,0,w,h)
    for(const increment of [250,1000]){
      if(increment*scale<6)continue
      g.strokeStyle=increment===250?minorGrid:majorGrid;g.lineWidth=1
      const [left,top]=fromPx(0,0),[right,bottom]=fromPx(w,h)
      for(let x=Math.floor(left/increment)*increment;x<=right;x+=increment)line([x,top],[x,bottom])
      for(let z=Math.floor(top/increment)*increment;z<=bottom;z+=increment)line([left,z],[right,z])
    }
    for(const item of current.balconies){
      polygon(item.polygon);g.fillStyle='#dfdfd1';g.fill();g.strokeStyle='#a7a597';g.lineWidth=1;g.stroke()
      g.strokeStyle=item.railing==='masonry'?'#99866a':'#5a625a'
      g.lineWidth=item.railing==='masonry'?3:1.5
      for(let i=0;i<item.polygon.length;i++)if(!(item.openEdges??[0]).includes(i))line(item.polygon[i],item.polygon[(i+1)%item.polygon.length])
    }
    for(const room of current.rooms){polygon(roomPoly(current,room));g.fillStyle=room.id===focusRoom?'#f0e2d0':'#faf2e5';g.fill()
      if(roofOn&&!current.roof.room){
        const [x,y]=toPx([b.left,b.front]), [,end]=toPx([b.right,b.back])
        const grad=g.createLinearGradient(x,y,x,end);grad.addColorStop(0,'#b56e5869');grad.addColorStop(1,'#f9eadc10')
        g.fillStyle=grad;g.fill()
      }
    }
    if(current.roof.room){
      if(roofOn)for(const profile of roofProfiles(current.roof)){
        const slope=slopedOutline(current,true,profile.room)
        if(slope.length<3)continue
        polygon(slope);g.fillStyle='#bb8c6044';g.fill();g.strokeStyle='#ad8266';g.lineWidth=1
        g.setLineDash([4,3]);g.stroke();g.setLineDash([])
      }
      for(const roofWindow of current.roofWindows??[]){
        polygon(windowOutline(roofWindow));g.fillStyle='#7faab578';g.fill();g.lineWidth=1.4;g.strokeStyle='#62848d'
        g.setLineDash([4,2]);g.stroke();g.setLineDash([])
      }
      for(const balcony of current.balconies){
        const bb=bounds(balcony.polygon),[x,y]=toPx([(bb.left+bb.right)/2,(bb.front+bb.back)/2])
        g.save();g.translate(x,y);g.rotate(-Math.PI/2);g.font='600 11px system-ui';g.fillStyle='#626253';g.textAlign='center';g.fillText(balcony.name,0,3);g.restore()
      }
    }
    g.lineCap='square'
    for(const wall of current.walls){
      if(wall.display==='hidden')continue
      const frame=wallFrame(current,wall)
      const picked=target?.kind==='wall'&&target.id===wall.id
      g.strokeStyle=picked?'#377961':'#554b40';g.lineWidth=Math.max(2,wall.thickness*scale)
      if(wall.display==='outline'){
        g.lineWidth=1.3;g.setLineDash([4,4]);line(frame.a,frame.b);g.setLineDash([]);continue
      }
      if(wall.display==='translucent')g.globalAlpha=.4
      line(frame.a,frame.b)
      for(const o of current.openings.filter(o=>o.wall===wall.id)){
        const a=shift(frame.a,frame.dir,o.at-o.width/2),b=shift(frame.a,frame.dir,o.at+o.width/2)
        g.strokeStyle='#f4e9d8';line(a,b)
        g.lineWidth=2
        if(o.type==='window'||o.motion==='sliding'||o.leaves===2||o.glazed){
          g.strokeStyle='#6e8c8e';line(a,b)
          if(o.leaves===2){
            for(const t of [o.at-o.width/2,o.at,o.at+o.width/2]){
              const pt=shift(frame.a,frame.dir,t)
              line(shift(pt,frame.normal,-100),shift(pt,frame.normal,100))
            }
          }
        }else if(o.motion==='fixed'&&current.roof.room){
          g.strokeStyle='#9a8f80';g.setLineDash([4,3]);line(a,b);g.setLineDash([])
        }
        if(o.type==='door'&&(o.motion==='hinged'||(o.motion==='fixed'&&!current.roof.room))){
          for(const leaf of swingLeaves(o)){
            const from=shift(frame.a,frame.dir,leaf.at-leaf.width/2),to=shift(frame.a,frame.dir,leaf.at+leaf.width/2)
            const hinge=leaf.hinge==='right'?to:from,end=leaf.hinge==='right'?from:to
            const pt=shift(hinge,frame.normal,leaf.width*leaf.side)
            const [x,y]=toPx(hinge),[ex,ey]=toPx(end),[tx,ty]=toPx(pt)
            const first=Math.atan2(ey-y,ex-x),last=Math.atan2(ty-y,tx-x)
            g.strokeStyle='#9a8f80';g.lineWidth=1.2;g.beginPath()
            g.arc(x,y,leaf.width*scale,first,last,(ex-x)*(ty-y)-(ey-y)*(tx-x)<0);g.stroke();line(hinge,pt)
          }
        }
        if(o.guardHeight){
          g.strokeStyle='#525b55';g.lineWidth=1.3
          line(shift(a,frame.normal,140),shift(b,frame.normal,140))
        }
        g.lineWidth=Math.max(2,wall.thickness*scale)
      }
      g.globalAlpha=1
    }
    const objectLabels=[]
    for(const o of current.elements??[]){
      if(!o.visible)continue
      const column=o.type==='column'||o.type==='beam'
      polygon(elementOutline(o));g.fillStyle=column?'#fbfaf5':o.type==='step'?'#bc966f':o.type==='grille'?'#62726c':'#f9f6ef';g.fill()
      const focused=editMode&&target?.kind==='element'&&target.id===o.id
      g.lineWidth=focused?2.5:1.3;g.strokeStyle=focused?'#426e57':column?'#8e8a79':'#758986'
      if(['sink','stove','fridge','bathtub','toilet','basin'].includes(o.type)){
        const name={sink:'Spüle',stove:'Herd',fridge:'KS',bathtub:'Wanne',toilet:'WC',basin:'Becken'}[o.type]
        objectLabels.push({name,point:toPx([o.x,o.z]),selected:focused,size:10,color:'#4e5551'})
      }
      if(column)g.setLineDash([3,2])
      g.stroke();g.setLineDash([])
    }
    const visibleLabels=[]
    function planLabel(name,[x,y],size,color,area){
      name=planText(name)
      g.font=`${size===12?'600 ':''}${size}px system-ui`
      const half=g.measureText(name).width/2+3
      const rect={left:x-half,right:x+half,top:y-7,bottom:y+7}
      if(rect.left<0||rect.right>w||rect.top<0||rect.bottom>h)return false
      if(area&&![[rect.left,rect.top],[rect.right,rect.top],[rect.right,rect.bottom],[rect.left,rect.bottom]].every(point=>intervalInside(area,point)))return false
      if(visibleLabels.some(other=>rect.left<other.right&&rect.right>other.left&&rect.top<other.bottom&&rect.bottom>other.top))return false
      visibleLabels.push(rect)
      g.textBaseline='middle';g.textAlign='center';g.fillStyle=color;g.fillText(name,x,y)
      g.textBaseline='alphabetic'
      return true
    }
    for(const {item,asset,pose} of visibleItems()){
      polygon(footprint(pose,asset))
      g.fillStyle=asset.color+'bd';g.fill()
      const error=(events.findings??itemFindings)(current,item).issues.length>0
      const status=current.showStatus!==false&&statusColors[inventoryStatus(asset)]
      g.strokeStyle=status||(error?'#a44733':item.id===selected?'#3e6655':'#756b5b')
      g.lineWidth=error||item.id===selected?2.2:1;g.stroke()
      if(sizes(asset)[0]*scale>45)objectLabels.push({name:asset.name.replace(' Werkbank',''),point:toPx([pose.x,pose.z]),selected:item.id===selected,size:11,color:'#392f25'})
    }
    for(const room of current.rooms){
      const poly=roomPoly(current,room).map(toPx), bb=bounds(poly), center=(bb.left+bb.right)/2
      const height=bb.back-bb.front
      for(const row of height<48?[.5,.28,.72]:[.22,.5,.75]){
        if(planLabel(room.name,[center,bb.front+height*row],12,'#635b4d',poly))break
      }
    }
    for(const {name,point,size,color} of objectLabels.sort((a,b)=>Number(b.selected)-Number(a.selected))){
      planLabel(name,point,size,color)
    }
    if(current.origin==='schematic'){
      g.font='600 10px ui-monospace, monospace';g.fillStyle=legend;g.textAlign='left';g.fillText('WEST',16,h-15)
      g.textAlign='right';g.fillText('OST',w-16,h-15)
    }
    if(daylight?.vector[1]>0){
      const [vx,,vz]=daylight.vector, length=Math.hypot(vx,vz)||1
      const x=vx*26/length,y=vz*26/length
      g.strokeStyle='#aa6e32';g.lineWidth=2.2
      g.beginPath();g.moveTo(w-44+x,68+y);g.lineTo(w-44-x,68-y);g.stroke()
      g.beginPath();g.arc(w-44+x,68+y,4,0,Math.PI*2);g.fillStyle='#ce904b';g.fill()
    }
    if(daylight?.spot){
      const [x,z]=toPx([daylight.spot[0],daylight.spot[2]])
      g.beginPath();g.arc(x,z,4,0,Math.PI*2);g.fillStyle='#ce904b';g.fill()
    }
    const markerPoints=new Map()
    for(const marker of current.markers??[]){
      const [x,,z]=wallMarkerPosition(current,marker,70)
      const pos=toPx([x,z])
      if(pos[0]>=0&&pos[1]>=0&&pos[0]<=w&&pos[1]<=h)markerPoints.set(marker.id,pos)
    }
    events.markers?.(markerPoints)
    const start=events.wallStart?.()
    if(start){g.beginPath();g.arc(...toPx(start),5,0,Math.PI*2);g.fillStyle='#377961';g.fill();g.strokeStyle='#fff';g.lineWidth=1.5;g.stroke()}
    if(editMode){
      for(const handle of handles()){
        const [x,y]=toPx(handle.position), focus=target?.kind===handle.kind&&target.id===handle.id&&target.index===handle.index
        g.beginPath();g.arc(x,y,focus?5.2:3.8,0,Math.PI*2)
        g.fillStyle=focus?'#265a40':handle.kind==='opening'||handle.kind==='roof-window'?'#65949d':'#629276';g.fill()
        g.lineWidth=1.1;g.strokeStyle='#fffcf5';g.stroke()
      }
    }
    const metres=[100,50,20,10,5,2,1,.5,.2,.1].find(m=>m*1000*scale<=76)
    if(metres&&w>220&&h>200){
      const length=metres*1000*scale, left=(w-length)/2, right=left+length, y=h-14
      g.fillStyle=paper
      g.fillRect(left-7,y-19,length+14,25)
      g.strokeStyle=legend;g.lineWidth=1;g.beginPath()
      g.moveTo(left,y-3);g.lineTo(left,y);g.lineTo(right,y);g.lineTo(right,y-3);g.stroke()
      g.font='500 10px ui-monospace, monospace';g.fillStyle=legend;g.textAlign='center'
      g.fillText(String(metres).replace('.',',')+' m',w/2,y-5)
    }
  }
  function visibleItems(){
    return activeLayout(current).items.flatMap(item=>{
      const asset=current.assets.find(a=>a.id===item.asset)
      return known(asset)&&inventoryStatus(asset)!=='excluded'?[{item,asset,pose:itemPose(current,item)}]:[]
    }).sort((a,b)=>a.pose.y-b.pose.y||Number(b.asset.kind==='rug')-Number(a.asset.kind==='rug'))
  }
  function handles(){
    return [
      ...Object.entries(current.points).map(([id,position])=>({kind:'point',id,position})),
      ...current.balconies.flatMap(o=>o.polygon.map((position,index)=>({kind:'balcony',id:o.id,index,position}))),
      ...current.openings.map(o=>{
        const f=wallFrame(current,current.walls.find(w=>w.id===o.wall))
        return {kind:'opening',id:o.id,position:shift(f.a,f.dir,o.at)}
      }),
      ...(current.roofWindows??[]).map(o=>({kind:'roof-window',id:o.id,position:[o.x,o.z]})),
    ]
  }
  function fit(project,room=null){focusRoom=room?.id??null;const b=bounds(room?roomPoly(project,room):scenePoints(project));cx=(b.left+b.right)/2;cz=(b.front+b.back)/2;userZoom=1;draw()}
  const observer=new ResizeObserver(draw);observer.observe(canvas)
  function pointer(e){const r=canvas.getBoundingClientRect();return fromPx(e.clientX-r.left,e.clientY-r.top)}
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0||!current)return
    const where=pointer(e)
    if(events.marking?.()){events.mark(nearestMarkedWall(current,...where,13/scale));return}
    if(events.wallTool?.()){
      if(events.wallTool()==='draw')events.drawWall(where)
      else events.cycleWall(nearestMarkedWall(current,...where,8/scale,w=>w.display!=='hidden')?.wall)
      return
    }
    if(events.pending?.())return
    const distance=position=>Math.hypot(position[0]-where[0],position[1]-where[1])*scale
    const pickedHandle=editMode?handles().map(handle=>[distance(handle.position),handle]).filter(([d])=>d<10).sort((a,b)=>a[0]-b[0])[0]?.[1]:null
    const element=editMode?(current.elements??[]).find(o=>o.visible&&(intervalInside(elementOutline(o),where)||distance([o.x,o.z])<8)):null
    const hit=visibleItems().reverse().find(({pose,asset})=>intervalInside(footprint(pose,asset),where))
    const pick=pickedHandle??(element?{kind:'element',id:element.id,position:[element.x,element.z]}:
      hit?{kind:'item',id:hit.item.id,position:[hit.pose.x,hit.pose.z]}:null)
    const start={sx:e.clientX,sz:e.clientY}
    if(pick){
      const {position,...target}=pick
      interaction={...start,target,x:position[0]-where[0],z:position[1]-where[1]}
      events.select(target)
    }else interaction={...start,x:cx,z:cz}
    canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener('dblclick',e=>{
    if(!current||events.wallTool?.()||events.marking?.()||events.pending?.())return
    const where=pointer(e)
    const item=visibleItems().reverse().find(({pose,asset})=>intervalInside(footprint(pose,asset),where))
    if(item){events.inspect({kind:'item',id:item.item.id});return}
    const element=(current.elements??[]).find(o=>o.visible&&intervalInside(elementOutline(o),where))
    if(element){events.inspect({kind:'element',id:element.id});return}
    const roofWindow=(current.roofWindows??[]).find(o=>intervalInside(windowOutline(o),where))
    if(roofWindow){events.inspect({kind:'roof-window',id:roofWindow.id});return}
    const anchor=nearestMarkedWall(current,...where,8/scale,w=>w.display!=='hidden')
    if(!anchor)return
    const wall=current.walls.find(w=>w.id===anchor.wall), along=anchor.t*wallFrame(current,wall).length
    const opening=wall.display!=='outline'&&current.openings.find(o=>o.wall===wall.id&&Math.abs(o.at-along)<o.width/2)
    events.inspect(opening?{kind:'opening',id:opening.id}:{kind:'wall',id:wall.id})
  })
  canvas.addEventListener('pointermove',e=>{
    if(!interaction)return
    const distance=Math.hypot(e.clientX-interaction.sx,e.clientY-interaction.sz)
    if(distance<4&&!interaction.drag)return
    if(interaction.target){
      if(!interaction.drag)events.startDrag()
      interaction.drag=true
      const [x,z]=pointer(e);events.move(interaction.target,x+interaction.x,z+interaction.z)
    }else{cx=interaction.x-(e.clientX-interaction.sx)/scale;cz=interaction.z-(e.clientY-interaction.sz)/scale;draw()}
  })
  const stop=e=>{
    const dragged=interaction?.drag
    interaction=null
    if(dragged)events.endDrag(e.type==='pointercancel')
  }
  canvas.addEventListener('pointerup',stop);canvas.addEventListener('pointercancel',stop)
  canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY<0?1.11:.9)},{passive:false})
  function zoom(d){userZoom=clamp(userZoom*d,.34,5);draw()}
  return {update:(p,id,roof,editing=false,selection=null)=>{current=p;selected=id;roofOn=roof;editMode=editing;target=selection;draw()},fit,resize:draw,zoom,dropPoint:pointer,updatePalette,setDaylight:light=>{daylight=light;draw()}}
}

export function thumbnail(canvas,asset) {
  const context=canvas.getContext('2d')
  const w=canvas.width,h=canvas.height
  context.clearRect(0,0,w,h)
  const dimensions=known(asset)?sizes(asset):[720,540,590]
  const scale=Math.min(71/(dimensions[0]+dimensions[1]*.54),54/(dimensions[2]+dimensions[1]*.3))
  const [a,b,y]=dimensions.map(n=>n*scale)
  const project=([x,j,z])=>[w/2+x-z*.51,h*.77-j+(x*.18+z*.32)]
  const perspective=(groups,colors)=>{
    for(let j=0;j<groups.length;j++){
      const p=groups[j];context.beginPath();p.map(project).forEach(([x,y],i)=>i?context.lineTo(x,y):context.moveTo(x,y));context.closePath()
      context.fillStyle=colors[j];context.fill()
    }
  }
  const floorHeight=h*.77
  context.beginPath();context.ellipse(w*.51,floorHeight+3,Math.min(38,(a+b*.5)/2),6,-.05,0,Math.PI*2)
  context.fillStyle='#53402a16';context.fill()
  const block=(cx,cy,cz,xLen,yLen,zLen,color)=>{
    const x=cx-xLen/2,X=cx+xLen/2,z=cz-zLen/2,Z=cz+zLen/2,Y=cy+yLen
    const front=[[x,cy,Z],[X,cy,Z],[X,Y,Z],[x,Y,Z]], right=[[X,cy,z],[X,cy,Z],[X,Y,Z],[X,Y,z]], top=[[x,Y,z],[X,Y,z],[X,Y,Z],[x,Y,Z]]
    const c=new T.Color(color)
    const paint=value=>'#'+c.clone().multiplyScalar(value).getHexString()
    perspective([right,front,top],[paint(.78),paint(.91),paint(1.22)])
  }
  const leg=(height,color)=>{
    for(const x of [-a*.40,a*.40])for(const z of [-b*.36,b*.36])block(x,0,z,4,height,4,color)
  }
  if(asset.kind==='bench'){
    leg(y*.93,'#778080');block(0,y*.23,0,a*.88,3,b*.82,'#839094');block(0,y*.75,b*.18,a*.83,8,b*.46,'#858e91');block(0,y-5,0,a,5,b,asset.color)
  }else if(asset.kind==='sofa'){
    leg(y*.24,'#806145');block(0,y*.2,0,a,y*.36,b,asset.color);block(0,y*.5,-b*.34,a,y*.51,b*.24,asset.color)
    for(const x of [-a*.43,a*.43])block(x,y*.40,0,a*.14,y*.4,b,asset.color)
    for(const x of [-a*.205,a*.205])block(x,y*.53,b*.10,a*.395,y*.16,b*.69,'#d4c8ae')
  }else if(['table','desk','counter'].includes(asset.kind)){
    leg(y*.86,asset.kind==='desk'?'#262b27':asset.color);block(0,y*.86,0,a,y*.14,b,asset.color)
  }else if(['rug','mattress'].includes(asset.kind)){
    block(0,0,0,a,Math.max(y,2),b,asset.color)
    if(asset.kind==='rug')block(0,Math.max(y,2),0,a*.90,.5,b*.90,'#bba18a')
  }else if(asset.kind==='canvas'){
    block(0,0,0,a,y,b,asset.color);block(-a*.14,y*.24,b*.54,a*.55,y*.46,1,'#9e785a')
    block(a*.19,y*.48,b*.53,a*.32,y*.31,1,'#687c72')
  }else if(asset.kind==='plant'){
    block(0,0,0,a*.42,y*.29,b*.42,asset.plant?.potColor??'#9d6448')
    block(0,y*.27,0,2,y*.59,2,'#55694b')
    for(const [i,x] of [-.27,.24,-.15,.14,0].entries()){
      context.beginPath();const p=project([x*a,y*(.50+i*.11),i%2?b*.30:-b*.20])
      context.ellipse(...p,Math.max(3,a*.20),Math.max(2,y*.076),x*2-.3,0,Math.PI*2)
      context.fillStyle=asset.plant?.leafColor??'#567b4b';context.fill()
    }
  }else if(asset.kind==='lamp'){
    const lamp=lightFor(asset)
    if(['ceiling','pendant'].includes(lamp.type))block(0,y*.88,0,a*.49,y*.12,b*.49,asset.color)
    else block(0,0,0,a*.88,y*.083,b*.88,asset.color)
    block(0,y*.10,0,Math.max(2,a*.12),y*.80,Math.max(2,b*.09),asset.color)
    block(0,y*.67,0,a*.86,y*.23,b*.72,'#ddd0a9')
  }else if(['chair','office'].includes(asset.kind)){
    leg(y*.49,asset.color);block(0,y*.47,0,a,y*.10,b,asset.color)
    block(0,y*.54,-b*.41,a*.84,y*.43,b*.13,asset.color)
  }else if(['keyboard','pan','slats'].includes(asset.kind)){
    block(0,0,0,a,Math.max(2,y*.40),b,asset.color)
    if(asset.kind==='keyboard')for(let i=0;i<13;i++)block(a*((i+.5)/13-.5),y*.42,b*.22,a*.068,2,b*.41,'#edebda')
  }else if(asset.kind==='espresso'){
    block(0,0,0,a,y*.42,b,asset.color);block(0,y*.33,-b*.28,a,y*.45,b*.44,asset.color)
    block(0,y*.58,0,a,y*.23,b,asset.color);block(-a*.23,y*.79,-b*.12,a*.27,y*.17,b*.33,'#393b37')
  }else if(asset.kind==='bedframe'){
    leg(y*.35,asset.color);block(0,y*.27,0,a,y*.14,b,asset.color);block(0,y*.32,-b*.46,a,y*.68,b*.08,asset.color)
  }else if(asset.kind==='shelf'){
    leg(y,asset.color);for(let i=0;i<5;i++)block(0,y*(.10+i*.215),0,a,2,b,asset.color)
  }else if(asset.kind==='bed'){
    leg(y*.29,asset.color);block(0,y*.27,0,a,y*.13,b,asset.color);block(0,y*.40,0,a*.94,y*.28,b*.94,'#e7dcc6');block(0,y*.67,b*.18,a*.94,y*.05,b*.57,'#b4a78e');block(0,y*.27,-b*.46,a,y*.73,b*.08,asset.color)
  }else{
    leg(y*.17,asset.color);block(0,y*.15,0,a,y*.85,b,asset.color)
    block(-a*.01,y*.23,b*.51,.8,y*.69,1,'#65584b');for(const x of [-a*.07,a*.05])block(x,y*.50,b*.52,1.3,y*.16,1,'#554c42')
  }
}

export function previewAsset(canvas,asset){
  let renderer
  try{renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'})}catch{return null}
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.6))
  const [w,d,h]=sizes(asset).map(M), span=Math.max(w,d,h)
  const camera=new T.PerspectiveCamera(38,1,Math.max(.0001,span/240),span*30)
  const scene=new T.Scene();scene.background=hex('#eeebe1')
  let closed=false, imported
  const local=makeFurniture(asset,{ready:()=>{if(!closed)render()}}), orbit=new OrbitControls(camera,canvas)
  const key=new T.DirectionalLight('#fff3dc',2.7);key.position.set(3,5,4)
  const fill=new T.HemisphereLight('#fafaff','#a29579',2.05)
  scene.add(key,fill,local)
  if(asset.kind==='rug')camera.position.set(span*.75,h/2+span*1.56,span*.68)
  else camera.position.set(span*1.25,h/2+span*.72,span*1.85)
  orbit.target.set(0,h/2,0)
  orbit.minDistance=span*.9;orbit.maxDistance=span*9;orbit.update()
  const render=()=>renderer.render(scene,camera)
  function resize(){
    if(!canvas.clientWidth||!canvas.clientHeight)return
    camera.aspect=canvas.clientWidth/canvas.clientHeight;camera.updateProjectionMatrix()
    renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);render()
  }
  const file=asset.files?.find(f=>f.kind==='model')
  function replace(){
    if(closed||imported||!file)return
    const cached=savedModel(file.id,replace)
    if(cached){imported=fitModel(cached,sizes(asset));scene.remove(local);scene.add(imported);render()}
  }
  replace()
  const observer=new ResizeObserver(resize);observer.observe(canvas)
  orbit.addEventListener('change',render);resize()
  return ()=>{
    closed=true;observer.disconnect();orbit.dispose()
    const resources=new Set()
    local.traverse(o=>{
      if(o.geometry)resources.add(o.geometry)
      if(o.material)for(const mat of [o.material].flat())resources.add(mat)
    })
    for(const resource of resources)resource.dispose()
    renderer.dispose();renderer.forceContextLoss()
  }
}
