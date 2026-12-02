import * as T from '../vendor/three.module.min.js'

function canvasOf(width,height=width){
  const canvas=document.createElement('canvas')
  canvas.width=width;canvas.height=height
  return [canvas,canvas.getContext('2d')]
}

let materials
export function interiorTextures(){
  if(materials)return materials
  const [wood,g]=canvasOf(1024),[relief,b]=canvasOf(1024),[wall,p]=canvasOf(128)
  let seed=238
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const wrap=texture=>{texture.wrapS=texture.wrapT=T.RepeatWrapping;return texture}
  const woodImage=g.createImageData(1024,1024),heightImage=b.createImageData(1024,1024)
  const rows=12,size=1024
  for(let row=0;row<rows;row++){
    const cuts=[0,...[1,2,3].map(i=>i*256+(random()-.5)*153),size]
    const boards=cuts.slice(1).map(()=>({tone:(random()-.5)*27,seed:random()*20,knot:random()*size}))
    for(let y=Math.round(row*size/rows);y<Math.round((row+1)*size/rows);y++){
      const v=y-row*size/rows
      let k=0
      for(let x=0;x<size;x++){
        if(x>=cuts[k+1])k++
        const board=boards[k], linear=(x+board.seed*70)%size, distance=x-board.knot
        const curl=Math.exp(-Math.abs(distance)*.009-Math.abs(v-44)*.046)*Math.sin(distance*.047)*9
        const fine=Math.sin((v+curl)*2.18+Math.sin(linear*.011+board.seed)*2.4)*3
        const grain=Math.sin((v+curl)*.24+Math.sin(linear*.004+board.seed)*1.6)*5
        const pore=(random()-.5)*9
        const seam=v<1.6||x-cuts[k]<1.6
        const shade=board.tone+fine+grain+pore-(seam?29:0)
        const index=(y*size+x)*4
        woodImage.data.set([174+shade,137+shade*.94,101+shade*.84,255],index)
        const h=seam?85:168+fine*2+grain+pore
        heightImage.data.set([h,h,h,255],index)
      }
    }
  }
  g.putImageData(woodImage,0,0);b.putImageData(heightImage,0,0)
  const plaster=p.createImageData(128,128)
  for(let i=0;i<plaster.data.length;i+=4){
    const v=177+random()*63
    plaster.data.set([v,v,v,255],i)
  }
  p.putImageData(plaster,0,0)
  const maple=wrap(new T.CanvasTexture(wood)), woodBump=wrap(new T.CanvasTexture(relief)), wallBump=wrap(new T.CanvasTexture(wall))
  maple.colorSpace=T.SRGBColorSpace
  maple.anisotropy=woodBump.anisotropy=4
  maple.repeat.set(.24,.47);woodBump.repeat.copy(maple.repeat)
  wallBump.repeat.set(14,14)
  materials={maple,woodBump,wallBump}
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
