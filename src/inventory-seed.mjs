import {assetRecord, rimforsa} from './model.mjs'
import {defaultLight, defaultPlant, properties} from './inventory.mjs'

export const sageUrl='https://www.sageappliances.com/de-de/product/bes875'
export function baristaExpress(){
  return assetRecord({id:'sage-express',name:'Sage Barista Express',kind:'espresso',color:'#b6b8b8',
    acquisition:'owned',manufacturer:'Sage',model:'Barista Express BES875 / SES875',
    sizes:[318,351,404],status:'manufacturer',source:sageUrl,detail:'Sage Deutschland · Abmessungen (B × T × H)',exact:'exact'})
}

function seedEntries(){
  const make=(id,name,kind,sizes,color,acquisition='owned',rest={})=>assetRecord({
    id,name,kind,sizes,color,acquisition,status:'generic',detail:'Vorläufiges Modellmaß · tatsächliche Abmessungen offen',...rest,
  })
  const lamp=(id,name,size,type,acquisition='planned')=>make(id,name,'lamp',size,'#494d48',acquisition,{light:defaultLight(type)})
  const plant=(id,name,size,type,acquisition='planned')=>make(id,name,'plant',size,'#538057',acquisition,{plant:defaultPlant(type)})
  return [
    make('eiermann','Eiermann-Schreibtisch','desk',[2000,1000,740],'#f4f3ee','owned',{
      manufacturer:'Eiermann-Entwurf',model:'Modell offen',status:'estimate',detail:'Breite und Tiefe laut Inventarliste; Höhe vorläufig geschätzt',
    }),
    make('desk-chair','Schreibtischstuhl','office',[650,650,1100],'#535752'),
    lamp('floor-lamp','Stehlampe',[390,390,1580],'floor','owned'),
    lamp('clamp-lamp','Tisch-Klemmleuchte',[180,350,530],'clamp','owned'),
    make('large-canvas','Großes Canvas-Bild','canvas',[1500,34,800],'#ad795e','owned',{
      status:'estimate',detail:'Inventarliste: Breite ca. 140–160 cm, Höhe ca. 80 cm; Tiefe geschätzt',
    }),
    baristaExpress(),
    make('frying-pan','Pfanne','pan',[290,490,65],'#3c3e3c'),
    make('kitchen-utensils','Küchenutensilien','utensils',[150,150,300],'#c3a584'),
    make('knife-holder','Messerhalter','knife',[170,140,280],'#9c6c45'),
    make('medium-rug','Mittelgroßer Teppich','rug',[1600,2300,12],'#a78a76'),
    make('rug-runner','Teppichläufer','rug',[750,2100,9],'#877e6e'),
    make('large-keyboard','Großes Keyboard','keyboard',[1320,370,155],'#353839'),
    plant('large-plant','Große Zimmerpflanze',[970,880,1580],'monstera','owned'),
    make('laundry-bag','Wäschesack','bag',[410,410,620],'#b6a993'),
    make('new-bed-frame','Neues Bettgestell','bedframe',[1660,2100,850],'#b68b63','planned'),
    make('new-slats','Lattenrost','slats',[1550,1920,45],'#c6aa7a','planned'),
    rimforsa(),
    make('dining-table','Esstisch','table',[1500,820,750],'#a67c58','planned'),
    make('dining-chair','Esszimmerstuhl','chair',[465,520,840],'#a77d58','planned'),
    lamp('ceiling-lamp','Deckenleuchte',[425,425,145],'ceiling'),
    lamp('pendant-lamp','Pendelleuchte',[360,360,530],'pendant'),
    lamp('accent-lamp','Indirekte Beleuchtung',[680,60,65],'indirect'),
    lamp('table-lamp','Tischleuchte',[240,240,405],'table'),
    lamp('wall-lamp','Wandleuchte',[245,230,270],'wall'),
    plant('plant-cactus','Kaktus',[280,270,520],'cactus'),
    plant('plant-strelitzia','Strelitzia',[950,850,1650],'strelitzia'),
    plant('plant-ficus','Ficus elastica',[820,720,1450],'ficus'),
    plant('plant-snake','Bogenhanf',[390,380,850],'snake'),
    plant('plant-pothos','Efeutute',[580,500,600],'pothos'),
    plant('plant-succulent','Kleine Sukkulente',[200,190,200],'succulent'),
    plant('plant-hanging','Hängepflanze',[550,480,690],'hanging'),
    make('extra-storage','Zusätzlicher Stauraum','cabinet',[850,480,1550],'#9a846d','planned'),
    make('leber-mattress',(typeof STUDIO_SETTINGS!=='undefined'&&STUDIO_SETTINGS.mattress)||'Matratze aus der bisherigen Wohnung','mattress',[1600,2000,190],'#e3dbcd','conditional'),
    make('sofa','Couch · mögliche Übernahme','sofa',[2050,850,800],'#d1c8b6','conditional',{
      status:'photo',detail:'Vorläufige Schätzung aus den lokalen Fotos 1 und 2',
    }),
    make('bedroom-wardrobe','Schlafzimmerschrank · mögliche Übernahme','cabinet',[1550,580,2080],'#c4b298','conditional'),
    make('inventory-metal-shelf','Metallregal','shelf',[900,400,1800],'#748180','excluded'),
  ].map(asset=>{
    if(['espresso','pan','utensils','knife','keyboard','mattress'].includes(asset.kind))asset.physical={...properties(asset),mounting:'surface'}
    return asset
  })
}

export function initializeInventory(project){
  if(project.inventoryVersion===1)return project
  const assets=new Map(project.assets.map(asset=>[asset.id,asset]))
  if(project.origin==='schematic')for(const seed of seedEntries()){
    const existing=assets.get(seed.id)
    if(!existing){
      if(assets.size<120)assets.set(seed.id,seed)
    }else if(seed.id==='rimforsa'||(seed.id==='sofa'&&existing.kind==='sofa')){
      assets.set(seed.id,{...seed,...existing})
    }
  }
  project.assets=[...assets.values()].map(asset=>({...asset,acquisition:asset.acquisition??'conditional'}))
  project.inventoryVersion=1
  return project
}
