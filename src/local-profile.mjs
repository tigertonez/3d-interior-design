import {carryOverFurniture,makeSchoeneberg,updateAfterVisit,updateBathroom} from './schoeneberg.mjs'
import {initializeInventory} from './inventory-seed.mjs'
import {validateProject} from './model.mjs'
import {withStudioLayout,styledExample} from './furnish.mjs'
export {initializeInventory} from './inventory-seed.mjs'
export {listingPhoto} from './listing-photos.mjs'

export const homeKey='first-floor-studio-schoeneberg-v4'
export const demo=initializeInventory(makeSchoeneberg())
export const starter=()=>styledExample(demo)
export function restore(raw,warn){
  let project
  if(raw)project=validateProject(JSON.parse(raw))
  else{
    const v3=localStorage.getItem('first-floor-studio-schoeneberg-v3')
    const previous=v3??localStorage.getItem('first-floor-studio-schoeneberg-v2')??localStorage.getItem('first-floor-studio-schoeneberg-v1')
    if(!previous)return starter()
    const data=validateProject(JSON.parse(previous))
    if(data.origin!=='schematic')project=data
    else if(!v3)project=carryOverFurniture(data,{...demo,inventoryVersion:undefined})
    else{
      try{project=updateBathroom(data,demo)}
      catch{project=data;warn('Dein angepasster Grundriss bleibt geöffnet. Das neue Bad passt darin noch nicht.')}
    }
  }
  try{project=updateAfterVisit(project)}
  catch{warn('Die Korrekturen vom Wohnungsbesuch passen nicht zu deinem gespeicherten Grundriss.')}
  initializeInventory(project)
  // Only open the new layout automatically for untouched copies of the old built-in example.
  const comparable=p=>JSON.stringify(p,(key,v)=>key==='date'?undefined:v)
  if(project.origin==='schematic'&&(comparable(project)===comparable(demo)||
    (project.active==='studio'&&comparable(project)===comparable(withStudioLayout(demo,true)))))return starter()
  return project
}
