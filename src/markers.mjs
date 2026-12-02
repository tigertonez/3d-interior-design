import {intervalInside,roomPoly,wallFrame} from './model.mjs'

export function wallAnchor(project,wall,x,z,y,side){
  const frame=wallFrame(project,wall)
  const dx=x-frame.a[0],dz=z-frame.a[1]
  const distance=dx*frame.dir[0]+dz*frame.dir[1]
  const offset=dx*frame.normal[0]+dz*frame.normal[1]
  return {wall:wall.id,t:Math.max(0,Math.min(1,distance/frame.length)),
    side:side??(offset<0?-1:1),height:y==null?null:Math.max(0,Math.round(y))}
}

export function wallMarkerPosition(project,marker,clearance=5){
  const wall=project.walls.find(w=>w.id===marker.wall)
  if(!wall)return null
  const f=wallFrame(project,wall),along=f.length*marker.t,offset=(wall.thickness/2+clearance)*marker.side
  const [x,z]=f.a.map((n,i)=>n+f.dir[i]*along+f.normal[i]*offset)
  return [x,marker.height??1400,z]
}

export function markerRoom(project,marker){
  const [x,,z]=wallMarkerPosition(project,marker,65)
  return project.rooms.find(room=>intervalInside(roomPoly(project,room),[x,z]))
}

export function nearestMarkedWall(project,x,z,tolerance,include=()=>true){
  let hit=null,best=Infinity
  for(const wall of project.walls){
    if(!include(wall))continue
    const anchor=wallAnchor(project,wall,x,z,null)
    const f=wallFrame(project,wall),at=f.a.map((n,i)=>n+f.dir[i]*f.length*anchor.t)
    const distance=Math.hypot(x-at[0],z-at[1])
    if(distance<best&&distance<=wall.thickness/2+tolerance){hit=anchor;best=distance}
  }
  return hit
}

export function markerReference(project,mark){
  const wall=project.walls.find(w=>w.id===mark.wall), f=wallFrame(project,wall)
  const room=markerRoom(project,mark)
  const side=mark.side>0?'A':'B'
  return [project.name,'Markierung '+mark.id,room?.name,wall.name+' ['+wall.id+']',
    'Wandseite '+side+', '+Math.round(f.length*mark.t)+' mm ab Wandpunkt '+wall.a,
    mark.height==null?'Höhe offen':mark.height+' mm über Boden', mark.note].filter(Boolean).join(' · ')
}
