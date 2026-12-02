import { assetRecord, bounds, roomPoly, rimforsa, validateProject, verifyOpenings, wallFrame } from './model.mjs'

const visitNote='Grundriss nach Wohnungsbesuch ergänzt. Wandstärken und genaue Positionen sind geschätzt.'

export function updateAfterVisit(previous){
  if(previous.origin!=='schematic'||previous.visitRevision===1)return previous
  const project=structuredClone(previous)
  const {points,walls,openings}=project
  const wall=id=>walls.find(w=>w.id===id)
  const unchanged=(id,x,z)=>points[id]?.[0]===x&&points[id]?.[1]===z
  const door=openings.find(o=>o.id==='bedroom-entry'), doorWall=wall('bedroom-door')
  if(doorWall?.a==='jamb'&&doorWall.b==='bedroomIn'&&door?.wall===doorWall.id&&door.at===725&&door.width===850&&
    unchanged('recess',2500,4750)&&unchanged('jamb',2500,5050)&&unchanged('bedroomIn',3850,5050)){
    points.recess=[2640,4750]
    points.jamb=[2640,4900]
    points.bedroomIn=[3850,4900]
    door.at=685
    for(const id of ['bedroom-north','bedroom-recess','bedroom-door']){
      const segment=wall(id)
      if(segment?.thickness===100)segment.thickness=180
    }
  }
  if(unchanged('ns',6280,0)&&unchanged('storageBackLeft',6280,-220)&&unchanged('storageLeft',6280,380)){
    for(const id of ['ns','storageBackLeft','storageLeft'])points[id][0]-=250
  }
  const column=project.elements?.find(element=>element.id==='column')
  if(column?.x===6530&&column.z===3430){
    column.x=6050;column.z=3100
    column.note='Position nach Wohnungsbesuch geschätzt, etwa auf Mitte des Küchenübergangs.'
  }
  const east=wall('kitchen-east'), window=openings.find(o=>o.id==='kitchen-window'), balcony=openings.find(o=>o.id==='court-door')
  if(east&&window?.wall===east.id&&balcony?.wall===east.id&&project.elements&&project.elements.length<40&&
    !project.elements.some(o=>o.id==='kitchen-wall-return')){
    const frame=wallFrame(project,east)
    const end=window.at-window.width/2, start=Math.max(balcony.at+balcony.width/2,end-310)
    if(end-start>=160&&end<=frame.length){
      const back=east.thickness/2-5, front=back+475, depth=end-start, along=(start+end)/2, across=(back+front)/2
      const center=frame.a.map((value,i)=>value+frame.dir[i]*along+frame.normal[i]*across)
      project.elements.push({id:'kitchen-wall-return',name:'Küchenwand am Hoffenster',type:'column',
        x:center[0],z:center[1],width:depth,depth:front-back,bottom:0,height:project.roof.level??2650,
        rotation:Math.atan2(frame.dir[1],frame.dir[0])*180/Math.PI,color:'#eee8dd',visible:true,source:'estimate',
        outline:[[-.5,-.5],[.5,-.5],[.5,.5],[-.05,.5],[-.5,.12]],
        note:'Markierung 1 liegt am Hoffenster. Wandvorsprung links der Öffnung, abgeschrägt. Breite und Tiefe geschätzt.',
      })
    }
  }
  project.visitRevision=1
  if(!project.geometryNote||project.geometryNote.startsWith('Nach Fotos und deiner Erinnerung.'))project.geometryNote=visitNote
  verifyOpenings(project)
  return validateProject(project)
}

export function makeSchoeneberg() {
  // The coordinates give the recalled shape editable proportions before an on-site survey.
  const points = {
    nw:[-1050,0], niche1a:[500,0], niche1b:[500,-210], niche1c:[1280,-210], niche1d:[1280,0],
    niche2a:[3150,0], niche2b:[3150,-160], niche2c:[3900,-160], niche2d:[3900,0],
    ns:[6280,0], ne:[8600,0], storageBackLeft:[6280,-220], storageBackRight:[8600,-220],
    storageLeft:[6280,380], storageRight:[8600,380],
    wingLeft:[-1050,4750], bayEnd:[-1050,3710], baySouth:[-1920,3080],
    bayNorth:[-1920,1840], bayStart:[-1050,1210], west:[0,4750], recess:[2500,4750], jamb:[2500,5050], bedroomIn:[3850,5050],
    hallLeft:[3850,4750], hallRight:[5500,4750], bathLeft:[5500,5950], bathRight:[8600,5950],
    sw:[0,9400], bedroomEnd:[3850,9400], hallEnd:[5500,9400], se:[8600,9400],
  }
  const highWall=['nw','niche1a','niche1b','niche1c','niche1d','niche2a','niche2b','niche2c','niche2d','ns']
  const rooms = [
    {id:'living',name:'Wohnzimmer',points:[...highWall,'storageLeft','hallRight','hallLeft','bedroomIn','jamb','recess','west','wingLeft','bayEnd','baySouth','bayNorth','bayStart']},
    {id:'kitchen',name:'Küche',points:['storageLeft','storageRight','bathRight','bathLeft','hallRight']},
    {id:'bedroom',name:'Schlafzimmer',points:['west','recess','jamb','bedroomIn','bedroomEnd','sw']},
    {id:'hall',name:'Flur',points:['hallLeft','hallRight','bathLeft','hallEnd','bedroomEnd','bedroomIn']},
    {id:'bath',name:'Bad',points:['bathLeft','bathRight','se','hallEnd']},
    {id:'storage',name:'Abstellkammer',points:['storageBackLeft','storageBackRight','ne','storageRight','storageLeft','ns']},
  ]
  const wall = (id,name,a,b,{outside=false,roofRoom,fullHeight=false}={}) =>
    ({id,name,a,b,thickness:outside?180:100,source:'estimate',...(roofRoom?{roofRoom}:{}),...(fullHeight?{fullHeight}:{})})
  const exterior={outside:true}, bedroom={roofRoom:'bedroom'}, slopeExterior={...exterior,...bedroom}, bathExterior={...exterior,roofRoom:'bath'}
  const walls = [
    ...highWall.slice(1).map((to,i)=>wall('high-wall-'+i,'Wohnzimmer · hohe Wand '+(i+1),highWall[i],to,exterior)),
    wall('storage-back-return','Rückversatz · Abstellkammer','ns','storageBackLeft',{...exterior,fullHeight:true}),
    wall('north-storage','Obere Außenwand · Abstellkammer','storageBackLeft','storageBackRight',{...exterior,fullHeight:true}),
    wall('storage-east-return','Ostwand · Abstellkammer','storageBackRight','ne',{...exterior,fullHeight:true}),
    wall('living-west-top','Wohnzimmer · Westwand','nw','bayStart',exterior),
    wall('bay-north','Erker · nördliche Schräge','bayStart','bayNorth',{...exterior,fullHeight:true}),
    wall('bay-center','Erker · Westfront','bayNorth','baySouth',{...exterior,fullHeight:true}),
    wall('bay-south','Erker · südliche Schräge','baySouth','bayEnd',{...exterior,fullHeight:true}),
    wall('living-west','Wohnzimmer · zum Balkonaustritt','bayEnd','wingLeft',exterior),
    wall('street-return','Wohnzimmer · Balkonzugang am Vorsprung','wingLeft','west',exterior),
    wall('bedroom-west','Schlafzimmer · Kniestock','west','sw',slopeExterior),
    wall('kitchen-east','Küche · Innenhof','ne','bathRight',exterior),
    wall('bath-east','Bad · Innenhof','bathRight','se',bathExterior),
    wall('bedroom-south','Schlafzimmer · untere Außenwand','sw','bedroomEnd',slopeExterior),
    wall('hall-south','Wohnungseingang','bedroomEnd','hallEnd',exterior),
    wall('bath-south','Bad · untere Außenwand','hallEnd','se',bathExterior),
    wall('bedroom-north','Schlafzimmer · zum Wohnzimmer','west','recess',bedroom),
    wall('bedroom-recess','Schlafzimmer · Rückversatz','recess','jamb',bedroom),
    wall('bedroom-door','Schlafzimmer · Tür zum Wohnzimmer','jamb','bedroomIn',bedroom),
    wall('bedroom-hall','Schlafzimmer · zum Flur','bedroomIn','bedroomEnd',bedroom),
    wall('hall-head-side','Flur · kurzer Wandabschnitt','hallLeft','bedroomIn'),
    wall('hall-kitchen','Flur · zur Küche','hallRight','bathLeft'),
    wall('hall-bath','Flur · zum Bad','bathLeft','hallEnd'),
    wall('bath-kitchen','Bad · zur Küche','bathLeft','bathRight'),
    wall('storage-front','Abstellkammer · zur Küche','storageLeft','storageRight',{fullHeight:true}),
    wall('storage-side','Abstellkammer · Seitenwand','ns','storageLeft',{fullHeight:true}),
  ]
  const opening=(id,name,wall,type,at,width,height,sill=0,extras={}) =>
    ({id,name,wall,type,at,width,height,sill,motion:'fixed',side:1,hinge:'left',source:'estimate',...extras})
  const openings = [
    opening('entry','Wohnungseingang','hall-south','door',825,900,2050),
    opening('bedroom-entry','Schlafzimmer · vom Wohnzimmer','bedroom-door','door',725,850,2050),
    opening('bath-door','Badtür','hall-bath','door',1400,750,2050),
    opening('living-window-1','Erker · schräger Glasflügel Nord','bay-north','door',537,750,2060,145,{glazed:true,motion:'hinged',side:-1,guardHeight:960}),
    opening('living-window-2','Erker · mittlerer Glasflügel','bay-center','door',620,940,2060,145,{glazed:true,motion:'hinged',side:-1,guardHeight:960}),
    opening('living-window-3','Erker · schräger Glasflügel Süd','bay-south','door',537,750,2060,145,{glazed:true,motion:'hinged',side:-1,hinge:'right',guardHeight:960}),
    opening('street-door','Kleine Tür · Straßenbalkon','street-return','door',525,730,2040,145),
    opening('court-door','Doppelglastür · Innenhof','kitchen-east','door',2750,1510,2150,0,{glazed:true,leaves:2}),
    opening('kitchen-window','Küche · links vom Balkon (Außenansicht)','kitchen-east','window',4270,840,970,1150),
  ]
  const roof = {
    base:600,rx:.9,rz:0,level:2650,room:'bedroom',source:'estimate',
    note:'Kniestock, Neigung und fertige Deckenhöhe sind Platzhalter. Lage zur Straße aus der Nutzerskizze.',
    zones:[{room:'bath',base:8780,rx:-.88,rz:0}],
  }
  const roofWindows = [
    {id:'roof-window-1',name:'Dachfenster 1',x:800,z:6250,width:650,depth:1000,source:'estimate'},
    {id:'roof-window-2',name:'Dachfenster 2',x:800,z:8100,width:650,depth:1000,source:'estimate'},
    {id:'bath-window',name:'Bad · Dachfenster zum Innenhof',room:'bath',x:7840,z:7675,width:650,depth:900,source:'estimate'},
  ]
  const element=(id,name,type,x,z,width,depth,height,note,bottom=0,rotation=0)=>
    ({id,name,type,x,z,width,depth,height,bottom,rotation,visible:true,source:'estimate',note})
  const kitchenNote='Weiße Einbauküche. Lage und Maße zur Orientierung modelliert.'
  const elements = [
    {...element('column','Pfeiler · Übergang zur Küche','column',6530,3430,210,210,2650,'Weißer Pfeiler. Lage und Querschnitt sind vorläufig.'),color:'#f8f7f2'},
    element('radiator','Heizkörper · Schlafzimmer','radiator',240,8500,140,600,480,'Neben der niedrigen Kommode, nach Foto 3. Maße und Position vorläufig.',90),
    {...element('living-step','Stufe am Erker und Balkonaustritt','step',-977,2970,1684,3380,145,'Ein zusammenhängender, schmaler erhöhter Streifen. Verlauf und Höhe sind geschätzt.'),
      outline:[[-970,1280],[-1819,1900],[-1819,3030],[-970,3660],[-970,4660],[-135,4660],[-135,4170],[-470,4170],[-470,1280]].map(([x,z])=>[(x+977)/1684,(z-2970)/3380])},
    element('kitchen-return','Einbauküche · Rücklauf','counter',5910,5040,1020,570,900,kitchenNote,0,-90),
    element('kitchen-sink','Einbauküche · Spüle','sink',6705,5540,1020,570,900,kitchenNote,0,180),
    element('kitchen-stove','Einbauküche · Gasherd','stove',7755,5540,1080,570,900,kitchenNote,0,180),
    element('kitchen-fridge','Kühlschrank rechts','fridge',8150,4680,650,650,1800,kitchenNote,0,90),
    element('bath-tub','Badewanne an der Küchenwand','bathtub',7635,6380,1700,760,575,'An der Wand zur Küche, bis nahe an die Außenwand. Maße und Armatur sind vorläufig.'),
    element('bath-toilet','WC links hinter der Tür','toilet',5930,6680,400,700,790,'Links direkt nach dem Eintreten. Maße und Bauform sind geschätzt.',0,-90),
    element('bath-basin','Waschbecken · Vorschlag','basin',6360,9090,650,480,880,'Vorschlag. Die tatsächliche Position und Bauform sind noch offen.',0,180),
    element('coffee-table','Kleiner Tisch mit Kaffeemaschine','coffee',7860,1630,850,520,770,'Kaffeetisch am Küchenfenster, Größe und Standort vorläufig.'),
  ]
  const catalog = [
    assetRecord({id:'sofa',name:'Couch',kind:'sofa',color:'#d1c8b6',sizes:[2050,850,800],status:'estimate',source:'Fotos 1 und 2',detail:'Vorläufige Abmessungen und Lage.'}),
    assetRecord({id:'dresser',name:'Niedrige Kommode',kind:'lowboard',color:'#b38a64',sizes:[1300,430,580],status:'estimate',source:'Foto 3',detail:'Vorläufige Abmessungen und Lage.'}),
    assetRecord({id:'bed',name:'Bett',kind:'bed',color:'#c4aa8a',sizes:[1500,2000,700],status:'estimate',source:'Foto 3',detail:'Vorläufiges Modell und angenäherte Lage.'}),
    rimforsa(),
  ]
  const items = [
    {id:'sofa1',asset:'sofa',x:2250,z:3675,rotation:180},
    {id:'dresser1',asset:'dresser',x:400,z:7425,rotation:-90},
    {id:'bed1',asset:'bed',x:2300,z:7625,rotation:180},
  ]
  return updateAfterVisit({
    format:'first-floor-studio',version:1,name:'Dachgeschoss · Schöneberg',origin:'schematic',
    points,walls,rooms,openings,roof,roofWindows,elements,assets:catalog,
    balconies:[
      {id:'street',name:'Straßenbalkon',polygon:[[0,4750],[0,7950],[-1100,7950],[-1100,4750]],source:'estimate',openEdges:[0,3],railing:'masonry',railingHeight:940},
      {id:'court',name:'Innenhofbalkon',polygon:[[8600,690],[8600,4950],[10000,4950],[10000,690]],source:'estimate',railing:'ornate',railingHeight:1130},
    ],
    layouts:[{id:'baseline',name:'Bestand',items},{id:'option-a',name:'Variante A',items:structuredClone(items)}],
    active:'baseline',
    geometryNote:'Nach Fotos und deiner Erinnerung. Modellmaße, Fensterlagen, Nischen und Türanschläge sind vorläufig. Links ist die Abendseite, rechts die Morgenseite. Winkel, Geländer und Stufe sind vorläufig. Die Wandnischen lassen sich mit den nächsten Fotos präzisieren. Geschätzte Wohnfläche 72–73 m².',
  })
}

export function carryOverFurniture(previous, current) {
  const assets=previous.assets.filter(asset=>asset.id!=='metal-shelf')
  const assetIds=new Set(assets.map(asset=>asset.id))
  const layouts=previous.layouts.map(layout=>({...layout,items:layout.items.filter(item=>assetIds.has(item.asset))}))
  return validateProject({...current,assets,layouts,active:previous.active})
}


export function updateBathroom(previous,current) {
  const project=structuredClone(previous)
  const room=project.rooms.find(r=>r.id==='bath')
  if(!room)return project
  const from=bounds(roomPoly(current,current.rooms.find(r=>r.id==='bath'))), to=bounds(roomPoly(project,room))
  const sx=(to.right-to.left)/(from.right-from.left), sz=(to.back-to.front)/(from.back-from.front)
  const move=object=>({...object,x:to.left+(object.x-from.left)*sx,z:to.front+(object.z-from.front)*sz})
  const profile=current.roof.zones[0]
  const rx=profile.rx/sx,base=profile.base+profile.rx*from.left-rx*to.left
  project.roof.zones=[...(project.roof.zones??[]).filter(zone=>zone.room!=='bath'),{...profile,rx,base}]
  project.walls.filter(w=>['bath-east','bath-south'].includes(w.id)).forEach(w=>w.roofRoom='bath')
  project.openings=project.openings.filter(o=>o.id!=='bath-window')
  project.roofWindows=[...(project.roofWindows??[]).filter(w=>w.id!=='bath-window'),...current.roofWindows.filter(w=>w.room==='bath').map(w=>({...move(w),width:w.width*sx,depth:w.depth*sz}))]
  project.elements??=[]
  for(const fixture of current.elements.filter(e=>['bathtub','toilet','basin'].includes(e.type))){
    if(!project.elements.some(e=>e.id===fixture.id))project.elements.push(move(fixture))
  }
  const column=project.elements.find(e=>e.id==='column')
  if(column)column.color=current.elements.find(e=>e.id==='column').color
  return validateProject(project)
}
