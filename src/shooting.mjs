import {activeLayout,assetRecord,intervalInside,itemFindings,known,mountPlacement,roomPoly} from './model.mjs'
import {defaultLight} from './inventory.mjs'

export const shootingLayoutId='shooting-proposal'
export const shootingSetups=typeof STUDIO_PORTABLE!=='undefined'&&STUDIO_PORTABLE?[]:[
  {id:'portrait-set',room:'living',label:'Wohnzimmer · Porträt', eye:[3800,1370,3730], target:[2880,1150,1770], probe:[2880,1270,1770], lens:35, minute:780,
    note:'Vom Flur aus schräg auf den Stuhl, das Canvas und die Pflanze am Bildrand. Der West-Erker bleibt links außerhalb des Bildes. Ein heller Vorhang kann direkte Sonne streuen. Abends übernimmt die Softbox dieselbe Richtung, die Stehlampe bleibt im Hintergrund.'},
  {id:'coffee-set',room:'kitchen',label:'Küche · Kaffee & Details',eye:[7490,1220,3000], target:[7860,1010,1630], probe:[7860,920,1630], lens:42, minute:540,
    note:'Die Sage steht an der Kaffeestation nahe der Doppeltür. Morgens fällt von dort seitliches Hoflicht ein. Die Arbeitsplatte hat ein eigenes Licht. Für Nahaufnahmen lässt es sich bei störenden Reflexen separat ausschalten.'},
  {id:'dresser-set',room:'bedroom',label:'Schlafzimmer · Kommode',eye:[3100,1330,6450], target:[500,850,7280], probe:[550,750,7425], lens:41, minute:690,
    note:'Von der hohen Raumseite auf Holzkommode und Dachschräge. Das Dachfenster liefert Licht von oben, ein Rollo kann es zähmen. Eine kleine warme Tischleuchte zeichnet abends die Schräge nach.'},
]

export function availableShootingSetups(project){
  if(project.origin!=='schematic'||project.active!==shootingLayoutId)return []
  return shootingSetups.filter(setup=>{
    const room=project.rooms.find(r=>r.id===setup.room)
    if(!room)return false
    const poly=roomPoly(project,room)
    return [setup.eye,setup.target,setup.probe].every(([x,,z])=>intervalInside(poly,[x,z]))
  })
}

const guess='Planungsvorschlag. Modellmaße und Lichtwerte geschätzt.'
function fixture(id,name,type,sizes,color,light,detail){
  return assetRecord({id,name,kind:'lamp',sizes,color,status:'estimate',acquisition:'planned',detail,
    light:{...defaultLight(type),source:guess,...light}})
}
function fixtures(){
  return [
    assetRecord({id:'shooting-sheer',name:'Leichter Vorhang am Erker',kind:'curtain',sizes:[1740,108,2360],
      color:'#ece0cd',status:'estimate',acquisition:'planned',detail:'Vorschlag für einen durchscheinenden Stoff. Position und Stoffwirkung sind angenähert.'}),
    fixture('shooting-softbox','Mobile Softbox','softbox',[690,640,1820],'#393832',
      {lumens:2600,kelvin:4300,angle:76,pitch:100,y:.83,z:.36,on:false},
      'Vorschlag für Video. Mobiler, diffus wirkender Hauptscheinwerfer auf der Erkerseite.'),
    fixture('shooting-worktop','Licht für die Arbeitsplatte','indirect',[840,86,42],'#a9a49a',
      {lumens:740,kelvin:3300,angle:100,pitch:151,y:.34,z:.47,shadows:false},
      'Vorschlag zur Beleuchtung der Arbeitsfläche. Höhe, Anschluss und Befestigung vor Ort prüfen.'),
    fixture('shooting-dresser-lamp','Schirmleuchte für die Kommode','table',[185,185,305],'#c4a780',
      {lumens:400,kelvin:2450,angle:120,pitch:30,y:.90},
      'Vorschlag für warmes, nach oben gerichtetes Licht an der Dachschräge.'),
    fixture('shooting-hall','Bodennahes Flurlicht','wall',[135,105,125],'#c8bca9',
      {lumens:95,kelvin:2700,angle:96,pitch:148,y:.36,z:.58,shadows:false},
      'Vorschlag für ein abgeschirmtes Orientierungslicht. Der Flur bleibt als Durchgang frei.'),
  ]
}

export function addShootingLayout(project){
  if(project.origin!=='schematic')throw new Error('Der Drehvorschlag gehört zur Schöneberger Wohnung.')
  if(project.layouts.some(layout=>layout.id===shootingLayoutId))return []
  if(project.layouts.length>=25)throw new Error('Für den Drehvorschlag wird ein freier Variantenplatz benötigt.')
  const source=project.layouts.find(layout=>layout.id==='baseline')??activeLayout(project)
  const layout={id:shootingLayoutId,name:'Drehvorschlag',items:structuredClone(source.items)}
  const draft={...project,active:layout.id,layouts:[...project.layouts,layout],assets:[...project.assets]}
  const skipped=[]
  const assetById=id=>draft.assets.find(asset=>asset.id===id)
  const proposed=new Map(fixtures().map(asset=>[asset.id,asset]))
  function place(id,point,{type='floor',support,rotation=0,height,on,brightness}={}){
    const asset=assetById(id)??proposed.get(id)
    if(!known(asset)||asset.acquisition==='excluded'||layout.items.length>=180){skipped.push(asset?.name??id);return false}
    if(layout.items.some(item=>item.asset===id))return true
    const newAsset=!assetById(id)
    if(newAsset){
      if(draft.assets.length>=120){skipped.push(asset.name);return false}
      draft.assets.push(asset)
    }
    let itemId='proposal-'+id,counter=2
    while(layout.items.some(item=>item.id===itemId))itemId='proposal-'+id+'-'+counter++
    const [x,z]=point,item={id:itemId,asset:id,x,z,rotation}
    if((type==='wall'&&!draft.walls.some(wall=>wall.id===support))||
       (type!=='floor'&&!mountPlacement(draft,item,type,point,support))){
      if(newAsset)draft.assets.pop()
      skipped.push(asset.name);return false
    }
    if(height!==undefined)item.y=height
    if(on!==undefined)item.lightOn=on
    if(brightness!==undefined)item.brightness=brightness
    if(itemFindings(draft,item).issues.length){
      if(newAsset)draft.assets.pop()
      skipped.push(asset.name);return false
    }
    layout.items.push(item)
    return true
  }
  place('large-canvas',[2180,140],{type:'wall',support:'high-wall-4',height:1110})
  place('large-plant',[1210,820])
  place('dining-chair',[2880,1770],{rotation:-25})
  place('medium-rug',[2240,2230],{rotation:90})
  place('floor-lamp',[3460,855],{on:true,brightness:35})
  place('accent-lamp',[2140,445],{on:true,brightness:16})
  place('shooting-sheer',[-1325,2460],{type:'ceiling',rotation:90})
  place('shooting-softbox',[1480,2470],{rotation:-117,on:false,brightness:70})
  place('eiermann',[4840,850])
  const desk=layout.items.find(item=>item.asset==='eiermann')
  if(desk)place('clamp-lamp',[5540,1250],{type:'edge',support:JSON.stringify(['item',desk.id,'top']),on:false})
  const coffee=draft.elements?.find(element=>element.id==='coffee-table'&&element.visible)
  if(coffee)place('sage-express',[coffee.x,coffee.z],{type:'surface',support:JSON.stringify(['element',coffee.id,'top']),rotation:0})
  else skipped.push('Kaffeestation')
  place('shooting-worktop',[6995,5820],{type:'wall',support:'bath-kitchen',height:1470,on:false})
  const dresser=layout.items.find(item=>item.asset==='dresser')
  if(dresser)place('shooting-dresser-lamp',[dresser.x+22,dresser.z-350],{type:'surface',support:JSON.stringify(['item',dresser.id,'top']),on:true,brightness:65})
  else skipped.push('Schirmleuchte für die Kommode')
  place('shooting-hall',[3980,5950],{type:'wall',support:'bedroom-hall',height:300,on:true,brightness:60})
  project.assets=draft.assets
  project.layouts.push(layout)
  return skipped
}

export function applyShootingLights(project,mode){
  if(project.active!==shootingLayoutId)return
  const everyday={'floor-lamp':35,'accent-lamp':16,'shooting-dresser-lamp':65,'shooting-hall':60,'shooting-worktop':65}
  const levels=mode==='filming'?{...everyday,'shooting-softbox':70,'shooting-worktop':0,'floor-lamp':18}:mode==='home'?everyday:{}
  for(const item of activeLayout(project).items){
    if(!Object.hasOwn(everyday,item.asset)&&item.asset!=='shooting-softbox'&&item.asset!=='clamp-lamp')continue
    item.lightOn=Boolean(levels[item.asset])
    if(item.lightOn)item.brightness=levels[item.asset]
  }
}
