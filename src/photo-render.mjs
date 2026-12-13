import * as T from '../vendor/three.module.min.js'
import colorURL from './assets/wood-floor/wood_floor_diff_1k.jpg'
import normalURL from './assets/wood-floor/wood_floor_nor_gl_1k.jpg'
import roughnessURL from './assets/wood-floor/wood_floor_rough_1k.jpg'

function canvasOf(width,height=width){
  const canvas=document.createElement('canvas')
  canvas.width=width;canvas.height=height
  return [canvas,canvas.getContext('2d')]
}

// Poly Haven, Wood Floor by Dimitrios Savva (CC0). All three maps use
// the same metre-based coordinates across rooms, openings and landings.
let materials
export function interiorTextures(ready){
  if(materials)return materials
  const [wall,p]=canvasOf(128)
  let seed=238
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const wrap=texture=>{texture.wrapS=texture.wrapT=T.RepeatWrapping;return texture}
  const loader=new T.TextureLoader()
  const oak=(url,srgb=false)=>{
    const texture=wrap(loader.load(url,ready))
    if(srgb)texture.colorSpace=T.SRGBColorSpace
    texture.rotation=Math.PI/2
    texture.repeat.set(1/1.7,1/1.7)
    texture.anisotropy=8
    return texture
  }
  const maple=oak(colorURL,true),woodNormal=oak(normalURL),woodRoughness=oak(roughnessURL)
  const plaster=p.createImageData(128,128)
  for(let i=0;i<plaster.data.length;i+=4){
    const v=177+random()*63
    plaster.data.set([v,v,v,255],i)
  }
  p.putImageData(plaster,0,0)
  const wallBump=wrap(new T.CanvasTexture(wall))
  wallBump.repeat.set(14,14)
  const [stoneSheet,s]=canvasOf(512)
  s.fillStyle='#efece6';s.fillRect(0,0,512,512)
  for(let i=0;i<14000;i++){
    s.fillStyle=random()>.3?'#9b988e45':'#ffffff98'
    s.beginPath();s.arc(random()*512,random()*512,random()*1.7,0,Math.PI*2);s.fill()
  }
  const stone=wrap(new T.CanvasTexture(stoneSheet))
  const [tiles,t]=canvasOf(512)
  t.drawImage(stoneSheet,0,0)
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    t.fillStyle='rgba(255,255,255,'+(.35+random()*.62)+')'
    t.fillRect(i*128,j*128,128,128)
    t.strokeStyle='#b8b7b0';t.lineWidth=1.6;t.strokeRect(i*128,j*128,128,128)
  }
  const tile=wrap(new T.CanvasTexture(tiles))
  tile.colorSpace=stone.colorSpace=T.SRGBColorSpace
  tile.anisotropy=4
  const oakFinish={map:maple,normalMap:woodNormal,normalScale:new T.Vector2(.47,.47),
    roughnessMap:woodRoughness,roughness:.83,color:new T.Color(1.61,1.66,1.82)}
  materials={oakFinish,wallBump,tile,stone}
  return materials
}

export function makeInteriorEnvironment(renderer){
  const [canvas,g]=canvasOf(512,256)
  const studio=g.createLinearGradient(0,0,0,256)
  studio.addColorStop(0,'#b9cbd9');studio.addColorStop(.36,'#95a0a2')
  studio.addColorStop(.57,'#5c5450');studio.addColorStop(1,'#463b34')
  g.fillStyle=studio;g.fillRect(0,0,512,256)
  const window=g.createLinearGradient(0,63,0,157)
  window.addColorStop(0,'#eef5ff');window.addColorStop(1,'#d1c4b1')
  g.fillStyle=window
  g.fillRect(78,63,84,89);g.fillRect(343,74,45,77)
  g.fillStyle='#8a8e8e';g.fillRect(117,63,4,89);g.fillRect(78,106,84,3)
  const image=new T.CanvasTexture(canvas)
  image.mapping=T.EquirectangularReflectionMapping;image.colorSpace=T.SRGBColorSpace
  const generator=new T.PMREMGenerator(renderer), target=generator.fromEquirectangular(image)
  image.dispose();generator.dispose()
  return target
}

let contactMap
export function contactTexture(){
  if(contactMap)return contactMap
  const [canvas,g]=canvasOf(128)
  const radial=g.createRadialGradient(64,64,4,64,64,64)
  radial.addColorStop(0,'rgba(34,25,21,.55)')
  radial.addColorStop(.48,'rgba(34,25,21,.37)')
  radial.addColorStop(1,'rgba(34,25,21,0)')
  g.fillStyle=radial;g.fillRect(0,0,128,128)
  contactMap=new T.CanvasTexture(canvas)
  contactMap.colorSpace=T.SRGBColorSpace
  return contactMap
}

export function beveledBox(w,h,d,r){
  const bevel=Math.min(r,w*.22,h*.22,d*.22)
  if(bevel<=0)return new T.BoxGeometry(w,h,d)
  const x=w/2-bevel,y=h/2-bevel
  const core=new T.Shape([new T.Vector2(-x,-y),new T.Vector2(x,-y),new T.Vector2(x,y),new T.Vector2(-x,y)])
  const geometry=new T.ExtrudeGeometry(core,{depth:d-2*bevel,bevelEnabled:true,bevelSize:bevel,
    bevelThickness:bevel,bevelSegments:3,steps:1,curveSegments:1})
  geometry.translate(0,0,bevel-d/2)
  const position=geometry.attributes.position, normals=geometry.attributes.normal, uv=geometry.attributes.uv
  for(let i=0;i<position.count;i++){
    const a=position.getX(i)/w+.5,b=position.getY(i)/h+.5,c=position.getZ(i)/d+.5
    if(Math.abs(normals.getY(i))>.66)uv.setXY(i,a,c)
    else if(Math.abs(normals.getX(i))>.66)uv.setXY(i,c,b)
    else uv.setXY(i,a,b)
  }
  geometry.clearGroups()
  return geometry
}
