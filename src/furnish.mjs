import {assetRecord,validateProject,known} from './model.mjs'
import {defaultLight,defaultPlant} from './inventory.mjs'

const asset=(id,name,kind,sizes,color,options={})=>assetRecord({
  id,name,kind,sizes,color,design:id,acquisition:'planned',status:'generic',detail:'Beispielmaß für die Einrichtung',...options
})
const collection=()=>[
  asset('studio-sofa','Leinensofa','sofa',[2220,946,885],'#ebe3d5'),
  asset('studio-table','Couchtisch','table',[1120,630,360],'#92613f'),
  asset('studio-rug','Wollteppich','rug',[2960,2070,13],'#dfceb1'),
  asset('studio-leaf','Strelitzie','plant',[765,765,1770],'#446033',{plant:{...defaultPlant('strelitzia'),density:97,potColor:'#b9a489',potHeight:22}}),
  asset('studio-lamp','Stehleuchte','lamp',[430,430,1680],'#f4e3bf',{light:{...defaultLight('floor'),distribution:'omni',y:.87,lumens:470,brightness:68,shadows:false}}),
  asset('studio-art','Kunstdruck','canvas',[1180,38,1030],'#c05b34'),
  asset('studio-shelf','Bücherregal','shelf',[1180,358,1920],'#986642'),
  asset('studio-paper','Papierleuchte','lamp',[570,570,735],'#faf2df',{light:{...defaultLight('pendant'),on:false}}),
  asset('studio-drape','Leinenvorhang','curtain',[525,180,2540],'#fcf4e8'),
]
export function basicFurniture(){
  return [...collection(),
    asset('bed','Doppelbett','bed',[1600,2000,820],'#b89272'),
    asset('dresser','Kommode','lowboard',[1300,430,620],'#ac825e'),
    asset('desk','Schreibtisch','desk',[1300,650,750],'#c3a071'),
    asset('chair','Stuhl','chair',[465,520,840],'#865e3b'),
    asset('table','Esstisch','table',[1500,820,750],'#c69865'),
    asset('cabinet','Schrank','cabinet',[1200,600,2000],'#beb29b'),
    asset('counter','Küchenzeile','counter',[1800,600,900],'#ede7d7'),
  ]
}
export function withStudioLayout(original,activate=false){
  if(original.origin!=='schematic'||original.layouts.some(l=>l.id==='studio')||original.layouts.length>=25)return original
  const scene=structuredClone(original)
  if(!scene.walls.some(w=>w.id==='bedroom-north')||scene.assets.length>110)return original
  const pieces=collection()
  if(pieces.some(a=>scene.assets.some(other=>other.id===a.id)))return original
  scene.assets.unshift(...pieces)
  const items=scene.layouts.find(l=>l.id==='baseline')?.items.filter(i=>['bed1','dresser1'].includes(i.id)&&!i.mount)??[]
  const put=(name,x,z,rotation=0,extra={})=>items.push({id:'st-'+name,asset:'studio-'+name,x,z,rotation,...extra})
  put('sofa',1480,4070,180)
  put('table',1540,2750,180)
  put('rug',1440,2890)
  put('leaf',-60,3650)
  put('lamp',2820,4340)
  put('art',1420,4600,0,{y:1140,mount:{type:'wall',wall:'bedroom-north',at:.54,side:-1}})
  put('shelf',-720,680,-90)
  put('paper',1290,2370,0,{mount:{type:'ceiling'}})
  put('drape',-815,1460,52,{mount:{type:'ceiling'}})
  const dining=['dining-table','dining-chair']
  if(dining.every(id=>scene.assets.some(a=>a.id===id&&known(a)))&&original.assets.find(a=>a.id==='dining-table').kind==='table'){
    items.push({id:'st-dining',asset:'dining-table',x:4750,z:1650,rotation:90})
    for(const [i,z] of [580,2720].entries())items.push({id:'st-seat-'+i,asset:'dining-chair',x:4750,z,rotation:i*180})
    for(const [i,x] of [3960,5540].entries())items.push({id:'st-side-'+i,asset:'dining-chair',x,z:1670,rotation:i*180-90})
  }
  scene.layouts.unshift({id:'studio',name:'Studio',items:structuredClone(items)})
  if(activate){scene.active='studio';scene.showStatus=false}
  return validateProject(scene)
}

// Additional staging belongs only to the built-in example. Each item can be
// moved, replaced and removed independently, including the lights and textiles.
export function styledExample(demo){
  const p=withStudioLayout(demo,true)
  const items=p.layouts[0].items
  p.assets.push(
    asset('studio-nightstand','Beistelltisch','table',[430,430,480],'#8c6245'),
    asset('studio-mushroom','Opalglasleuchte','lamp',[250,250,302],'#ffefd1',{light:{...defaultLight('table'),y:.66,distribution:'omni',lumens:310,brightness:47,shadows:false}}),
    asset('studio-landscape','Grafik am Bett','canvas',[1270,36,740],'#718576'),
    asset('studio-mirror','Runder Spiegel','canvas',[695,40,695],'#594332'),
    asset('studio-kilim','Kelimläufer','rug',[775,2540,8],'#b35b3f'),
    asset('studio-bathmat','Badematte','rug',[1150,600,14],'#a2ae9a'),
    asset('studio-vase','Keramikvase mit Zweigen','box',[425,305,485],'#d0c4aa',{category:'decor'}),
  )
  const add=(id,asset,x,z,extra={})=>items.push({id:'st-'+id,asset,x,z,rotation:0,...extra})
  const on=(id,x=0,z=0,type='item')=>({mount:{type:'surface',target:JSON.stringify([type,id,'top']),side:1,x,z}})
  const hang=(wall,at,y)=>({y,mount:{type:'wall',wall,at,side:-1}})
  for(const [i,x] of [1240,3350].entries()){
    add('bedside-'+i,'studio-nightstand',x,8350)
    add('opal-'+i,'studio-mushroom',x,8350,on('st-bedside-'+i))
  }
  add('landscape','studio-landscape',2300,9280,hang('bedroom-south',2300/3850,1150))
  add('mirror','studio-mirror',6360,9280,hang('bath-south',860/3100,1090))
  add('kilim','studio-kilim',4680,7490)
  add('bathmat','studio-bathmat',7410,7250)
  add('branches','studio-vase',4750,1650,on('st-dining'))
  add('machine','sage-express',7860,1630,on('coffee-table',90,0,'element'))
  add('spoons','kitchen-utensils',5910,5250,on('kitchen-return',-210,0,'element'))
  add('balcony','plant-ficus',9320,4190)
  add('green','studio-leaf',1830,5440)
  add('aloe','plant-succulent',400,7480,on('dresser1',-55))
  return validateProject(p)
}
