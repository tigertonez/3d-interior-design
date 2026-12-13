import {appendRoom,emptyApartment,insertOpening} from './apartment.mjs'
import {validateProject} from './model.mjs'

export const homeKey='first-floor-portable-example'
export const listingPhoto=()=>null
export const initializeInventory=p=>p
function example(){
  const p=appendRoom(emptyApartment('Beispielwohnung',2750),{name:'Wohnzimmer',width:6100,depth:4850,door:false})
  const [north,east,south,west]=p.walls
  insertOpening(p,east,'door',1720,900,2100,0,true)
  for(const z of [1120,3000])insertOpening(p,west,'window',z,1530,2110,330)
  const items=[]
  const place=(name,x,z,rotation=180,mount,y=0)=>items.push({id:'piece-'+name,asset:'studio-'+name,x,y,z,rotation,mount})
  place('sofa',3000,4290)
  place('rug',3000,3170)
  place('table',3000,3040)
  place('art',3000,4850,0,{type:'wall',wall:south.id,at:1-3000/p.points[north.b][0],side:1},1170)
  place('leaf',1280,4040)
  place('paper',3000,2580,0,{type:'ceiling'})
  place('lamp',4540,4450)
  place('shelf',5780,3920,90)
  place('drape',215,4610,90,{type:'ceiling'})
  p.layouts.unshift({id:'example',name:'Studio',items})
  p.active='example'
  p.rooms[0].id='example-living'
  p.geometryNote='Fiktive Beispielwohnung mit geschätzten Maßen.'
  return validateProject(p)
}
export const demo=example()
export const starter=()=>structuredClone(demo)
export const restore=raw=>raw?validateProject(JSON.parse(raw)):starter()
