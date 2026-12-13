import {validPhotoQuad} from './photo-texture.mjs'
import {categories, distributions, growthForms, lampTypes, leafForms, mounts, properties, species, statuses, textures} from './inventory.mjs'

const ID = () => globalThis.crypto?.randomUUID?.() ?? Math.random().toString(36).slice(2)
const round = Math.round
const clamp = (n, min, max) => Math.min(max, Math.max(min, n))
export const dimensions = ['width', 'depth', 'height']
export const fieldLabels = { width: 'Breite', depth: 'Tiefe', height: 'Höhe' }
export const wallDisplays={auto:'Automatisch',solid:'Sichtbar',translucent:'Transparent',outline:'Kontur',hidden:'Ausblenden'}
export const ikeaUrl = 'https://www.ikea.com/de/de/p/rimforsa-werkbank-edelstahl-bambus-90399284/'
export const date = () => new Date().toISOString().slice(0, 10)
export const mm = n => `${new Intl.NumberFormat('de-DE',{maximumFractionDigits:0}).format(round(n))} mm`
export const cm = n => new Intl.NumberFormat('de-DE',{maximumFractionDigits:1}).format(n/10)
export const newId = ID
export const safeUrl = value => {
  try { const url = new URL(value); return /^https?:$/.test(url.protocol) && !url.username && !url.password ? url.href : '' } catch { return '' }
}
export const evidenceNames = { manufacturer:'Hersteller', manual:'Manuelle Messung', seller:'Inserat · ungeprüft', estimate:'Geschätzt', photo:'Fotoschätzung', scan:'Scanbasierte Schätzung', mesh:'Modellbasierte Schätzung', generic:'Generische Annahme', profile:'IES-Profildatei', synthetic:'Synthetisch', unknown:'Unbekannt' }

export function assetRecord({id = ID(),name,kind='box',color='#b89572',sizes,status='synthetic',source='',detail='',exact='unknown',image='',price=null,conflicts=[],...inventory}) {
  return { id, name, kind, color, exact, image, price, source, conflicts, ...inventory,
    evidence:Object.fromEntries(dimensions.map((field,i)=>[field,{value:sizes[i]??null,status:sizes[i]==null?'unknown':status,source,detail,date:date()}])) }
}
export function sizes(asset) { return dimensions.map(field=>asset.evidence[field].value) }
export function known(asset) { return !!asset && sizes(asset).every(n=>Number.isFinite(n)&&n>0) }
export function rimforsa() {
  return assetRecord({id:'rimforsa',name:'RIMFORSA Werkbank',kind:'bench',color:'#ae8d62',acquisition:'planned',manufacturer:'IKEA',model:'RIMFORSA 903.992.84',sizes:[1200,635,920],status:'manufacturer',source:ikeaUrl,detail:'IKEA Deutschland · Art.-Nr. 903.992.84 · Abschnitt Maße · geprüft 29.11.2026',exact:'exact',price:{amount:449,currency:'EUR',date:'2026-11-29'}})
}

export function intervalInside(poly, p) {
  let inside=false
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const [x,z]=poly[i], [a,b]=poly[j]
    if(Math.abs((p[0]-x)*(b-z)-(p[1]-z)*(a-x))<1e-6 && p[0]>=Math.min(x,a)&&p[0]<=Math.max(x,a)&&p[1]>=Math.min(z,b)&&p[1]<=Math.max(z,b))return true
    if((z>p[1])!==(b>p[1]) && p[0]<(a-x)*(p[1]-z)/(b-z)+x)inside=!inside
  }
  return inside
}
export function area(polygon) {
  return Math.abs(polygon.reduce((sum,[x,z],i)=>{
    const [nx,nz]=polygon[(i+1)%polygon.length]
    return sum+x*nz-z*nx
  },0))/2e6
}
export function bounds(points) {
  return {left: Math.min(...points.map(p=>p[0])), right:Math.max(...points.map(p=>p[0])), front:Math.min(...points.map(p=>p[1])), back:Math.max(...points.map(p=>p[1]))}
}
export const roomPoly = (project,room) => room.points.map(id=>project.points[id])
export const scenePoints = project => [...Object.values(project.points), ...project.balconies.flatMap(b=>b.polygon)]
export const planeHeight = (roof,[x,z]) => roof.base+roof.rx*x+roof.rz*z

export const roofProfiles=roof=>[...(roof.room?[roof]:[]),...(roof.zones??[])]
export const roomSlope=(project,room)=>roofProfiles(project.roof).find(profile=>profile.room===room)

export function ceilingHeight(project,point,room) {
  const roof=project.roof
  if(!roof.room)return planeHeight(roof,point)
  const profile=room?roomSlope(project,room):roofProfiles(roof).find(zone=>{
    const r=project.rooms.find(candidate=>candidate.id===zone.room)
    return r&&intervalInside(roomPoly(project,r),point)
  })
  return profile?Math.min(roof.level,planeHeight(profile,point)):roof.level
}

export function slopedOutline(project,below=true,roomId=project.roof.room) {
  const roof=project.roof, profile=roomSlope(project,roomId)
  const room=project.rooms.find(r=>r.id===roomId)
  if(!room||!profile)return []
  const poly=roomPoly(project,room)
  return edges(poly).flatMap(([a,b])=>{
    const side=below?1:-1
    const da=(planeHeight(profile,a)-roof.level)*side, db=(planeHeight(profile,b)-roof.level)*side
    const crossing=(da<0&&db>0)||(da>0&&db<0)
    return [...(da<=0?[a]:[]),...(crossing?[move(a,delta(b,a),da/(da-db))]:[])]
  })
}

export function windowOutline({x,z,width,depth}) {
  return [[x-width/2,z-depth/2],[x+width/2,z-depth/2],[x+width/2,z+depth/2],[x-width/2,z+depth/2]]
}

export function elementOutline(element) {
  if(!element.outline)return rotatedOutline(element,[element.width,element.depth])
  const angle=(element.rotation??0)*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle)
  return element.outline.map(([x,z])=>{
    const u=x*element.width,v=z*element.depth
    return [element.x+u*c-v*s,element.z+u*s+v*c]
  })
}

export function movePlanTarget(project,target,x,z) {
  if(target.kind==='point'){
    project.points[target.id]=[x,z]
  }else if(target.kind==='balcony'){
    project.balconies.find(o=>o.id===target.id).polygon[target.index]=[x,z]
  }else if(target.kind==='opening'){
    const opening=project.openings.find(o=>o.id===target.id)
    const frame=wallFrame(project,project.walls.find(w=>w.id===opening.wall))
    const half=opening.width/2
    let min=half,max=frame.length-half
    for(const o of project.openings){
      if(o.id===opening.id||o.wall!==opening.wall)continue
      if(o.at<opening.at)min=Math.max(min,o.at+o.width/2+half)
      else max=Math.min(max,o.at-o.width/2-half)
    }
    opening.at=clamp(dot(delta([x,z],frame.a),frame.dir),min,max)
  }else{
    const list=target.kind==='item'?activeLayout(project).items:target.kind==='element'?project.elements:project.roofWindows
    const item=list.find(o=>o.id===target.id)
    if(target.kind==='item'&&item.mount){
      if(!mountPlacement(project,item,item.mount.type,[x,z],item.mount.wall??item.mount.target))throw new Error('Diese Montage braucht eine passende Fläche.')
    }else Object.assign(item,{x,z})
  }
}

export function verifyOpenings(project) {
  for(const o of project.openings){
    const wall=project.walls.find(w=>w.id===o.wall)
    if(!wall)continue
    const {length}=wallFrame(project,wall)
    if(o.at-o.width/2<-.001||o.at+o.width/2>length+.001)throw new Error(o.name+' würde außerhalb der Wand liegen.')
    if((project.origin==='schematic'||project.origin==='manual')&&project.openings.some(other=>other.id!==o.id&&other.wall===o.wall&&Math.abs(other.at-o.at)<(other.width+o.width)/2-.001))
      throw new Error('Öffnungen auf derselben Wand brauchen getrennte Positionen.')
  }
}

export function wallFrame(project, wall) {
  const a=project.points[wall.a], b=project.points[wall.b]
  const length=Math.hypot(b[0]-a[0],b[1]-a[1])
  const dir=[(b[0]-a[0])/length,(b[1]-a[1])/length]
  return {a,b,length,dir,normal:[-dir[1],dir[0]]}
}

export function wallHeight(project,wall,point){
  return Math.min(wall.height??Infinity,ceilingHeight(project,point,wall.roofRoom??(wall.custom?undefined:'flat')))
}

export function addPartition(project,a,b){
  check(coords(a)&&coords(b)&&Math.hypot(b[0]-a[0],b[1]-a[1])>=150,'Wähle zwei Punkte mit mindestens 150 mm Abstand.')
  const rooms=project.rooms.map(room=>roomPoly(project,room))
  check(rooms.some(room=>intervalInside(room,a))&&rooms.some(room=>intervalInside(room,b)),'Setze beide Enden auf den Boden innerhalb der Wohnung.')
  const used=new Set(project.walls.map(wall=>wall.name))
  let n=1
  while(used.has('Freie Wand '+n))n++
  const wall={id:ID(),name:'Freie Wand '+n,a:ID(),b:ID(),thickness:100,custom:true,display:'solid',source:'estimate'}
  // Independent endpoints keep a free wall from moving shared room vertices.
  project.points[wall.a]=a.slice();project.points[wall.b]=b.slice()
  project.walls.push(wall)
  return wall
}
const move = (p, dir, length)=>p.map((v,i)=>v+dir[i]*length)
const dot = (a,b)=>a[0]*b[0]+a[1]*b[1]
const delta = (a,b)=>[a[0]-b[0],a[1]-b[1]]
const cross = (a,b)=>a[0]*b[1]-a[1]*b[0]
const edges = poly=>poly.map((p,i)=>[p,poly[(i+1)%poly.length]])

function edgeIntersection(a,b,c,d) {
  const ab=delta(b,a), cd=delta(d,c), ac=delta(c,a)
  const determinant=cross(ab,cd)
  if(Math.abs(determinant)<1e-8)return null
  const t=cross(ac,cd)/determinant, u=cross(ac,ab)/determinant
  return t>=0&&t<=1&&u>=0&&u<=1?t:null
}
function intersectCorners(poly,other) {
  const corners=[...poly.filter(p=>intervalInside(other,p)),...other.filter(p=>intervalInside(poly,p))]
  for(const [a,b] of edges(poly))for(const [c,d] of edges(other)){
    const t=edgeIntersection(a,b,c,d)
    if(t!==null)corners.push(move(a,delta(b,a),t))
  }
  return corners
}
function containedInFloor(poly,floors) {
  const contains=point=>floors.some(r=>intervalInside(r,point))
  if(!poly.every(contains))return false
  const boundaries=floors.flatMap(edges)
  return edges(poly).every(([a,b])=>{
    const breaks=[0,1,...boundaries.map(([c,d])=>edgeIntersection(a,b,c,d)).filter(t=>t!==null)].sort((x,y)=>x-y)
    return breaks.slice(1).every((t,i)=>contains(move(a,delta(b,a),(breaks[i]+t)/2)))
  })
}

function rotatedOutline(item,[w,d]) {
  const angle=(item.rotation??0)*Math.PI/180, c=Math.cos(angle), s=Math.sin(angle)
  return [[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([u,v])=>[item.x+u*c-v*s,item.z+u*s+v*c])
}
export function footprint(item,asset) {
  return rotatedOutline(item,sizes(asset))
}
export function overlaps(a,b) {
  for(const polygon of [a,b])for(let i=0;i<polygon.length;i++){
    const p=polygon[i], q=polygon[(i+1)%polygon.length], normal=[p[1]-q[1],q[0]-p[0]]
    const length=Math.hypot(...normal)
    if(!length)continue
    const A=a.map(x=>dot(x,normal)/length), B=b.map(x=>dot(x,normal)/length)
    if(Math.max(...A)<=Math.min(...B)+.5||Math.max(...B)<=Math.min(...A)+.5)return false
  }
  return true
}
function wallStrip(frame, width, lo, hi) {
  const a=move(frame.a,frame.dir,lo), b=move(frame.a,frame.dir,hi)
  return [move(a,frame.normal,-width/2),move(b,frame.normal,-width/2),move(b,frame.normal,width/2),move(a,frame.normal,width/2)]
}
export function sweep(frame, opening) {
  const half=opening.width/2, hinge=opening.hinge==='right'?1:-1
  const anchor=move(frame.a,frame.dir,opening.at+half*hinge)
  const d=frame.dir.map(n=>-n*hinge), n=frame.normal.map(n=>n*(opening.side||1))
  const radius=opening.width/Math.cos(Math.PI/72)
  return [anchor,...Array.from({length:19},(_,i)=>{
    const angle=i*Math.PI/36
    return move(move(anchor,d,radius*Math.cos(angle)),n,radius*Math.sin(angle))
  })]
}
export function swingLeaves(opening) {
  if(opening.leaves!==2)return [opening]
  const width=opening.width/2
  return [
    {...opening,width,at:opening.at-width/2,hinge:'left'},
    {...opening,width,at:opening.at+width/2,hinge:'right'},
  ]
}
const angleOf=(from,to)=>Math.atan2(to[1]-from[1],to[0]-from[0])*180/Math.PI
const normalizeRotation=value=>((value%360)+540)%360-180
function localPoint(point,origin,rotation){
  const angle=rotation*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle)
  const x=point[0]-origin.x,z=point[1]-origin.z
  return [x*c+z*s,z*c-x*s]
}
function worldPoint(x,z,origin,rotation){
  const [u,v]=localPoint([x,z],{x:0,z:0},-rotation)
  return [origin.x+u,origin.z+v]
}
export function mountingTargets(project,item,{includeExcluded=false}={}){
  const surfaces=activeLayout(project).items.flatMap(parent=>{
    if(parent.id===item.id)return []
    const asset=project.assets.find(a=>a.id===parent.asset)
    if(!known(asset)||(!includeExcluded&&asset.acquisition==='excluded'))return []
    const [w,d,h]=sizes(asset)
    return properties(asset).surfaces.map(surface=>({
      key:JSON.stringify(['item',parent.id,surface.id]),name:asset.name+' · '+surface.name,
      w,d,h,surface,parent,edgeSuitable:['desk','table','bench','counter'].includes(asset.kind),
    }))
  })
  for(const element of project.elements??[]){
    if((includeExcluded||element.visible)&&(['counter','coffee'].includes(element.type)||(element.type==='stove'&&project.assets.find(a=>a.id===item.asset)?.kind==='pan')))surfaces.push({
      key:JSON.stringify(['element',element.id,'top']),name:element.name,edgeSuitable:true,
      w:element.width,d:element.depth,h:element.height,surface:{height:element.type==='stove'?1+33/element.height:1,halfWidth:.48,halfDepth:.46,offset:0},element,
    })
  }
  return surfaces
}
export function itemPose(project,item,seen=new Set()){
  const fallback={x:item.x,z:item.z,y:item.y??0,rotation:item.rotation}
  const mount=item.mount
  if(!mount)return fallback
  const asset=project.assets.find(a=>a.id===item.asset)
  const [,d,h]=sizes(asset)
  if(mount.type==='ceiling'){
    const corners=footprint(fallback,asset)
    const heights=corners.flatMap(p=>project.rooms.filter(room=>intervalInside(roomPoly(project,room),p)).map(room=>ceilingHeight(project,p,room.id)))
    const y=(heights.length?Math.min(...heights):ceilingHeight(project,[item.x,item.z]))-h
    return {...fallback,y}
  }
  if(mount.type==='wall'){
    const wall=project.walls.find(w=>w.id===mount.wall)
    if(!wall)return fallback
    const frame=wallFrame(project,wall), base=move(frame.a,frame.dir,frame.length*mount.at)
    const [x,z]=move(base,frame.normal,mount.side*(wall.thickness/2+d/2+1))
    return {x,z,y:item.y??1450,rotation:normalizeRotation(angleOf(frame.a,frame.b)+(mount.side<0?180:0)+item.rotation)}
  }
  if(seen.has(item.id))return fallback
  seen.add(item.id)
  const target=mountingTargets(project,item,{includeExcluded:true}).find(t=>t.key===mount.target)
  if(!target)return fallback
  const parent=target.parent?itemPose(project,target.parent,seen):{...target.element,y:target.element.bottom,rotation:target.element.rotation??0}
  const edge=mount.type==='edge'
  const [x,z]=worldPoint(mount.x,edge?target.d*(target.surface.offset+target.surface.halfDepth*mount.side):mount.z,parent,parent.rotation)
  const y=parent.y+target.h*target.surface.height-(edge?Math.min(45,h*.12):0)
  return {x,z,y,rotation:normalizeRotation(parent.rotation+item.rotation+(edge&&mount.side<0?180:0))}
}
export function detachPlacement(project,item){
  Object.assign(item,itemPose(project,item))
  delete item.mount
}
export function mountPlacement(project,item,type,point=[item.x,item.z],key,{auto=false}={}){
  const asset=project.assets.find(a=>a.id===item.asset)
  const [w,d]=sizes(asset)
  const [x,z]=point
  const existing=item.mount
  if(type==='floor'){
    detachPlacement(project,item);Object.assign(item,{x,z,y:0});return true
  }
  if(type==='ceiling'){
    if(!project.rooms.some(room=>intervalInside(roomPoly(project,room),point)))return false
    Object.assign(item,{x,z,mount:{type}});return true
  }
  if(type==='wall'){
    const choices=project.walls.filter(wall=>!key||wall.id===key).map(wall=>{
      const frame=wallFrame(project,wall)
      const relative=delta(point,frame.a), along=dot(relative,frame.dir), across=dot(relative,frame.normal)
      const inset=Math.min(w/2,frame.length/2)
      const at=clamp(along,inset,frame.length-inset)/frame.length
      return {wall,at,side:existing?.wall===wall.id?existing.side:across<0?-1:1,distance:Math.hypot(along-frame.length*at,across)}
    }).sort((a,b)=>a.distance-b.distance)
    if(!choices.length||(!auto&&!key&&choices[0].distance>450))return false
    const {wall,at,side}=choices[0]
    if(existing?.type!=='wall')Object.assign(item,{rotation:0,y:Math.max(100,1450-(sizes(asset)[2]-600)/2)})
    Object.assign(item,{x,z,mount:{type,wall:wall.id,at,side}});return true
  }
  const containsAncestor=target=>{
    const visited=new Set([item.id])
    for(let parent=target.parent;parent;){
      if(visited.has(parent.id))return true
      visited.add(parent.id)
      if(!parent.mount?.target)break
      const [kind,id]=JSON.parse(parent.mount.target)
      parent=kind==='item'?activeLayout(project).items.find(candidate=>candidate.id===id):null
    }
    return false
  }
  const targets=mountingTargets(project,item).filter(target=>(!key||target.key===key)&&!containsAncestor(target))
  const preferEdges=type==='edge'&&auto&&!key&&targets.some(t=>t.edgeSuitable)
  const candidates=targets.filter(target=>!preferEdges||target.edgeSuitable).flatMap(target=>{
    const parent=target.parent?itemPose(project,target.parent):{...target.element,rotation:target.element.rotation??0}
    const [u,v]=localPoint(point,parent,parent.rotation)
    const {halfWidth,halfDepth,offset}=target.surface
    const limitX=target.w*halfWidth,limitZ=target.d*halfDepth,centerZ=target.d*offset
    const side=v<centerZ?-1:1
    const distance=type==='edge'?Math.hypot(Math.max(0,Math.abs(u)-limitX),Math.abs(Math.abs(v-centerZ)-limitZ)):
      Math.hypot(Math.max(0,Math.abs(u)-limitX),Math.max(0,Math.abs(v-centerZ)-limitZ))
    const switching=existing?.target!==target.key
    const angle=(switching?0:item.rotation)*Math.PI/180
    const fittingX=Math.max(0,limitX-(type==='edge'?25:(Math.abs(Math.cos(angle))*w+Math.abs(Math.sin(angle))*d)/2))
    const fittingZ=Math.max(0,limitZ-(Math.abs(Math.sin(angle))*w+Math.abs(Math.cos(angle))*d)/2)
    return distance>180&&!key&&!auto?[]:[{target,x:clamp(u,-fittingX,fittingX),z:clamp(v-centerZ,-fittingZ,fittingZ)+centerZ,side,distance,switching}]
  }).sort((a,b)=>a.distance-b.distance||b.target.surface.height-a.target.surface.height)
  if(!candidates.length)return false
  const spot=candidates[0]
  if(spot.switching)item.rotation=0
  Object.assign(item,{x,z,mount:{type,target:spot.target.key,x:spot.x,z:spot.z,side:spot.side}})
  return true
}

function sharesSupport(layout,child,parentId){
  for(let node=child;node?.mount?.target;){
    if(isMountedOn(node,parentId))return true
    const [kind,id]=JSON.parse(node.mount.target)
    node=kind==='item'?layout.items.find(item=>item.id===id):null
  }
  return false
}
function collisionVolume(item,asset){
  const p=properties(asset),[w,d,h]=sizes(asset).map((n,i)=>n*p.fit[i]/100)
  return {poly:rotatedOutline(item,[w,d]),bottom:item.y,top:item.y+h}
}
function useVolumes(pose,asset,opened=0){
  const [w,d,h]=sizes(asset), physical=properties(asset)
  const height=physical.components.length?h*.88:h
  const parts=physical.components.filter(part=>part.reach>0).map(part=>{
    const reach=part.reach
    if(part.type==='door'){
      const angle=Math.min(Math.PI/2,opened*Math.PI/2)
      const doors=[-1,1].map(side=>{
        const hinge=side*w/2
        const arc=Array.from({length:13},(_,i)=>{
          const t=(angle||Math.PI/2)*i/12
          return worldPoint(hinge-side*Math.cos(t)*reach,d/2+Math.sin(t)*reach,pose,pose.rotation)
        })
        return [worldPoint(hinge,d/2,pose,pose.rotation),...arc]
      })
      return {name:part.name,polys:doors,bottom:pose.y+h*.12,top:pose.y+height}
    }
    const [x,z]=worldPoint(0,d/2+reach/2,pose,pose.rotation)
    return {name:part.name,polys:[rotatedOutline({...pose,x,z},[w*.78,reach])],bottom:pose.y+h*.72,top:pose.y+height}
  })
  if(physical.clearance>0){
    const reach=physical.clearance
    const [x,z]=worldPoint(0,d/2+reach/2,pose,pose.rotation)
    parts.push({name:'Nutzungsfreiraum',polys:[rotatedOutline({...pose,x,z},[w,reach])],bottom:pose.y,top:pose.y+height})
  }
  return parts
}
export function isMountedOn(item,parentId){
  if(!item.mount?.target)return false
  const [kind,id]=JSON.parse(item.mount.target)
  return kind==='item'&&id===parentId
}
const verticalOverlap=(a,b)=>a.top>b.bottom+.5&&b.top>a.bottom+.5
export function itemFindings(project, item) {
  const asset=project.assets.find(a=>a.id===item.asset)
  if(!known(asset))return {clearance:null,issues:[{type:'unknown',name:'Maße fehlen'}]}
  if(asset.acquisition==='excluded')return {clearance:null,issues:[]}
  const pose=itemPose(project,item), physical=properties(asset)
  const poly=footprint(pose,asset), volume=collisionVolume(pose,asset), issues=[]
  const height=pose.y+sizes(asset)[2]
  const interior=project.rooms.map(r=>roomPoly(project,r)), exterior=project.balconies.map(b=>b.polygon)
  if(!containedInFloor(poly,[...interior,...exterior]))issues.push({type:'bounds',name:'Außerhalb der nutzbaren Fläche'})
  if(pose.y<-.5)issues.push({type:'bounds',name:'Unter Bodenniveau'})
  const clearances=project.rooms.flatMap(room=>intersectCorners(poly,roomPoly(project,room)).map(p=>ceilingHeight(project,p,room.id)-height))
  const clearance=clearances.length?round(Math.min(...clearances)):null
  if(clearance!==null&&clearance<0)issues.push({type:'roof',name:'Dachschräge',diff:-clearance})
  const roomClearances=(asset.physical||project.inventoryVersion)?useVolumes(pose,asset):[]
  const wallVolumes=[], elementVolumes=[], furnitureVolumes=[]
  if(item.mount?.target){
    const support=mountingTargets(project,item).find(t=>t.key===item.mount.target)
    if(!support)issues.push({type:'mount',name:'Ablagefläche fehlt'})
    else if(item.mount.type==='edge'&&Math.abs(item.mount.x)>support.w*support.surface.halfWidth+1){
      issues.push({type:'mount',name:'Klemme außerhalb der Tischkante'})
    }else if(item.mount.type==='surface'){
      const [w,d]=sizes(asset), angle=item.rotation*Math.PI/180
      const halfW=(Math.abs(Math.cos(angle))*w+Math.abs(Math.sin(angle))*d)/2
      const halfD=(Math.abs(Math.sin(angle))*w+Math.abs(Math.cos(angle))*d)/2
      if(Math.abs(item.mount.x)+halfW>support.w*support.surface.halfWidth+1||
         Math.abs(item.mount.z-support.d*support.surface.offset)+halfD>support.d*support.surface.halfDepth+1){
        issues.push({type:'mount',name:'Ablagefläche zu klein'})
      }
    }
  }
  for(const wall of project.walls){
    const frame=wallFrame(project,wall)
    if(!Number.isFinite(frame.length)||frame.length<1)continue
    const openings=project.openings.filter(o=>o.wall===wall.id)
    const stripsFor=({bottom,top})=>{
      if(wall.height!==undefined&&bottom>=wall.height-.5)return []
      const cutouts=openings.filter(o=>o.sill<=bottom+.5&&o.sill+o.height>=top-.5).map(o=>[clamp(o.at-o.width/2,0,frame.length),clamp(o.at+o.width/2,0,frame.length)]).sort((a,b)=>a[0]-b[0])
      const strips=[]
      let lo=0
      for(const [a,b] of [...cutouts,[frame.length,frame.length]]) {
        if(a>lo)strips.push(wallStrip(frame,wall.thickness,lo,a))
        lo=Math.max(lo,b)
      }
      return strips
    }
    if(physical.collision!=='none'&&stripsFor(volume).some(strip=>overlaps(strip,volume.poly)))issues.push({type:'wall',name:wall.name})
    if(item.mount?.wall===wall.id){
      const at=item.mount.at*frame.length
      if(wall.height!==undefined&&height>wallHeight(project,wall,move(frame.a,frame.dir,at)))issues.push({type:'mount',name:'Wandmontage über der Wandoberkante'})
      if(openings.some(o=>Math.abs(o.at-at)<(o.width+sizes(asset)[0])/2&&height>o.sill&&pose.y<o.sill+o.height)){
        issues.push({type:'mount',name:'Wandmontage über einer Öffnung'})
      }
    }
    for(const part of roomClearances)if(stripsFor(part).some(strip=>part.polys.some(shape=>overlaps(strip,shape)))){
      wallVolumes.push({part,name:wall.name})
    }
    for(const opening of openings.filter(o=>o.type==='door'&&o.motion==='hinged')){
      if(physical.collision==='solid'&&verticalOverlap(volume,{bottom:opening.sill,top:opening.sill+opening.height})&&
        swingLeaves(opening).some(leaf=>overlaps(sweep(frame,leaf),volume.poly)))issues.push({type:'door',name:opening.name})
    }
  }
  for(const element of project.elements??[]){
    if(!element.visible||element.type==='grille')continue
    if(item.mount?.target===JSON.stringify(['element',element.id,'top']))continue
    const shape=elementOutline(element), other={bottom:element.bottom,top:element.bottom+element.height}
    const crosses=poly=>element.outline?intersectsArea(poly,shape):overlaps(poly,shape)
    if(physical.collision!=='none'&&verticalOverlap(volume,other)&&crosses(volume.poly))issues.push({type:'element',name:element.name})
    for(const part of roomClearances)if(verticalOverlap(part,other)&&part.polys.some(crosses))elementVolumes.push({part,name:element.name})
  }
  const layout=activeLayout(project)
  for(const other of layout.items){
    const otherAsset=project.assets.find(a=>a.id===other.asset)
    if(other.id===item.id||!known(otherAsset)||otherAsset.acquisition==='excluded'||properties(otherAsset).collision==='none')continue
    if(sharesSupport(layout,item,other.id)||sharesSupport(layout,other,item.id))continue
    const otherPose=itemPose(project,other), otherVolume=collisionVolume(otherPose,otherAsset)
    if(physical.collision==='solid'&&properties(otherAsset).collision==='solid'&&verticalOverlap(volume,otherVolume)&&overlaps(volume.poly,otherVolume.poly)){
      issues.push({type:'item',name:otherAsset.name})
    }
    for(const part of roomClearances)if(properties(otherAsset).collision==='solid'&&verticalOverlap(part,otherVolume)&&part.polys.some(shape=>overlaps(shape,otherVolume.poly))){
      furnitureVolumes.push({part,name:otherAsset.name})
    }
    if(physical.collision==='solid'&&other.opened>0&&useVolumes(otherPose,otherAsset,other.opened).some(part=>verticalOverlap(part,volume)&&part.polys.some(shape=>overlaps(shape,volume.poly)))) {
      issues.push({type:'clearance',name:otherAsset.name+' · bewegliches Teil'})
    }
  }
  for(const {part,name} of [...wallVolumes,...elementVolumes,...furnitureVolumes])issues.push({type:'clearance',name:part.name+' · '+name})
  return {clearance,issues}
}

export function activeLayout(project) { return project.layouts.find(l=>l.id===project.active) }
export function freePosition(project, item, roomId) {
  if(item.mount)return null
  const result=itemFindings(project,item)
  if(!result.issues.length&&!roomId)return {x:item.x,z:item.z,distance:0}
  const chosenRoom=project.rooms.find(r=>r.id===roomId)
  const indoor=chosenRoom?[roomPoly(project,chosenRoom)]:project.rooms.map(r=>roomPoly(project,r))
  const search=bounds(indoor.flat()), step=200, limit=12000, choices=[]
  if(!known(project.assets.find(a=>a.id===item.asset)))return null
  const left=Math.max(search.left,item.x-limit), right=Math.min(search.right,item.x+limit)
  const front=Math.max(search.front,item.z-limit), back=Math.min(search.back,item.z+limit)
  for(let x=Math.ceil(left/step)*step;x<=right;x+=step)for(let z=Math.ceil(front/step)*step;z<=back;z+=step){
    if(!indoor.some(p=>intervalInside(p,[x,z])))continue
    choices.push({x,z,distance:Math.hypot(x-item.x,z-item.z)})
  }
  choices.sort((a,b)=>a.distance-b.distance)
  return choices.find(at=>{
    if(chosenRoom&&!footprint({...item,...at},project.assets.find(a=>a.id===item.asset)).every(p=>intervalInside(indoor[0],p)))return false
    return !itemFindings(project,{...item,...at}).issues.length
  })??null
}

export function makeDemo(fixture) {
  const points={}, pointMap=new Map()
  const point=p=>{
    const key=p.join(',')
    if(!pointMap.has(key)){ const id='p'+pointMap.size;pointMap.set(key,id);points[id]=p }
    return pointMap.get(key)
  }
  const names={'kniestock-wohnen':'Kniestock · Wohnen','kniestock-zimmer':'Kniestock · Schlafzimmer','schiefwand':'Schiefe Außenwand','balkonwand-zimmer':'Balkonwand · Schlafzimmer','balkonwand-wohnen':'Balkonwand · Wohnen','nische-rechts':'Nische rechts','nische-hinten':'Nischenrückwand','nische-links':'Nische links','wand-hinten':'Außenwand Süd','fensterwand':'Fensterwand','trennwand':'Trennwand'}
  const walls=fixture.wallCenterlines.map(w=>({id:w.id,name:names[w.id],a:point(w.from),b:point(w.to),thickness:w.thickness,source:'synthetic'}))
  const wallsById=new Map(walls.map(w=>[w.id,w]))
  const rooms=fixture.rooms.map((r,i)=>{
    const route=[]
    for(const w of r.walls.map(id=>wallsById.get(id))){
      if(!route.length)route.push(w.a,w.b)
      else route.push(route.at(-1)===w.a?w.b:w.a)
    }
    route.pop()
    return {id:r.id,name:i===0?'Wohnen':'Schlafzimmer',points:route}
  })
  const catalog=[
    assetRecord({id:'oak',name:'Lowboard Eiche',kind:'lowboard',color:'#a7794f',sizes:[1000,450,900],exact:'example'}),
    assetRecord({id:'cabinet',name:'Stahlschrank',kind:'cabinet',color:'#a75441',sizes:[1000,450,2000],exact:'example'}),
    rimforsa(),
    assetRecord({id:'sofa',name:'Sofa Leinen',kind:'sofa',color:'#cbc3ab',sizes:[2050,950,830],exact:'example'}),
    assetRecord({id:'bed',name:'Bett Eiche',kind:'bed',color:'#c4aa8a',sizes:[1660,2150,850],exact:'example'}),
    assetRecord({id:'table',name:'Couchtisch',kind:'table',color:'#684a34',sizes:[850,560,390],exact:'example'}),
    assetRecord({id:'sidetable',name:'Beistelltisch',kind:'table',color:'#7e6049',sizes:[420,420,390],exact:'example'}),
  ]
  const item=(id,asset,x,z,rotation=0)=>({id,asset,x,z,rotation})
  const items=[item('lowboard1','oak',1150,425),item('sofa1','sofa',2230,1900),item('bed1','bed',6800,3160),item('table1','table',2260,3120),item('side1','sidetable',8020,3240)]
  return {format:'first-floor-studio',version:1,name:'Dachgeschoss · Testwohnung',origin:'synthetic',points,walls,rooms,
    roof:{base:fixture.ceiling.baseHeight,rx:0,rz:fixture.ceiling.risePerZ,source:'synthetic',note:'Synthetische Dachgeschoss-Fixture'},
    balconies:fixture.balconies.map((b,i)=>({...b,name:'Balkon '+(i+1)})),
    openings:fixture.openings.map((o,i)=>({id:o.id, name:['Innentür','Balkontür Wohnen','Balkontür Schlafzimmer','Fenster'][i],wall:o.wall,type:o.kind,at:o.centerFromStart,width:o.width,height:o.height,sill:o.sill,motion:o.balcony?'sliding':o.kind==='door'?'hinged':'fixed',side:1,hinge:'left'})),
    assets:catalog,layouts:[{id:'baseline',name:'Bestand',items},{id:'option-a',name:'Variante A',items:structuredClone(items)}],active:'baseline'}
}

const numeric = (n,lo,hi) => typeof n==='number'&&Number.isFinite(n)&&n>=lo&&n<=hi
const coords = p => Array.isArray(p)&&p.length===2&&p.every(n=>numeric(n,-2e5,2e5))
const idSet = list => new Set(list.map(o=>o.id))
const label = value => typeof value==='string'&&value.trim().length>0&&value.length<=180
const allowedList = (array, max) => Array.isArray(array)&&array.length<=max&&array.every(x=>x&&typeof x==='object')
const check = (pass,msg) => { if(!pass)throw new Error(msg) }
const unique = list => idSet(list).size===list.length&&list.every(x=>label(x.id))
function intersectsArea(a,b) {
  const points=intersectCorners(a,b)
  if(points.length<3)return false
  const start=points[0], next=points.find(p=>Math.hypot(...delta(p,start))>.5)
  return Boolean(next&&points.some(p=>Math.abs(cross(delta(next,start),delta(p,start)))>.5))
}
function validOutline(poly) {
  if(new Set(poly.map(p=>p.join(','))).size!==poly.length||!(area(poly)>.01))return false
  const outline=edges(poly)
  return outline.every(([a,b],i)=>outline.every(([c,d],j)=>{
    if(j<=i+1||(i===0&&j===outline.length-1))return true
    return edgeIntersection(a,b,c,d)===null
  }))
}

const colorValue=value=>typeof value==='string'&&/^#[\da-f]{6}$/i.test(value)
const shortText=(value,max=180)=>typeof value==='string'&&value.length<=max
const fileReference=ref=>ref&&label(ref.name)&&/^[a-z0-9-]{8,80}$/i.test(ref.id)&&['model','photo','scan'].includes(ref.kind)
function validInventoryAsset(asset){
  const {acquisition,category,physical,plant,light,files,photoQuad,photoRotate}=asset
  if(photoQuad!==undefined&&!validPhotoQuad(photoQuad)||photoRotate!==undefined&&typeof photoRotate!=='boolean')return false
  if(acquisition!==undefined&&!Object.hasOwn(statuses,acquisition))return false
  if(category!==undefined&&!Object.hasOwn(categories,category))return false
  if(files!==undefined&&(!allowedList(files,16)||!files.every(fileReference)||!unique(files)))return false
  if(physical!==undefined&&(!physical||!shortText(physical.material)||!Object.hasOwn(textures,physical.texture)||
    !['solid','rug','none'].includes(physical.collision)||!Object.hasOwn(mounts,physical.mounting)||
    !['roughness','metalness','opacity'].every(field=>numeric(physical[field],0,1))||
    !Array.isArray(physical.fit)||physical.fit.length!==3||!physical.fit.every(n=>numeric(n,1,100))||
    !numeric(physical.clearance,0,6000)||(physical.photoTexture!==undefined&&typeof physical.photoTexture!=='boolean')||!allowedList(physical.surfaces,8)||!unique(physical.surfaces)||
    !physical.surfaces.every(surface=>label(surface.name)&&numeric(surface.height,0,1)&&numeric(surface.halfWidth,.01,.5)&&numeric(surface.halfDepth,.01,.5)&&numeric(surface.offset,-.49,.49)&&Math.abs(surface.offset)+surface.halfDepth<=.501)||
    !allowedList(physical.components,8)||!unique(physical.components)||
    !physical.components.every(part=>label(part.name)&&['door','drawer'].includes(part.type)&&numeric(part.reach,0,6000))))return false
  if(plant!==undefined&&(!plant||!Object.hasOwn(species,plant.species)||!numeric(plant.density,10,100)||!numeric(plant.leafScale,25,200)||
    (plant.leafForm!==undefined&&!Object.hasOwn(leafForms,plant.leafForm))||
    (plant.growth!==undefined&&!Object.hasOwn(growthForms,plant.growth))||!colorValue(plant.leafColor)||!colorValue(plant.potColor)||!shortText(plant.potMaterial)||!['round','square'].includes(plant.potShape)||
    !numeric(plant.potWidth,10,100)||!numeric(plant.potHeight,5,85)))return false
  return light===undefined||Boolean(light&&Object.hasOwn(lampTypes,light.type)&&Object.hasOwn(distributions,light.distribution)&&
    ['dimmable','shadows','on'].every(key=>typeof light[key]==='boolean')&&
    [['lumens',1,50000],['kelvin',1600,15000],['angle',4,170],['pitch',0,180],['yaw',-360,360],
     ['brightness',0,100],['x',-1,1],['y',0,1],['z',-1,1]].every(([k,min,max])=>numeric(light[k],min,max))&&
    Object.hasOwn(evidenceNames,light.accuracy)&&shortText(light.source,1000)&&shortText(light.ies,256000))
}
function validPlacements(project,layout){
  const items=new Map(layout.items.map(i=>[i.id,i]))
  const assets=new Map(project.assets.map(asset=>[asset.id,asset]))
  for(const item of layout.items){
    if(item.y!==undefined&&!numeric(item.y,0,15000)||item.opened!==undefined&&!numeric(item.opened,0,1)||
       item.lightOn!==undefined&&typeof item.lightOn!=='boolean'||item.brightness!==undefined&&!numeric(item.brightness,0,100))return false
    const seen=new Set([item.id])
    for(let mounted=item;mounted?.mount;){
      const m=mounted.mount
      if(m.type==='ceiling')break
      if(m.type==='wall'){
        if(!project.walls.some(wall=>wall.id===m.wall)||!numeric(m.at,0,1)||![-1,1].includes(m.side))return false
        break
      }
      if(!['edge','surface'].includes(m.type)||!shortText(m.target,650)||!numeric(m.x,-15000,15000)||!numeric(m.z,-15000,15000)||![-1,1].includes(m.side))return false
      let target
      try{target=JSON.parse(m.target)}catch{return false}
      if(!Array.isArray(target)||target.length!==3||JSON.stringify(target)!==m.target)return false
      const [kind,id,surface]=target
      if(kind==='element'){
        if(surface!=='top'||!project.elements?.some(o=>o.id===id&&['counter','coffee','stove'].includes(o.type)))return false
        break
      }
      if(kind!=='item'||!items.has(id)||seen.has(id))return false
      seen.add(id);mounted=items.get(id)
      if(!properties(assets.get(mounted.asset)).surfaces.some(s=>s.id===surface))return false
    }
  }
  return true
}

export function validateProject(project) {
  check(project?.format==='first-floor-studio'&&project.version===1,'Unbekanntes Studio-Dateiformat.')
  check(label(project.name)&&['synthetic','manual','openplan','schematic'].includes(project.origin),'Projektname oder Herkunft fehlt.')
  check(project.points&&typeof project.points==='object','Geometrie fehlt.')
  if(project.wallSize!==undefined)check(numeric(project.wallSize,50,600),'Ungültige Wandstärke.')
  const vertices=Object.entries(project.points)
  check(vertices.length>=3&&vertices.length<=200&&vertices.every(([id,p])=>label(id)&&coords(p)),'Ungültige Grundrisspunkte.')
  check(allowedList(project.rooms,35)&&project.rooms.length&&unique(project.rooms)&&project.rooms.every(r=>label(r.name)&&Array.isArray(r.points)&&r.points.length>=3&&r.points.length<=200&&r.points.every(id=>Object.hasOwn(project.points,id))&&validOutline(roomPoly(project,r))),'Ungültige Raumgrenzen.')
  if(project.references!==undefined){
    const roomIds=idSet(project.rooms)
    check(allowedList(project.references,48)&&unique(project.references)&&project.references.every(ref=>
      fileReference(ref)&&(ref.roomId===undefined||roomIds.has(ref.roomId))&&
      (ref.note===undefined||shortText(ref.note,240))&&
      (ref.role===undefined||['room','detail','plan','other'].includes(ref.role))
    ),'Ungültige Wohnungsreferenzen.')
  }
  check(allowedList(project.walls,160)&&unique(project.walls)&&project.walls.every(w=>label(w.name)&&Object.hasOwn(project.points,w.a)&&Object.hasOwn(project.points,w.b)&&wallFrame(project,w).length>=20&&numeric(w.thickness,10,2000)&&
    (w.display===undefined||Object.hasOwn(wallDisplays,w.display))&&(w.custom===undefined||typeof w.custom==='boolean')&&
    (w.height===undefined||w.custom&&numeric(w.height,100,12000))),'Ungültige Wand.')
  const wallIds=idSet(project.walls)
  if(project.markers!==undefined)check(allowedList(project.markers,100)&&
    new Set(project.markers.map(m=>m.id)).size===project.markers.length&&
    project.markers.every(m=>Number.isSafeInteger(m.id)&&m.id>0&&wallIds.has(m.wall)&&numeric(m.t,0,1)&&
      [1,-1].includes(m.side)&&(m.height===null||numeric(m.height,0,15000))&&shortText(m.note,500)),
    'Ungültige Wandmarkierungen.')
  if(project.markerSequence!==undefined)check(Number.isSafeInteger(project.markerSequence)&&project.markerSequence>=1&&
    (project.markers??[]).every(m=>m.id<project.markerSequence),'Ungültige Markierungsnummer.')
  check(allowedList(project.openings,160)&&unique(project.openings)&&project.openings.every(o=>label(o.name)&&wallIds.has(o.wall)&&['door','window'].includes(o.type)&&['hinged','sliding','fixed'].includes(o.motion)&&['left','right'].includes(o.hinge)&&[1,-1].includes(o.side)&&numeric(o.at,0,3e5)&&numeric(o.width,50,1e4)&&numeric(o.height,50,1e4)&&numeric(o.sill,0,1e4)&&(o.leaves===undefined||o.leaves===2)&&(o.guardHeight===undefined||numeric(o.guardHeight,300,2400))),'Ungültige Tür- oder Fensterdaten.')
  check(allowedList(project.balconies,35)&&unique(project.balconies)&&project.balconies.every(b=>label(b.name)&&Array.isArray(b.polygon)&&b.polygon.length>=3&&b.polygon.length<=30&&b.polygon.every(coords)&&validOutline(b.polygon)&&(b.railing===undefined||['plain','ornate','masonry'].includes(b.railing))&&(b.railingHeight===undefined||numeric(b.railingHeight,250,2400))),'Ungültige Balkonfläche.')
  const roof=project.roof
  check(roof&&numeric(roof.base,300,12000)&&numeric(roof.rx,-2,2)&&numeric(roof.rz,-2,2)&&typeof roof.note==='string'&&roof.note.length<=400,'Ungültige Dachparameter.')
  if(roof.room){
    check(numeric(roof.level,300,12000)&&project.rooms.some(r=>r.id===roof.room),'Ungültiger Deckenbezug.')
    const profiles=roofProfiles(roof)
    check((roof.zones===undefined||allowedList(roof.zones,10))&&new Set(profiles.map(profile=>profile.room)).size===profiles.length,'Ungültige Dachzonen.')
    for(const profile of profiles){
      const room=project.rooms.find(r=>r.id===profile.room)
      check(room&&numeric(profile.base,-8e5,8e5)&&numeric(profile.rx,-2,2)&&numeric(profile.rz,-2,2)&&roomPoly(project,room).every(v=>numeric(ceilingHeight(project,v,room.id),250,15000)),'Die Dachhöhe liegt außerhalb des zulässigen Bereichs.')
    }
  }else{
    check(vertices.every(([,v])=>numeric(planeHeight(roof,v),250,15000)),'Die Dachhöhe liegt an einem Raumpunkt außerhalb von 250 bis 15.000 mm.')
  }
  if(project.roofWindows!==undefined){
    const list=project.roofWindows
    check(allowedList(list,20)&&unique(list)&&list.every(o=>label(o.name)&&coords([o.x,o.z])&&numeric(o.width,100,5000)&&numeric(o.depth,100,5000)),'Ungültige Dachfenster.')
    check(list.every((o,i)=>containedInFloor(windowOutline(o),[slopedOutline(project,true,o.room??roof.room)])&&list.slice(0,i).every(other=>!overlaps(windowOutline(o),windowOutline(other)))),'Dachfenster müssen getrennt innerhalb der Schräge liegen.')
  }
  if(project.elements!==undefined){
    check(allowedList(project.elements,40)&&unique(project.elements)&&project.elements.every(o=>label(o.name)&&['column','beam','radiator','step','grille','counter','sink','stove','fridge','coffee','bathtub','toilet','basin'].includes(o.type)&&coords([o.x,o.z])&&numeric(o.width,10,5000)&&numeric(o.depth,10,5000)&&numeric(o.bottom,0,12000)&&numeric(o.height,10,12000)&&(o.rotation===undefined||numeric(o.rotation,-360,360))&&(o.color===undefined||/^#[\da-f]{6}$/i.test(o.color))&&typeof o.visible==='boolean'&&typeof o.note==='string'&&o.note.length<=400&&(o.outline===undefined||(Array.isArray(o.outline)&&o.outline.length>=3&&o.outline.length<=30&&o.outline.every(p=>Array.isArray(p)&&p.length===2&&p.every(v=>numeric(v,-1,1)))&&validOutline(elementOutline(o))))),'Ungültiges Bauteil.')
  }
  if(project.geometryNote!==undefined)check(typeof project.geometryNote==='string'&&project.geometryNote.length<=500,'Ungültiger Geometriehinweis.')
  check(allowedList(project.assets,120)&&unique(project.assets)&&project.assets.every(a=>label(a.name)&&/^#[\da-f]{6}$/i.test(a.color)&&a.evidence&&dimensions.every(field=>{const e=a.evidence[field];return e&&(e.value===null||numeric(e.value,1,15000))&&Object.hasOwn(evidenceNames,e.status)})&&(!a.image||/^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(a.image)&&a.image.length<500000)&&validInventoryAsset(a)),'Ungültige Möbelbibliothek.')
  const assetIds=idSet(project.assets)
  check(allowedList(project.layouts,25)&&project.layouts.length&&unique(project.layouts)&&idSet(project.layouts).has(project.active)&&project.layouts.every(l=>label(l.name)&&allowedList(l.items,180)&&unique(l.items)&&l.items.every(i=>assetIds.has(i.asset)&&numeric(i.x,-2e5,2e5)&&numeric(i.z,-2e5,2e5)&&numeric(i.rotation,-360,360)&&known(project.assets.find(a=>a.id===i.asset)))),'Ungültige Szene oder Platzierung ohne Maße.')
  check(project.layouts.every(layout=>validPlacements(project,layout)),'Ungültige Befestigung oder Platzierungshöhe.')
  check(project.inventoryVersion===undefined||project.inventoryVersion===1,'Unbekannte Inventarversion.')
  check(project.showStatus===undefined||typeof project.showStatus==='boolean','Ungültige Statusansicht.')
  return project
}

export function importOpenPlan(raw, base) {
  check(Array.isArray(raw?.floors)&&raw.floors.length===1,'OpenPlan3D-Import unterstützt eine Ebene.')
  const floor=raw.floors[0]
  check(Array.isArray(floor.walls)&&floor.walls.length>=3&&floor.walls.length<=140&&Array.isArray(floor.rooms)&&floor.rooms.length,'Export muss Wände und gespeicherte Raumgrenzen enthalten.')
  check(floor.walls.every(w=>!w.curvePoint&&w.start&&w.end),'Gekrümmte OpenPlan3D-Wände sind nicht importierbar.')
  const project={...structuredClone(base),name:String(raw.name||'Importierter Grundriss').slice(0,180),origin:'openplan',
    points:{},walls:[],rooms:[],openings:[],balconies:[],roofWindows:[],elements:[],markers:[],markerSequence:1,geometryNote:undefined,roof:{base:2500,rx:0,rz:0,source:'estimate',note:'Flache Ersatzdecke · Dachunterkante manuell nachtragen.'},
    layouts:[{id:'imported',name:'Import',items:[]}],active:'imported'}
  const lookup=new Map()
  function point({x,y}) {
    const xy=[round(Number(x)*10),round(Number(y)*10)]
    const key=xy.join(',')
    if(!lookup.has(key)) { const id='i'+lookup.size;project.points[id]=xy;lookup.set(key,id) }
    return lookup.get(key)
  }
  project.walls=floor.walls.map((w,i)=>({id:String(w.id),name:'Wand '+(i+1),a:point(w.start),b:point(w.end),thickness:Number(w.thickness)*10,source:'openplan'}))
  const walls=new Map(project.walls.map(w=>[w.id,w]))
  function trace(list) {
    const edges=list.map(id=>walls.get(id))
    check(edges.length>=3&&edges.every(Boolean),'Raum verweist auf eine unbekannte Wand.')
    const edge=edges.shift(), loop=[edge.a,edge.b]
    while(edges.length) {
      const last=loop.at(-1), index=edges.findIndex(w=>w.a===last||w.b===last)
      check(index>=0,'Raumgrenze ist offen.')
      const [next]=edges.splice(index,1)
      loop.push(next.a===last?next.b:next.a)
    }
    check(loop.at(-1)===loop[0],'Raumgrenze ist offen.')
    loop.pop()
    return loop
  }
  project.rooms=floor.rooms.map((r,i)=>({id:String(r.id??'room'+i),name:String(r.name||'Raum '+(i+1)).slice(0,180),points:trace(r.walls??[])}))
  for(const [list,type] of [[floor.doors??[],'door'],[floor.windows??[],'window']]){
    check(Array.isArray(list),'Ungültige Öffnungsliste.')
    for(const [i,o] of list.entries()){
      check(walls.has(String(o.wallId)),'Öffnung verweist auf eine unbekannte Wand.')
      const wall=walls.get(String(o.wallId))
      project.openings.push({id:type+'-'+i,name:type==='door'?'Tür '+(i+1):'Fenster '+(i+1),type,wall:wall.id,at:Number(o.position)*wallFrame(project,wall).length,
        width:Number(o.width)*10,height:Number(o.height)*10,sill:type==='door'?0:Number(o.sillHeight??90)*10,
        motion:type==='window'?'fixed':o.type==='sliding'?'sliding':'hinged',hinge:o.swingDirection==='right'?'right':'left',side:o.flipSide?-1:1})
    }
  }
  return validateProject(project)
}

export function parseDimensions(input) {
  const text=String(input??'').slice(0,200000)
  const found={}
  const aliases={width:['Breite','Width'],depth:['Tiefe','Depth','Länge','Length'],height:['Höhe','Height']}
  const measurement='(\\d+(?:[.,]\\d+)?)\\s*(mm|cm|m)\\b'
  const convert=(value,unit)=>round(Number(value.replace(',','.'))*({mm:1,cm:10,m:1000}[unit.toLowerCase()]))
  for(const [field,labels] of Object.entries(aliases)){
    const matches=[...text.matchAll(new RegExp(`(?:^|[^\\p{L}])(?:${labels.join('|')})\\s*[:=]?\\s*${measurement}`,'giu'))]
    found[field]=[...new Set(matches.map(match=>convert(match[1],match[2])).filter(n=>numeric(n,1,15000)))]
  }
  return {sizes:dimensions.map(d=>found[d].length===1?found[d][0]:null), conflicts:dimensions.filter(d=>found[d].length>1).map(d=>({field:d,values:found[d]}))}
}
