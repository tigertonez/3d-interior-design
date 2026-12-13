export const statuses={owned:'Vorhanden',planned:'Geplant',conditional:'Offen',excluded:'Ausgeschlossen'}
export const statusColors={planned:'#5d95b9',conditional:'#a38c62',excluded:'#8f9499'}
export const categories={furniture:'Möbel',kitchen:'Küche',lighting:'Leuchten',plant:'Pflanzen',textile:'Textilien',decor:'Dekoration',equipment:'Geräte',other:'Sonstiges'}
export const kinds={box:'Maßbox',desk:'Eiermann-Schreibtisch',chair:'Stuhl',office:'Schreibtischstuhl',table:'Tisch',bench:'Kücheninsel',counter:'Arbeitsplatte',sofa:'Couch',bed:'Bett mit Ausstattung',bedframe:'Bettgestell',slats:'Lattenrost',mattress:'Matratze',cabinet:'Schrank',lowboard:'Kommode',shelf:'Regal',espresso:'Siebträgermaschine',pan:'Pfanne',utensils:'Küchenutensilien',knife:'Messerhalter',rug:'Teppich',curtain:'Leichter Vorhang',canvas:'Canvas',keyboard:'Keyboard',bag:'Wäschesack',plant:'Pflanze',lamp:'Leuchte'}
export const mounts={floor:'Boden / freie Höhe',surface:'Ablagefläche',edge:'Tischkante',wall:'Wand',ceiling:'Decke'}
export const lampTypes={floor:'Stehlampe',table:'Tischleuchte',clamp:'Klemmleuchte',ceiling:'Deckenleuchte',pendant:'Pendelleuchte',wall:'Wandleuchte',indirect:'Indirekte Leuchte',softbox:'Softbox auf Stativ'}
export const distributions={spot:'Gerichteter Lichtkegel',wide:'Breiter Lichtkegel',omni:'Rundumlicht'}
export const leafForms={natural:'Artentypisch',oval:'Oval',lance:'Lanzettlich',heart:'Herzförmig',monstera:'Geschlitzt'}
export const growthForms={natural:'Artentypisch',upright:'Aufrecht',spread:'Ausladend',trailing:'Überhängend'}
export const lampMount=type=>({clamp:'edge',ceiling:'ceiling',pendant:'ceiling',wall:'wall',table:'surface'}[type]??'floor')
export const textures={smooth:'Glatt',wood:'Holzmaserung',fabric:'Gewebe',brushed:'Gebürstet',stone:'Körnig'}
export const species={
  monstera:{name:'Monstera',needs:'Hell bis halbschattig, indirektes Licht',color:'#457442'},
  cactus:{name:'Kaktus',needs:'Sehr hell, je nach Art direkte Sonne',color:'#557d49'},
  strelitzia:{name:'Strelitzia',needs:'Sehr hell, direkte Sonne nach Eingewöhnung',color:'#49754d'},
  ficus:{name:'Ficus elastica',needs:'Hell, vor intensiver Mittagssonne schützen',color:'#304e3f'},
  snake:{name:'Bogenhanf',needs:'Hell bis halbschattig',color:'#49704f'},
  pothos:{name:'Efeutute',needs:'Hell bis halbschattig, indirektes Licht',color:'#658b3b'},
  succulent:{name:'Sukkulente',needs:'Sehr hell, artabhängig',color:'#6d926a'},
  hanging:{name:'Grünlilie (hängend)',needs:'Hell bis halbschattig, indirektes Licht',color:'#6c943b'},
}
export const categoriesByKind={
  desk:'furniture',chair:'furniture',office:'furniture',table:'furniture',sofa:'furniture',bed:'furniture',bedframe:'furniture',slats:'furniture',mattress:'furniture',cabinet:'furniture',lowboard:'furniture',shelf:'furniture',
  bench:'kitchen',counter:'kitchen',espresso:'kitchen',pan:'kitchen',utensils:'kitchen',knife:'kitchen',rug:'textile',curtain:'textile',bag:'textile',canvas:'decor',keyboard:'equipment',plant:'plant',lamp:'lighting',
}
export function defaultLight(type='floor'){
  const preset={
    floor:[1000,80,160,0,.79,'wide'], table:[450,80,140,0,.79,'spot'], clamp:[550,55,135,.06,.84,'spot'],
    ceiling:[1800,125,180,0,.08,'wide'], pendant:[1100,90,180,0,.12,'spot'],
    wall:[600,95,35,.47,.55,'wide'], indirect:[1100,120,20,0,.8,'wide'],
    softbox:[3900,88,114,.36,.83,'wide'],
  }[type]
  const [lumens,angle,pitch,z,y,distribution]=preset
  return {type,lumens,kelvin:2700,angle,pitch,yaw:0,distribution,dimmable:true,brightness:100,shadows:true,on:true,x:0,y,z,source:'',accuracy:'estimate',ies:''}
}
export function defaultPlant(type='monstera'){
  return {species:type,density:65,leafScale:100,leafForm:'natural',growth:'natural',leafColor:species[type].color,potColor:'#9f6144',potMaterial:'Terrakotta',potShape:'round',potWidth:36,potHeight:29}
}
export function properties(asset){
  if(asset.physical)return asset.physical
  const {kind}=asset
  const support={
    table:[['top','Tischplatte',1,.5,.5,0]],
    desk:[['top','Schreibtischplatte',1,.5,.5,0]],
    bench:[['top','Arbeitsplatte',1,.5,.5,0],['shelf','Unteres Regal',.24,.45,.44,0]],
    counter:[['top','Arbeitsplatte',1,.48,.46,0]],
    lowboard:[['top','Oberseite',1,.48,.46,0]],
    cabinet:[['top','Oberseite',1,.48,.46,0]],
    shelf:[['top','Oberes Regal',.969,.48,.46,0],['shelf','Mittleres Regal',.538,.45,.43,0]],
    bedframe:[['slats','Auflage für Lattenrost',.34,.47,.46,.035]],
    slats:[['top','Auflage für Matratze',1,.5,.5,0]],
  }[kind]??[]
  const defaultMoving={
    bench:[{id:'drawers',name:'Schubladen',type:'drawer',reach:420}],
    lowboard:[{id:'doors',name:'Kommodentüren',type:'door',reach:0}],
    cabinet:[{id:'doors',name:'Schranktüren',type:'door',reach:Math.round((asset.evidence?.width.value??1000)/2)}],
  }
  const mounted={canvas:'wall',curtain:'ceiling',slats:'surface',lamp:lampMount(asset.light?.type),plant:({hanging:'ceiling',pothos:'surface',succulent:'surface'})[asset.plant?.species]??'floor'}
  return {
    material:{rug:'Gewebe',desk:'Weiße Platte, Stahlgestell',espresso:'Gebürsteter Edelstahl',bench:'Bambus und Edelstahl',bag:'Gewebe'}[kind]??'',
    roughness:kind==='espresso'?.36:.83,metalness:kind==='espresso'?.44:0,opacity:kind==='curtain'?.52:1,
    texture:{rug:'fabric',curtain:'fabric',bag:'fabric',bench:'wood',espresso:'brushed'}[kind]??'smooth',
    collision:kind==='curtain'?'none':kind==='rug'?'rug':'solid', fit:[100,100,100],
    mounting:mounted[kind]??'floor', clearance:kind==='bedframe'?450:0,
    surfaces:support.map(([id,name,height,halfWidth,halfDepth,offset])=>({id,name,height,halfWidth,halfDepth,offset})),
    components:defaultMoving[kind]??[],
  }
}
export const inventoryStatus=asset=>asset.acquisition??'conditional'
export const categoryOf=asset=>asset.category??categoriesByKind[asset.kind]??'other'
export const lightFor=asset=>asset.kind==='lamp'?asset.light??defaultLight():null
export const plantFor=asset=>asset.kind==='plant'?asset.plant??defaultPlant():null
export const preferredMount=asset=>properties(asset).mounting
