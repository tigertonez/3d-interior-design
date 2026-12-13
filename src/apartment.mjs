import {newId,roomPoly,bounds,validateProject,verifyOpenings,wallFrame,wallHeight} from './model.mjs'
import {basicFurniture} from './furnish.mjs'

const sides=['Oben','Rechts','Unten','Links']
const check=(condition,message)=>{if(!condition)throw new Error(message)}
const size=(n,min,max,name)=>{
  check(Number.isFinite(n)&&n>=min&&n<=max,name+' muss zwischen '+min/10+' und '+max/10+' cm liegen.')
  return Math.round(n)
}
const title=name=>String(name??'').trim().slice(0,80)
export function emptyApartment(name,height=2600,thickness=120,source='estimate'){
  check(title(name),'Gib deiner Wohnung einen Namen.')
  return {format:'first-floor-studio',version:1,origin:'manual',name:title(name),
    points:{},walls:[],rooms:[],openings:[],balconies:[],roofWindows:[],elements:[],
    wallSize:size(thickness,50,600,'Wandstärke'),assets:basicFurniture(),inventoryVersion:1,
    layouts:[{id:'empty',name:'Entwurf',items:[]}],active:'empty',showStatus:false,
    roof:{base:size(height,1900,6000,'Deckenhöhe'),rx:0,rz:0,source,note:'Durchgehende Deckenhöhe'},
    geometryNote:'Aus Innenmaßen erstellt. Wandstärken und automatisch gesetzte Öffnungen sind vorläufig. Maße am Modell bei Bedarf korrigieren.'}
}

export function insertOpening(p,wall,type,at,width,height,sill=0,entry=false){
  check(wall&&['door','window'].includes(type),'Wähle die Wand und die Art der Öffnung.')
  const f=wallFrame(p,wall)
  check(width>=50&&height>=50&&sill>=0&&at>=width/2&&at+width/2<=f.length+.001,'Die Öffnung passt an dieser Stelle nicht in die Wand.')
  const ends=[at-width/2,at+width/2].map(t=>f.a.map((v,i)=>v+t*f.dir[i]))
  check(ends.every(point=>wallHeight(p,wall,point)>=height+sill),'Die Öffnung reicht über die Wand hinaus.')
  check(!p.openings.some(o=>o.wall===wall.id&&Math.abs(o.at-at)<(width+o.width)/2),'An dieser Stelle ist bereits eine Öffnung.')
  const serial=p.openings.filter(o=>o.type===type).length+1
  const o={id:entry?'entry':newId(),name:entry?'Eingang':(type==='door'?'Tür ':'Fenster ')+serial+' · '+wall.name.slice(0,140),
    wall:wall.id,type,at,width,height,sill,side:1,hinge:'left',motion:'fixed',source:'estimate'}
  p.openings.push(o)
  return o
}

function vertex(p,xy){
  const found=Object.keys(p.points).find(id=>p.points[id].every((v,i)=>v===xy[i]))
  if(found)return found
  const id=newId();p.points[id]=xy
  return id
}
// A shared edge must consist of the same wall objects in both rooms.
// When splitting, rebase distances and wall-mounted items to the new segments.
function divideWall(p,wall,point){
  const {a,b}=wall,frame=wallFrame(p,wall),xy=p.points[point]
  const cut=Math.hypot(xy[0]-frame.a[0],xy[1]-frame.a[1])
  if(point===a||point===b)return
  check(cut>=20&&cut<=frame.length-20,'Verschiebe die Ecke um mindestens 2 cm.')
  const second={...wall,id:newId(),a:point}
  wall.b=point
  p.walls.push(second)
  for(const room of p.rooms){
    const i=room.points.findIndex((v,i,arr)=>[a,b].includes(v)&&[a,b].includes(arr[(i+1)%arr.length]))
    if(i>=0)room.points.splice(i+1,0,point)
  }
  for(const o of p.openings.filter(o=>o.wall===wall.id)){
    check(Math.abs(o.at-cut)>=o.width/2,'An der neuen Ecke ist eine Öffnung. Ändere den Versatz oder entferne zuerst die Öffnung.')
    if(o.at>cut){o.at-=cut;o.wall=second.id}
  }
  const rebase=(ref,key)=>{
    if(ref?.wall!==wall.id)return
    const distance=ref[key]*frame.length
    if(distance>cut){ref.wall=second.id;ref[key]=(distance-cut)/(frame.length-cut)}
    else ref[key]=distance/cut
  }
  for(const marker of p.markers??[])rebase(marker,'t')
  for(const layout of p.layouts)for(const item of layout.items)rebase(item.mount,'at')
}
function onEdge(a,b,pt){
  return [0,1].every(i=>pt[i]>=Math.min(a[i],b[i])&&pt[i]<=Math.max(a[i],b[i]))
}
function rectangular(points){
  const b=bounds(points)
  return points.every(([x,z],i)=>{
    const next=points[(i+1)%points.length]
    return (x===next[0]&&[b.left,b.right].includes(x))||(z===next[1]&&[b.front,b.back].includes(z))
  })
}
export function canExtend(p){
  return p.origin==='manual'&&Number.isFinite(p.wallSize)&&p.rooms.every(room=>rectangular(roomPoly(p,room)))
}
export function appendRoom(previous,{name,width,depth,anchor,side=1,offset=0,windowSide=-1,door=true,source='estimate'}){
  const p=structuredClone(previous), thickness=p.wallSize
  check(canExtend(p),'Der Raumassistent benötigt rechteckige Räume.')
  check(title(name),'Gib dem Raum einen Namen.')
  const w=size(width,800,25000,'Breite')+thickness,d=size(depth,800,25000,'Tiefe')+thickness
  const parent=p.rooms.find(r=>r.id===anchor)??p.rooms.at(-1)
  let x=0,z=0
  if(parent){
    check(Number.isFinite(offset)&&sides[side],'Wähle die Seite und den Versatz.')
    const b=bounds(roomPoly(p,parent))
    x=[b.left+offset,b.right,b.left+offset,b.left-w][side]
    z=[b.front-d,b.front+offset,b.back,b.front+offset][side]
    for(const r of p.rooms){
      const o=bounds(roomPoly(p,r))
      check(x+w<=o.left||x>=o.right||z+d<=o.front||z>=o.back,'Der neue Raum überschneidet sich mit „'+r.name+'“. Wähle eine andere Seite oder einen Versatz.')
    }
  }
  const corners=[[x,z],[x+w,z],[x+w,z+d],[x,z+d]]
  const room={id:newId(),name:title(name),points:[],source}
  for(const xy of corners){
    const point=vertex(p,xy)
    for(const wall of [...p.walls])if(!wall.custom&&onEdge(p.points[wall.a],p.points[wall.b],xy))divideWall(p,wall,point)
  }
  const sidesOfRoom=[]
  for(let i=0;i<4;i++){
    const a=corners[i],b=corners[(i+1)%4]
    const axis=i%2,order=i<2?1:-1
    const ids=Object.keys(p.points).filter(id=>onEdge(a,b,p.points[id])&&
      (p.walls.some(w=>!w.custom&&(w.a===id||w.b===id))||corners.some(c=>c[0]===p.points[id][0]&&c[1]===p.points[id][1])))
      .sort((u,v)=>order*(p.points[u][axis]-p.points[v][axis]))
    const pieces=[]
    for(let j=0;j<ids.length-1;j++){
      const a=ids[j],b=ids[j+1]
      room.points.push(a)
      const shared=p.walls.find(w=>!w.custom&&w.a===b&&w.b===a)
      const wall=shared??{id:newId(),a,b,name:room.name+' · '+sides[i],thickness,source:'estimate'}
      if(!shared)p.walls.push(wall)
      pieces.push({wall,shared,length:wallFrame(p,wall).length})
    }
    sidesOfRoom.push(pieces.sort((a,b)=>b.length-a.length))
  }
  p.rooms.push(room)
  const connection=parent?sidesOfRoom[(side+2)%4].find(v=>v.shared&&parent.points.includes(v.wall.a)&&parent.points.includes(v.wall.b)):sidesOfRoom[2][0]
  check(connection,'Der neue Raum muss an den gewählten Raum angrenzen.')
  if(door){
    const {wall,length}=connection
    const span=Math.min(880,length-thickness-80)
    check(span>=560,'Für eine Tür ist die gemeinsame Wand zu kurz. Ändere den Versatz.')
    insertOpening(p,wall,'door',length/2,span,Math.min(p.roof.base-50,2040),0,!parent)
  }
  if(windowSide!==-1){
    const section=sidesOfRoom[windowSide]?.find(v=>!v.shared)
    check(section&&section.length>=600,'Wähle für das Fenster eine freie Außenwand.')
    const {wall,length}=section
    insertOpening(p,wall,'window',length/2,Math.min(1800,length-thickness-220),Math.min(1420,p.roof.base-970),850)
  }
  verifyOpenings(p)
  return validateProject(p)
}
