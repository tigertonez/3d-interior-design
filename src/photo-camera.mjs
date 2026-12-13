import {activeLayout,bounds,ceilingHeight,elementOutline,footprint,intervalInside,itemPose,known,roomPoly,sizes,wallFrame} from './model.mjs'
import {inventoryStatus,properties} from './inventory.mjs'

const preferred=typeof STUDIO_PORTABLE!=='undefined'&&STUDIO_PORTABLE?{}:{
  living:{from:[3920,610],toward:[1020,3420]},
  kitchen:{from:[6020,2350],toward:[7600,5100]},
  bedroom:{from:[3450,5480],toward:[1240,7970]},
  bath:{from:[6100,8530],toward:[7270,6400]},
}

function distanceToEdge([x,z],[ax,az],[bx,bz]){
  const dx=bx-ax,dz=bz-az
  const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)))
  return Math.hypot(x-ax-dx*t,z-az-dz*t)
}
const wallDistance=(point,loop)=>Math.min(...loop.map((from,i)=>distanceToEdge(point,from,loop[(i+1)%loop.length])))

function walkObstacles(project){
  const solids=(project.elements??[]).filter(element=>element.visible&&!['grille','step'].includes(element.type))
    .map(element=>({bottom:element.bottom,top:element.bottom+element.height,loop:elementOutline(element)}))
  for(const item of activeLayout(project).items){
    const asset=project.assets.find(entry=>entry.id===item.asset)
    if(!known(asset)||inventoryStatus(asset)==='excluded'||properties(asset).collision!=='solid')continue
    const pose=itemPose(project,item)
    solids.push({bottom:pose.y,top:pose.y+sizes(asset)[2],loop:footprint(pose,asset)})
  }
  return solids
}

export function makeInteriorNavigation(project){
  const rooms=project.rooms.map(room=>({id:room.id,loop:roomPoly(project,room)}))
  const solids=walkObstacles(project), radius=120
  const walls=project.walls.filter(w=>w.height===undefined||w.height>125).map(wall=>({
    frame:wallFrame(project,wall), half:wall.thickness/2,
    doors:project.openings.filter(o=>o.wall===wall.id&&o.type==='door'&&!o.glazed&&!o.guardHeight&&o.id!=='entry'&&o.sill<=155),
  }))
  function stand(point){
    const room=rooms.find(r=>intervalInside(r.loop,point))
    if(!room)return null
    const ceiling=ceilingHeight(project,point,room.id), eye=Math.min(1550,ceiling-190)
    if(eye<1010)return null
    for(const {frame,half,doors} of walls){
      if(distanceToEdge(point,frame.a,frame.b)>=radius+half)continue
      const along=(point[0]-frame.a[0])*frame.dir[0]+(point[1]-frame.a[1])*frame.dir[1]
      if(!doors.some(o=>Math.abs(o.at-along)+radius<=o.width/2&&eye+90<=o.sill+o.height))return null
    }
    if(solids.some(o=>o.top>125&&o.bottom<eye+110&&(intervalInside(o.loop,point)||wallDistance(point,o.loop)<radius)))return null
    return {room:room.id,eye:[point[0],eye,point[1]]}
  }
  function move([x,z],dx,dz){
    const count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/45))
    let moved=null
    for(let i=0;i<count;i++){
      const a=dx/count,b=dz/count
      const next=stand([x+a,z+b])??(a?stand([x+a,z]):null)??(b?stand([x,z+b]):null)
      if(!next)break
      moved=next;[x,,z]=next.eye
    }
    return moved
  }
  return {stand,move}
}

export function interiorView(project,room=project.rooms.find(r=>r.id==='living')??project.rooms[0]){
  const loop=roomPoly(project,room), box=bounds(loop)
  const dx=box.right-box.left,dz=box.back-box.front
  const defaultFrom=[box.left+dx*.24,box.front+dz*.27]
  const defaultToward=[box.left+dx*.69,box.front+dz*.72]
  const guide=project.origin==='schematic'?preferred[room.id]:
    room.id==='example-living'?{from:[4510,590],toward:[2500,4000]}:null
  const wanted=guide?.from??defaultFrom
  const navigation=makeInteriorNavigation(project)
  let point,score=-Infinity
  const samples=[wanted]
  for(let x=1;x<15;x++)for(let z=1;z<15;z++)samples.push([box.left+dx*x/15,box.front+dz*z/15])
  for(const at of samples){
    if(!intervalInside(loop,at))continue
    const clearance=wallDistance(at,loop), height=ceilingHeight(project,at,room.id)
    const distance=Math.hypot(wanted[0]-at[0],wanted[1]-at[1])
    const value=-distance-3*Math.max(0,420-clearance)-4*Math.max(0,1740-height)-(navigation.stand(at)?0:50000)
    if(value>score){point=at;score=value}
  }
  if(!point)return null
  const ending=guide?.toward
  const aim=ending??defaultToward, distance=at=>Math.hypot(at[0]-aim[0],at[1]-aim[1])
  const target=intervalInside(loop,aim)&&Math.hypot(aim[0]-point[0],aim[1]-point[1])>120?aim:
    samples.filter(at=>intervalInside(loop,at)&&Math.hypot(at[0]-point[0],at[1]-point[1])>120)
      .sort((a,b)=>distance(a)-distance(b))[0]??defaultToward
  const eye=navigation.stand(point)?.eye??[point[0],Math.min(1550,ceilingHeight(project,point,room.id)*.77),point[1]]
  return {room:room.id,eye,target:[target[0],guide&&['bedroom','bath'].includes(room.id)?850:1100,target[1]]}
}
