import * as T from '../vendor/three.module.min.js'
import {lightFor, plantFor, properties} from './inventory.mjs'
import {sizes} from './model.mjs'
import {photoUv} from './photo-texture.mjs'
import {beveledBox} from './photo-render.mjs'

const mm=n=>n/1000
const standard=(color,props={})=>new T.MeshStandardMaterial({color,roughness:.82,...props})
const textures=new Map(), photoTextures=new Map()
let fineWeave
function textureFor(kind){
  if(kind==='smooth')return null
  if(textures.has(kind))return textures.get(kind)
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=96
  const g=canvas.getContext('2d'), pixels=g.createImageData(96,96)
  for(let i=0;i<96*96;i++){
    const x=i%96,y=Math.floor(i/96), noise=(Math.sin(i*132.33)*43758.5453)%1
    let v=kind==='fabric'?224+(x%4===0||y%4===0?-19:10):
      kind==='wood'?226+14*Math.sin(y*.62+Math.sin(x*.08)*.4)+7*Math.sin(y*2.3):
      kind==='brushed'?224+13*Math.sin(y*4.024):221+15*noise
    v+=noise*11
    pixels.data.set([v,v,v,255],i*4)
  }
  g.putImageData(pixels,0,0)
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace
  textures.set(kind,texture)
  return texture
}
export function furnitureFinish(asset,{photo=false}={}){
  const p=properties(asset)
  let map=textureFor(p.texture)
  if(photo&&p.texture==='fabric'){
    if(!fineWeave){
      fineWeave=map.clone();fineWeave.wrapS=fineWeave.wrapT=T.RepeatWrapping
      fineWeave.repeat.set(10,10);fineWeave.anisotropy=4;fineWeave.needsUpdate=true
    }
    map=fineWeave
  }
  return standard(asset.color,{roughness:p.roughness,metalness:p.metalness,opacity:p.opacity,
    transparent:p.opacity<1,depthWrite:p.opacity>=1,map,
    ...(photo&&map?{bumpMap:map,bumpScale:p.texture==='brushed'?.001:p.texture==='fabric'?.0004:.002}:{}),
  })
}

function pictureTexture(url,ready){
  if(!/^data:image\/(jpeg|png|webp);base64,[\w+/=]+$/.test(url))return null
  if(!photoTextures.has(url)){
    const entry={texture:null,handlers:new Set()}
    photoTextures.set(url,entry)
    entry.texture=new T.TextureLoader().load(url,()=>{
      for(const fn of entry.handlers)fn?.()
      entry.handlers.clear();entry.loaded=true
    },undefined,()=>{entry.handlers.clear();entry.loaded=true})
    entry.texture.colorSpace=T.SRGBColorSpace
    entry.texture.anisotropy=8
  }
  const entry=photoTextures.get(url)
  if(!entry.loaded)entry.handlers.add(ready)
  return entry.texture
}
function photoSurface(asset,width,height){
  const subdivision=asset.photoQuad?32:1
  const plane=new T.PlaneGeometry(mm(width),mm(height),subdivision,subdivision)
  if(!asset.photoQuad)return plane
  const uv=plane.attributes.uv
  for(let i=0;i<uv.count;i++){
    const [x,y]=photoUv(asset.photoQuad,uv.getX(i),1-uv.getY(i),asset.photoRotate)
    uv.setXY(i,x,1-y)
  }
  return plane
}
export function detailFurniture(asset,{opened=0,detail=1,ready,photo=false}={}){
  const [w,d,h]=sizes(asset), root=new T.Group(), p=properties(asset)
  const body=furnitureFinish(asset,{photo}), black=standard('#30332f',{roughness:photo?.52:.82})
  const steel=standard('#b5b7b5',{metalness:photo?.72:.55,roughness:photo?.27:.34,
    ...(photo?{roughnessMap:textureFor('brushed'),bumpMap:textureFor('brushed'),bumpScale:.00065}:{})})
  const cream=standard('#eee6d3'), pale=standard('#c5ab87'), charcoal=standard('#50483c')
  const seg=photo?28:detail===1?16:8
  const mesh=(g,mat,x=0,y=0,z=0,parent=root)=>{
    const m=new T.Mesh(g,mat);m.position.set(mm(x),mm(y),mm(z));m.castShadow=m.receiveShadow=true;parent.add(m);return m
  }
  const box=(x,y,z,a,b,c,mat=body,parent=root)=>{
    const bevel=asset.kind==='espresso'?2:asset.kind==='bench'?3:asset.kind==='mattress'?24:2
    const geometry=photo?beveledBox(mm(a),mm(b),mm(c),mm(bevel)):new T.BoxGeometry(mm(a),mm(b),mm(c))
    return mesh(geometry,mat,x,y,z,parent)
  }
  const disk=(x,y,z,r,lower,height,mat=body,parent=root,segments=seg)=>mesh(new T.CylinderGeometry(mm(r),mm(lower),mm(height),segments),mat,x,y,z,parent)
  const round=(x,y,z,a,b,c,mat=body,parent=root)=>{
    const m=mesh(new T.SphereGeometry(1,seg,Math.max(5,seg/2)),mat,x,y,z,parent)
    m.scale.set(mm(a),mm(b),mm(c));return m
  }
  const bar=(from,to,r,mat=black,parent=root)=>{
    const start=new T.Vector3(...from.map(mm)),end=new T.Vector3(...to.map(mm)), delta=end.clone().sub(start)
    const m=mesh(new T.CylinderGeometry(mm(r),mm(r),delta.length(),photo?14:6),mat,0,0,0,parent)
    m.position.copy(start.addScaledVector(delta,.5));m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());return m
  }
  const legs=(height,axisW=.40,axisD=.38,thickness=36,mat=body)=>{
    for(const x of [-w*axisW,w*axisW])for(const z of [-d*axisD,d*axisD])box(x,height/2,z,thickness,height,thickness,mat)
  }
  function repeat(geometry,mat,positions){
    const m=new T.InstancedMesh(geometry,mat,positions.length)
    const dummy=new T.Object3D()
    for(const [i,[x,y,z]] of positions.entries()){
      dummy.position.set(mm(x),mm(y),mm(z));dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix)
    }
    m.castShadow=m.receiveShadow=true;root.add(m)
  }
  if(asset.kind==='desk'){
    const top=Math.min(h*.09,32)
    box(0,h-top/2,0,w,top,d)
    for(const x of [-w*.38,w*.38]){
      for(const z of [-d*.38,d*.38])bar([x,11,z],[x,h-top,z],13)
      for(const y of [25,h-top-17])bar([x,y,-d*.40],[x,y,d*.40],13)
    }
    bar([-w*.38,h*.19,-6],[w*.38,h*.91,-6],10)
    bar([-w*.38,h*.91,6],[w*.38,h*.19,6],10)
  }else if(['office','chair'].includes(asset.kind)){
    const office=asset.kind==='office', seat=h*(office?.43:.51)
    if(office){
      const size=Math.min(w,d)
      disk(0,seat*.54,0,size*.036,size*.046,seat*.83,steel)
      for(let i=0;i<5;i++){
        const a=i*2*Math.PI/5,x=Math.cos(a)*w*.43,z=Math.sin(a)*d*.43
        bar([0,70,0],[x,37,z],size*.024)
        round(x,24,z,size*.035,24,size*.035,black)
      }
    }else legs(seat,.4,.38,Math.min(w,d)*.08)
    box(0,seat,0,w*.82,h*.065,d*.79)
    for(const side of [-1,1]){
      bar([side*w*.34,seat,-d*.30],[side*w*.34,h*.96,-d*.44],w*.029,office?black:body)
      if(office){bar([side*w*.42,seat,0],[side*w*.44,h*.60,0],w*.027);box(side*w*.44,h*.60,d*.015,w*.09,h*.035,d*.42,black)}
    }
    if(office)round(0,h*.77,-d*.37,w*.37,h*.23,d*.071).rotation.x=-.10
    else box(0,h*.88,-d*.39,w*.78,h*.22,d*.085)
  }else if(asset.kind==='table'||asset.kind==='counter'){
    const top=Math.min(h*.14,47)
    if(asset.kind==='table')legs(h-top,.39,.39,Math.min(w,d)*.083)
    else box(0,(h-top)/2,0,w*.96,h-top,d*.91)
    box(0,h-top/2,0,w,top,d)
  }else if(['bench','cabinet','lowboard','shelf'].includes(asset.kind)){
    const bench=asset.kind==='bench', shelf=asset.kind==='shelf'
    const door=p.components.find(c=>c.type==='door'), drawer=p.components.find(c=>c.type==='drawer')
    if(bench||shelf){
      const frame=photo?steel:standard('#919a9a',{metalness:.60,roughness:.45})
      legs(h-(bench?40:0),.474,.447,Math.min(w,d)*.054,frame)
      const levels=bench?[.24]:[.115,.326,.538,.75,.969]
      for(const y of levels)box(0,h*y-9,0,w*.935,18,d*.93,frame)
      if(bench){
        box(0,h-20,0,w,40,d)
        for(const side of [-1,1]){
          const z=d*.18+opened*(drawer?.reach??0)
          box(side*w*.232,h*.79,z,w*.43,h*.123,d*.61,frame)
          box(side*w*.232,h*.79,z+d*.307,w*.195,14,26,black)
        }
        box(0,h*.46,-d*.43,w*.86,19,38,frame)
      }
    }else{
      legs(h*.095,.40,.37,Math.min(w,d)*.07,black)
      box(0,h*.55,-d*.05,w,h*.89,d*.88)
      for(const side of [-1,1]){
        const hinge=new T.Group();root.add(hinge);hinge.position.set(mm(side*w*.49),0,mm(d*.474))
        hinge.rotation.y=side*(door?opened:0)*Math.PI/2
        box(-side*w*.24,h*.55,0,w*.48,h*.873,d*.052,body,hinge)
        box(-side*w*.406,h*.62,d*.039,Math.max(11,w*.018),h*.073,d*.05,black,hinge)
      }
    }
  }else if(asset.kind==='bedframe'){
    const board=Math.min(42,w*.08), lower=h*.20
    legs(lower,.45,.42,board,pale)
    for(const x of [-w/2+board/2,w/2-board/2])box(x,h*.29,0,board,h*.22,d)
    box(0,h*.58,-d/2+board/2,w,h*.84,board)
    box(0,h*.27,d/2-board/2,w,h*.21,board)
    for(const x of [-w*.418,w*.418])box(x,h*.325,d*.035,w*.085,h*.043,d*.90,pale)
  }else if(asset.kind==='slats'){
    for(const x of [-w*.47,w*.47])box(x,h*.21,0,w*.06,h*.42,d)
    repeat(new T.BoxGeometry(mm(w*.94),mm(h*.42),mm(d*.029)),pale,
      Array.from({length:18},(_,i)=>[0,h*.78,d*((i+.5)/18-.5)]))
  }else if(asset.kind==='mattress'){
    box(0,h*.5,0,w,h*.90,d,body);box(0,h*.87,0,w*.995,h*.25,d*.994,cream)
    box(0,h*.25,0,w*.998,h*.024,d*.998,charcoal)
  }else if(asset.kind==='espresso'){
    box(0,h*.045,0,w*.99,h*.09,d*.99,black)
    box(0,h*.11,d*.21,w*.97,h*.095,d*.573,steel)
    box(0,h*.455,-d*.30,w,h*.785,d*.40)
    box(0,h*.695,-d*.02,w,h*.292,d*.94)
    box(0,h*.646,d*.448,w*.965,h*.133,d*.06,steel)
    const face=(x,y,r,mat)=>disk(x,y,d*.485,r,r,5,mat).rotateX(Math.PI/2)
    face(0,h*.66,w*.105,black);face(0,h*.66,w*.085,cream)
    bar([0,h*.66,d*.494],[w*.046,h*.698,d*.494],1.6,black)
    for(const x of [-.40,-.27,.24,.35,.44])face(x*w,h*.665,w*.024,black)
    disk(-w*.27,h*.916,-d*.17,w*.196,w*.125,h*.151,standard('#3a403b',{transparent:true,opacity:.76,roughness:.3}))
    disk(-w*.27,h*.992,-d*.17,w*.202,w*.202,h*.016,black)
    if(photo){
      const bean=standard('#553424',{roughness:.66})
      const geometry=new T.SphereGeometry(1,8,5)
      geometry.scale(mm(w*.017),mm(h*.009),mm(w*.011))
      repeat(geometry,bean,Array.from({length:36},(_,i)=>{
        const angle=i*2.39996,r=w*.139*Math.sqrt((i+.5)/36)
        return [-w*.27+Math.cos(angle)*r,h*(.875+(i%4)*.011),-d*.17+Math.sin(angle)*r]
      }))
    }
    disk(w*.024,h*.535,d*.31,w*.104,w*.105,h*.088,steel)
    bar([w*.022,h*.498,d*.33],[w*.24,h*.49,d*.495],w*.025)
    bar([w*.36,h*.60,d*.40],[w*.45,h*.26,d*.455],w*.018,steel)
    for(let i=0;i<8;i++)box(0,h*.163,d*(.012+i*.064),w*.80,2,3,black)
  }else if(asset.kind==='pan'){
    const r=Math.min(w*.499,d*.34), z=d/2-r
    disk(0,h*.20,z,r*.91,r*.76,h*.40)
    const ring=mesh(new T.TorusGeometry(mm(r*.96),mm(h*.13),6,seg),body,0,h*.80,z);ring.rotation.x=-Math.PI/2
    bar([0,h*.64,z-r*.80],[0,h*.87,-d*.49],Math.min(w*.052,h*.13))
  }else if(asset.kind==='utensils'||asset.kind==='knife'){
    if(asset.kind==='knife')box(0,h*.32,0,w,h*.64,d)
    else disk(0,h*.22,0,w*.47,w*.41,h*.44)
    for(let i=0;i<5;i++){
      const x=w*(i/5-.41),z=d*(i%2?.23:-.14)
      bar([x,h*.33,z],[x*1.12,h*(.79+i*.04),z*.79],w*.035,i%2?steel:black)
      if(asset.kind==='utensils')round(x*1.12,h*(.80+i*.04),z*.79,w*.09,h*.065,w*.043,pale)
    }
  }else if(asset.kind==='rug'){
    box(0,h*.47,0,w,h*.94,d)
    const map=p.photoTexture&&asset.image?pictureTexture(asset.image,ready):null
    if(map)mesh(photoSurface(asset,w,d),standard('#ffffff',{map,roughness:.96,
      ...(photo&&body.bumpMap?{bumpMap:body.bumpMap,bumpScale:body.bumpScale}:{})}),0,h,0).rotation.x=-Math.PI/2
    else{
      const trim=body.clone();trim.color.multiplyScalar(.70)
      for(const sign of [-1,1]){
        box(sign*w*.475,h*.96,0,w*.021,h*.08,d*.955,trim)
        box(0,h*.96,sign*d*.475,w*.955,h*.08,d*.021,trim)
      }
    }
  }else if(asset.kind==='curtain'){
    const cloth=new T.PlaneGeometry(mm(w),mm(h-22),72,14)
    const vertices=cloth.attributes.position
    for(let i=0;i<vertices.count;i++){
      const u=vertices.getX(i)/mm(w),v=vertices.getY(i)/mm(h)
      const fold=Math.sin(u*Math.PI*22)*(0.7-v*.3)+.19*Math.sin(u*Math.PI*8+v*1.1)
      vertices.setZ(i,mm(d)*.46*fold)
    }
    cloth.computeVertexNormals()
    body.side=T.DoubleSide
    mesh(cloth,body,0,(h-22)/2,0).castShadow=false
    box(0,h-11,0,w,22,32,cream)
  }else if(asset.kind==='canvas'){
    box(0,h*.5,0,w,h,d)
    const map=p.photoTexture&&asset.image?pictureTexture(asset.image,ready):null
    if(map)mesh(photoSurface(asset,w,h),standard('#ffffff',{map,roughness:.90}),0,h*.5,d*.501)
    else{
      const palette=['#b87655','#dac5a3','#687c72','#e2a374','#353f43']
      for(let i=0;i<5;i++){
        const shape=round(w*(i*.16-.35),h*(.39+i%3*.15),d*.501,w*(.22-i*.021),h*(.30-i*.018),.7,standard(palette[i]))
        shape.rotation.z=i*.19-.6
      }
    }
  }else if(asset.kind==='keyboard'){
    box(0,h*.38,0,w,h*.74,d)
    const count=52,key=w*.966/count
    repeat(new T.BoxGeometry(mm(key*.94),mm(h*.13),mm(d*.46)),cream,
      Array.from({length:count},(_,i)=>[-w*.483+(i+.5)*key,h*.79,d*.245]))
    repeat(new T.BoxGeometry(mm(key*.56),mm(h*.15),mm(d*.27)),black,
      Array.from({length:count-1},(_,i)=>i).filter(i=>![2,6].includes(i%7)).map(i=>[-w*.483+(i+1)*key,h*.905,d*.16]))
    box(0,h*.78,-d*.28,w*.13,h*.08,d*.19,standard('#648383'))
    for(const x of [-.32,-.18,.17,.30])disk(w*x,h*.83,-d*.28,h*.058,h*.058,h*.09,black)
  }else if(asset.kind==='bag'){
    round(0,h*.45,0,w*.49,h*.45,d*.49)
    disk(0,h*.84,0,w*.27,w*.44,h*.17)
    const cord=mesh(new T.TorusGeometry(mm(w*.275),mm(w*.014),5,seg),charcoal,0,h*.925,0)
    cord.rotation.x=Math.PI/2
  }else if(asset.kind==='lamp'){
    const l=lightFor(asset), r=Math.min(w,d)*.5, extent=Math.min(w,d,h)
    const shade=standard(asset.color,{roughness:.53,side:T.DoubleSide})
    const diffuser=standard('#f3e5be')
    diffuser.userData.lampDiffuser=true
    const sx=l.x*w,sy=l.y*h,sz=l.z*d
    if(l.type==='softbox'){
      const spread=Math.min(w,d)*.33
      for(const angle of [0,2*Math.PI/3,4*Math.PI/3]){
        bar([0,h*.22,0],[Math.cos(angle)*spread,h*.021,Math.sin(angle)*spread],11,black)
      }
      bar([0,h*.035,0],[0,sy,0],11,black)
      const head=new T.Group()
      root.add(head);head.position.set(mm(sx),mm(sy),mm(sz))
      head.rotation.x=(l.pitch-90)*Math.PI/180
      const hood=new T.CylinderGeometry(mm(w*.47),mm(w*.15),mm(d*.32),8,1,false)
      hood.rotateX(Math.PI/2)
      mesh(hood,shade,0,0,-d*.17,head)
      const face=new T.CircleGeometry(mm(w*.455),8)
      mesh(face,diffuser,0,0,0,head)
    }else if(l.type==='floor'||l.type==='table'){
      disk(0,h*.022,0,r*.92,r*.98,h*.044)
      bar([0,h*.04,0],[0,sy+h*.05,0],extent*.031,black)
      disk(0,h*.90,0,r*.58,r*.94,h*.20,shade)
      disk(sx,h*.803,sz,r*.82,r*.82,4,diffuser)
    }else if(l.type==='clamp'){
      box(0,h*.045,0,w*.36,h*.09,d*.20,black)
      bar([0,0,0],[0,h*.53,-d*.40],extent*.035)
      bar([0,h*.53,-d*.40],[sx,sy,sz],extent*.035)
      disk(sx,sy,sz,r*.56,r*.99,h*.23,shade).rotation.x=-.36
      round(sx,sy-h*.08,sz,r*.69,h*.04,r*.69,diffuser)
    }else if(l.type==='pendant'){
      disk(0,h*.97,0,r*.24,r*.26,h*.06)
      bar([0,h*.97,0],[0,h*.23,0],extent*.019)
      disk(0,h*.17,0,r*.43,r*.98,h*.34,shade)
      disk(0,h*.022,0,r*.88,r*.88,4,diffuser)
    }else if(l.type==='ceiling'){
      disk(0,h*.69,0,r,r*.90,h*.62,shade)
      round(0,h*.36,0,r*.91,h*.36,r*.91,diffuser)
    }else if(l.type==='wall'){
      box(0,h*.51,-d*.43,w*.47,h*.75,d*.14)
      bar([0,h*.46,-d*.39],[0,h*.53,d*.22],extent*.035)
      disk(0,h*.57,d*.18,r*.66,r*.88,h*.57,shade)
      disk(0,h*.846,d*.18,r*.62,r*.62,4,diffuser)
    }else{
      box(0,h*.37,0,w,h*.73,d)
      box(0,h*.857,0,w*.95,h*.225,d*.63,diffuser)
    }
  }else if(asset.kind==='plant'){
    const v=plantFor(asset), isHanging=['pothos','hanging'].includes(v.species)
    const potH=h*v.potHeight/100,pw=w*v.potWidth/100,pd=d*v.potWidth/100
    const potMat=standard(v.potColor,{roughness:/glas|keramik/i.test(v.potMaterial)?.48:.88})
    const hangingGap=v.species==='hanging'?h*.21:0
    const bottom=isHanging?h-potH-hangingGap:0, top=bottom+potH, canopy=isHanging?bottom:h-top
    if(hangingGap)for(let i=0;i<3;i++){
      const a=i*2*Math.PI/3
      bar([Math.sin(a)*pw*.37,top,Math.cos(a)*pd*.37],[0,h,0],2.8,charcoal)
    }
    if(v.potShape==='square'){
      box(0,bottom+potH*.5,0,pw,potH,pd,potMat);box(0,top-1,0,pw*.91,3,pd*.91,charcoal)
    }else{
      const m=disk(0,bottom+potH*.5,0,pw*.5,pw*.375,potH,potMat);m.scale.z=pd/pw
      const earth=disk(0,top-.7,0,pw*.462,pw*.462,3,charcoal);earth.scale.z=pd/pw
    }
    const leaf=standard(v.leafColor,{side:T.DoubleSide,roughness:.65}), accent=leaf.clone();accent.color.multiplyScalar(1.24)
    const stem=standard('#48613a'), count=Math.max(3,Math.round((detail?13:8)*v.density/70)), scale=v.leafScale/100
    function blade(x,y,z,length,width,a,pitch,mat=leaf,shape='oval'){
      if(v.leafForm&&v.leafForm!=='natural')shape=v.leafForm
      const outline=new T.Shape();outline.moveTo(0,0)
      if(shape==='monstera'){
        outline.bezierCurveTo(-.31,.01,-.63,.22,-.47,.48)
        outline.lineTo(-.23,.47);outline.lineTo(-.48,.56);outline.lineTo(-.37,.72);outline.lineTo(-.17,.65)
        outline.lineTo(-.31,.79);outline.lineTo(0,1);outline.lineTo(.31,.79);outline.lineTo(.17,.65)
        outline.lineTo(.37,.72);outline.lineTo(.48,.56);outline.lineTo(.23,.47);outline.lineTo(.47,.48)
        outline.bezierCurveTo(.63,.22,.31,.01,0,0)
        const hole=new T.Path();hole.absellipse(.16,.35,.071,.11,-.3,Math.PI*2-.3,true,.35);outline.holes.push(hole)
      }else if(shape==='heart'){
        outline.bezierCurveTo(-.64,-.19,-.69,.30,0,1);outline.bezierCurveTo(.69,.30,.64,-.19,0,0)
      }else{
        const spread=shape==='lance'?.33:.64
        outline.bezierCurveTo(-spread,.29,-spread*.81,.68,0,1);outline.bezierCurveTo(spread*.81,.68,spread,.29,0,0)
      }
      const geom=new T.ShapeGeometry(outline,detail?8:4)
      const points=geom.attributes.position
      for(let i=0;i<points.count;i++)points.setZ(i,Math.sin(points.getY(i)*Math.PI)*(.18-Math.abs(points.getX(i))*.25))
      geom.computeVertexNormals()
      const group=new T.Group();root.add(group);group.position.set(mm(x),mm(y),mm(z));group.rotation.y=a
      const m=mesh(geom,mat,0,0,0,group);m.scale.set(mm(width*scale),mm(length*scale),mm(width*scale));m.rotation.x=pitch
    }
    if(v.species==='cactus'){
      const ribs=(x,y,z,r,len)=>{
        const main=disk(x,y+len*.5,z,r,r*.90,len,leaf,root,8);main.rotation.y=.4
        round(x,y+len,z,r,r*.35,r,leaf)
        for(let i=0;i<7;i++){const a=i*.898;bar([x+Math.cos(a)*r*.88,y+len*.12,z+Math.sin(a)*r*.88],[x+Math.cos(a)*r*.95,y+len*.93,z+Math.sin(a)*r*.95],r*.123,accent)}
      }
      const r=Math.min(w,d)*.16*scale;ribs(0,top,0,r,canopy*.83)
      for(let i=0;i<Math.max(2,Math.round(count*.37));i++){
        const a=i*2.399,x=Math.cos(a)*w*.29,z=Math.sin(a)*d*.29,y=top+canopy*(.24+i%3*.085)
        bar([0,y,0],[x,y+canopy*.10,z],r*.42,leaf);ribs(x,y+canopy*.10,z,r*.49,canopy*(.18+i%2*.10))
      }
    }else if(v.species==='succulent'){
      for(let i=0;i<count*2;i++){
        const a=i*2.399, radius=canopy*(.08+(i%6)*.06)
        round(Math.cos(a)*radius,top+canopy*(.23+i%6*.042),Math.sin(a)*radius,
          w*.13*scale,canopy*(.16+i%3*.065)*scale,d*.13*scale,i%3?leaf:accent).rotation.set(Math.sin(a)*.64,0,-Math.cos(a)*.64)
      }
    }else if(isHanging){
      const grassy=v.species==='hanging'
      for(let i=0;i<count;i++){
        const a=i*2.399,x=Math.cos(a),z=Math.sin(a),length=canopy*(.51+i%5*.107)
        let previous=[x*pw*.29,top-5,z*pd*.29]
        for(let j=1;j<=5;j++){
          const t=j/5,next=[x*w*(.21+Math.sin(t*2.7)*.22),top-length*t-potH*.8*t,z*d*(.21+Math.sin(t*2.7)*.22)]
          bar(previous,next,grassy?2.4:2.7,stem);previous=next
          if(!grassy||j===3)blade(...next,canopy*(grassy?.50:.22),w*(grassy?.08:.26),a+j*.65,2.26,j%2?leaf:accent,grassy?'oval':'heart')
        }
      }
    }else{
      const type=v.species
      if(type==='ficus')bar([0,top,0],[w*.10,h*.88,0],Math.max(5,w*.019),charcoal)
      for(let i=0;i<count;i++){
        const a=i*2.399,t=i/Math.max(1,count-1), radius=type==='snake'?.13:type==='ficus'?.27:.40
        const spread={upright:.65,spread:1.16,trailing:1.08}[v.growth]??1
        const x=Math.cos(a)*w*radius*(.58+t*.42)*spread,z=Math.sin(a)*d*radius*(.58+t*.42)*spread
        const y=top+canopy*(type==='snake'?.014:.22+(i%5)*.103)
        if(type!=='snake')bar([type==='ficus'?w*.05:0,type==='ficus'?y-canopy*.10:top,0],[x,y,z],Math.max(2.5,w*.006),stem)
        const length=canopy*(type==='snake'?.52+i%4*.14:type==='strelitzia'?.46:type==='ficus'?.23:.36)
        const pitch=type==='snake'?.14+i%3*.07:type==='strelitzia'?.36:type==='ficus'?1.24:.95
        const growthPitch={upright:.55,spread:1.3,trailing:1.9}[v.growth]??pitch
        blade(x,y,z,length,w*(type==='snake'?.25:type==='strelitzia'?.35:type==='ficus'?.32:.48),
          Math.PI/2-a,growthPitch,i%4?leaf:accent,type==='monstera'?'monstera':type==='snake'?'lance':'oval')
      }
    }
    const bounds=new T.Box3().setFromObject(root), extent=bounds.getSize(new T.Vector3()), centered=bounds.getCenter(new T.Vector3())
    const content=new T.Group();content.add(root)
    if(extent.x>mm(w)){content.scale.x=mm(w)/extent.x;content.position.x=-centered.x*content.scale.x}
    if(extent.z>mm(d)){content.scale.z=mm(d)/extent.z;content.position.z=-centered.z*content.scale.z}
    if(extent.y>mm(h))content.scale.y=mm(h)/extent.y
    content.position.y=-Math.min(0,bounds.min.y)*content.scale.y
    return content
  }else return null
  return root
}
