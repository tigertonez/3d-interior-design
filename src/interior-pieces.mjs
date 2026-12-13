import * as T from '../vendor/three.module.min.js'
import {sizes} from './model.mjs'
import {lightFor,plantFor} from './inventory.mjs'
import {beveledBox} from './photo-render.mjs'

const maps=new Map()
function pattern(id,size,draw,srgb=true){
  if(maps.has(id))return maps.get(id)
  const c=document.createElement('canvas')
  c.width=c.height=size
  let seed=127
  const rand=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296)
  draw(c.getContext('2d'),size,rand)
  const texture=new T.CanvasTexture(c)
  if(srgb)texture.colorSpace=T.SRGBColorSpace
  texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.anisotropy=4
  maps.set(id,texture)
  return texture
}
function woven(){
  return pattern('weave',256,(g,n,rand)=>{
    const image=g.createImageData(n,n)
    for(let i=0;i<n*n;i++){
      const x=i%n,y=i>>8,value=128+55*Math.sin(x*1.57)*Math.cos(y*1.57)+rand()*80
      image.data.set([value,value,value,255],i*4)
    }
    g.putImageData(image,0,0)
  },false)
}
function veneer(){
  return pattern('veneer',512,(g,n,rand)=>{
    const image=g.createImageData(n,n)
    for(let i=0;i<n*n;i++){
      const x=i%n,y=Math.floor(i/n), t=y+Math.sin(x*.0123+y*.023)*3+Math.sin(x*.0245+y*.046)*1.2
      const value=226+10*Math.sin(t*.4)+11*Math.cos(t*2.7)+rand()*20-12*Math.sin(t*.08)
      image.data.set([value,value,value,255],i*4)
    }
    g.putImageData(image,0,0)
  })
}
function wool(){
  return pattern('wool',1024,(g,n,rand)=>{
    g.fillStyle='#fffcf1';g.fillRect(0,0,n,n)
    g.lineWidth=7;g.strokeStyle='#4b453c'
    for(let k=-2;k<5;k++)for(const sign of [-1,1]){
      g.beginPath()
      for(let y=22;y<1002;y+=3){
        const x=(k+.5)*260+sign*(y-500)*.58+Math.sin(y*.08)*1.4+rand()*4
        g.lineTo(x,y)
      }
      g.stroke()
    }
    g.globalAlpha=.4
    for(let i=0;i<80000;i++){
      g.fillStyle=rand()<.48?'#bdb7ad':'#fff'
      g.fillRect(rand()*n,rand()*n,1+rand()*3,1+rand()*4)
    }
  })
}
function landscape(){
  return pattern('landscape',768,(g,n,rand)=>{
    g.fillStyle='#fffaea';g.fillRect(0,0,n,n)
    g.beginPath();g.rect(48,76,672,616);g.clip()
    g.fillStyle='#e2d4b8';g.fillRect(0,0,n,n)
    g.fillStyle='#bb6035';g.beginPath();g.ellipse(459,288,91,157,0,0,Math.PI*2);g.fill()
    for(const [i,tone] of ['#bfaa81','#56654e','#2f423b','#162d2c'].entries()){
      g.beginPath();g.moveTo(0,n)
      for(let x=0;x<=n;x+=2)g.lineTo(x,348+i*98+82*Math.sin(i*3+x*.007)+6*Math.sin(x*.063)+rand()*12)
      g.lineTo(n,n);g.fillStyle=tone;g.fill()
    }
    for(let i=0;i<90000;i++){
      g.fillStyle=rand()<.52?'#ffffff20':'#48342324'
      g.fillRect(rand()*n,rand()*n,1.8,1.8)
    }
  })
}
function kelim(){
  return pattern('kelim',768,(g,n,rand)=>{
    g.fillStyle='#eed2a9';g.fillRect(0,0,n,n)
    const frame=(x,y,w,h,tone)=>{g.fillStyle=tone;g.fillRect(x,y,w,h)}
    frame(20,8,728,752,'#412f28');frame(32,13,704,742,'#d7ad82')
    frame(86,28,596,712,'#a04729')
    const diamond=(x,y,r,c)=>{
      g.fillStyle=c;g.beginPath();g.moveTo(x,y-r*.31);g.lineTo(x+r,y);g.lineTo(x,y+r*.31);g.lineTo(x-r,y);g.fill()
    }
    for(let i=0;i<4;i++){
      const y=118+i*177
      diamond(n/2,y,276,'#c4854a');diamond(n/2,y,236,'#43362b');diamond(n/2,y,176,'#78674a')
      diamond(n/2,y,120,'#ebcc99');diamond(n/2,y,70,'#663625')
    }
    for(let i=0;i<31;i++)for(const x of [59,709])diamond(x,24+i*24,23,'#834731')
    for(let i=0;i<100000;i++){
      g.fillStyle=rand()<.47?'#ffffff40':'#654f313c';g.fillRect(rand()*n,rand()*n,4,1)
    }
  })
}
function art(){
  return pattern('blocks',768,(g,n,rand)=>{
    g.fillStyle='#fbf4e3';g.fillRect(0,0,n,n)
    g.fillStyle='#e2ccad';g.fillRect(68,65,632,639)
    g.fillStyle='#bf4b29';g.beginPath();g.arc(305,309,207,0,Math.PI*2);g.fill()
    g.fillStyle='#eee4cc';g.beginPath();g.moveTo(68,480);g.bezierCurveTo(282,507,282,260,700,245);g.lineTo(700,704);g.lineTo(68,704);g.fill()
    g.fillStyle='#212922';g.beginPath();g.moveTo(68,640);g.bezierCurveTo(310,660,420,310,700,337);g.lineTo(700,536);g.bezierCurveTo(477,485,344,702,151,704);g.lineTo(68,704);g.fill()
    g.lineWidth=5;g.strokeStyle='#33271e'
    for(let i=0;i<12;i++){
      g.beginPath();g.moveTo(329+i*16,704);g.quadraticCurveTo(485+i*12,535+i*11,700,554+i*11);g.stroke()
    }
    g.globalAlpha=.14
    for(let i=0;i<68000;i++){
      g.fillStyle=rand()<.5?'#46382a':'#faf4e5';g.fillRect(rand()*n,rand()*n,1.3,1.2)
    }
  })
}

// Project the vertices of a subdivided box onto a padded form. The last
// displacement gives cushions a little loft and irregular textile tension.
function softShape(w,h,d,r,detail,loft=0){
  const n=detail?22:8, geo=new T.BoxGeometry(w,h,d,n,n,n)
  const position=geo.attributes.position,p=new T.Vector3(),core=new T.Vector3()
  r=Math.min(r,w*.46,h*.46,d*.46)
  const hi=new T.Vector3(w/2-r,h/2-r,d/2-r),lo=hi.clone().negate()
  for(let i=0;i<position.count;i++){
    p.fromBufferAttribute(position,i)
    const x=2*p.x/w,y=2*p.y/h,z=2*p.z/d
    core.copy(p).clamp(lo,hi)
    const swell=(1-x*x)*(1-y*y)+(1-x*x)*(1-z*z)+(1-z*z)*(1-y*y)
    const folds=Math.sin(23*x+y*4+z*2)*Math.cos(y*17+z*8)*.07+Math.sin(9*y+4*x+z*8)*.1
    p.sub(core).normalize().multiplyScalar(r+loft*(swell+folds)).add(core)
    position.setXYZ(i,p.x,p.y,p.z)
  }
  geo.computeVertexNormals()
  return geo
}
// The same drape supports the duvet, folded hem and woven runner. Coordinates
// are in bed space so the upper layers ride on the same broad ripples.
function bedding(w,h,d,start,end,layer,detail){
  const n=detail?84:28,m=Math.max(8,Math.ceil(n*(end-start)))
  const geo=new T.PlaneGeometry(1,1,n,m),pos=geo.attributes.position
  const raised=t=>Math.max(0,Math.min(1,t))
  for(let i=0;i<pos.count;i++){
    const u=pos.getX(i)*2,t=.5-pos.getY(i)
    let v=start+(end-start)*t
    if(layer===2)v+=.014*Math.sin(5*u+.6)+.012*u
    else v+=.009*Math.cos(8*u)+.003*Math.sin(17*u)
    const edge=raised((Math.abs(u)-.79)/.21), foot=raised((v-.39)/.12)
    const x=u*(.5-.029*edge*edge)+Math.sign(u)*.052*edge*(1-edge)
    const z=v-.042*foot*foot
    const wrinkle=.018*Math.sin(10*u+7*v)*Math.cos(14*v+u)+.007*Math.sin(34*u+6*Math.cos(9*v))
      +.004*Math.sin(73*u+3*Math.sin(13*v))+.006*Math.cos(32*v+2*Math.cos(u*11))
    const fold=.021*Math.cos(16*u+3*Math.sin(11*v))+.01*Math.sin(38*u+19*v)
    const drop=Math.max(edge,foot)*.26-.08*edge*foot
    const tuck=layer===1?.036+.038*Math.sin(t*Math.PI):layer===2?.042:0
    const seam=layer===2?.006*Math.cos(240*u):.003*Math.cos(v*83+2*u)
    pos.setXYZ(i,w*(x+Math.sign(x)*edge*(fold*.35+tuck*.34)),h*(.69-drop+wrinkle+edge*fold+tuck+seam),d*z)
  }
  geo.computeVertexNormals()
  return geo
}

function roundedTop(w,d,h,r){
  const path=new T.Shape(),x=w/2-.004,z=d/2-.004
  path.moveTo(-x+r,-z)
  path.lineTo(x-r,-z);path.quadraticCurveTo(x,-z,x,-z+r)
  path.lineTo(x,z-r);path.quadraticCurveTo(x,z,x-r,z)
  path.lineTo(-x+r,z);path.quadraticCurveTo(-x,z,-x,z-r)
  path.lineTo(-x,-z+r);path.quadraticCurveTo(-x,-z,-x+r,-z)
  const geo=new T.ExtrudeGeometry(path,{depth:h-.008,bevelEnabled:true,bevelSize:.004,bevelThickness:.004,bevelSegments:3})
  geo.rotateX(-Math.PI/2);geo.translate(0,-h/2+.004,0)
  return geo
}

export function interiorPiece(asset,{photo=false,detail=1}={}){
  const {kind,id}=asset,style=asset.design??id
  const custom=typeof style==='string'&&style.startsWith('studio-')
  const dining=!custom&&!asset.physical&&['chair','table'].includes(kind)&&['dining-chair','dining-table','chair','table'].includes(id)
  if(!['sofa','bed'].includes(kind)&&!custom&&!dining)return null
  const [w,d,h]=sizes(asset).map(v=>v/1000),root=new T.Group()
  const finish=(color,props={})=>new T.MeshStandardMaterial({color,roughness:.65,...props})
  const wood=(color)=>finish(color,{map:veneer(),roughness:.43})
  const cloth=color=>finish(color,{bumpMap:woven(),bumpScale:.0018,roughness:.96})
  const mesh=(geometry,material,x,y,z)=>{
    const m=new T.Mesh(geometry,material);m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;root.add(m);return m
  }
  const block=(x,y,z,a,b,c,mat,r=.004)=>mesh(beveledBox(a,b,c,r),mat,x,y,z)
  const pad=(x,y,z,a,b,c,mat,r=.05,loft=.012)=>mesh(softShape(a,b,c,r,photo&&detail,loft),mat,x,y,z)
  const cylinder=(x,y,z,rt,rb,height,mat)=>mesh(new T.CylinderGeometry(rt,rb,height,photo?48:24),mat,x,y,z)
  const dark=finish('#292724',{roughness:.4}),oak=wood(asset.color), linen=cloth(asset.color)
  const leg=(from,to,bottom,top,mat)=>{
    const a=new T.Vector3(...from),b=new T.Vector3(...to),axis=b.clone().sub(a)
    const piece=cylinder(0,0,0,top,bottom,axis.length(),mat)
    piece.position.lerpVectors(a,b,.5)
    piece.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize())
  }
  if(dining){
    const chair=kind==='chair',scale=Math.min(w,d),seat=chair?h*.52:h-Math.min(.037,h*.1)
    for(const side of [-1,1]){
      const x=side*w*(chair?.35:.385)
      for(const sign of [-1,1]){
        leg([x*1.1,.003,sign*d*.399],[x,seat,sign*d*.323],scale*(chair?.031:.034),scale*(chair?.044:.047),oak)
      }
      if(chair){
        leg([x,h*.46,-d*.322],[x,h*.931,-d*.365],w*.043,w*.031,oak)
        leg([x*1.065,h*.242,-d*.373],[x*1.065,h*.242,d*.373],w*.021,w*.021,oak)
      }else{
        block(x,h*.899,0,.048,h*.11,d*.69,oak)
        block(0,h*.905,side*d*.323,w*.77,h*.107,.045,oak)
      }
    }
    if(!chair){
      const thickness=h-seat
      mesh(roundedTop(w,d,thickness,Math.min(w,d)*.13),oak,0,h-thickness*.5,0)
      mesh(roundedTop(w*.976,d*.956,thickness*.5,Math.min(w,d)*.12),wood('#6a492f'),0,seat-thickness*.2,0)
    }else{
      const paper=cloth('#d8bb8c')
      const ring=mesh(roundedTop(w*.91,d*.79,h*.047,w*.18),oak,0,seat-h*.035,.02*d)
      ring.rotation.x=-.028
      pad(0,seat,.018*d,w*.87,h*.052,d*.77,paper,.022,.003).rotation.x=-.028
      const curve=new T.CatmullRomCurve3(Array.from({length:15},(_,i)=>{
        const a=i/14*Math.PI
        return new T.Vector3(.446*w*Math.cos(a),h*(.848+.113*Math.sin(a)),-d*(.046+.378*Math.sin(a)))
      }))
      mesh(new T.TubeGeometry(curve,36,w*.044,12,false),oak,0,0,0)
      for(const side of [-1,1]){
        leg([side*w*.32,h*.48,-d*.296],[side*w*.443,h*.846,-d*.047],w*.03,w*.027,oak)
        leg([0,h*.714,-d*.399],[side*w*.175,h*.953,-d*.39],w*.037,w*.021,oak)
      }
      leg([0,h*.48,-d*.326],[0,h*.73,-d*.4],w*.051,w*.036,oak)
      leg([-w*.37,h*.24,0],[w*.37,h*.24,0],w*.022,w*.022,oak)
    }
  }else if(kind==='sofa'){
    const a=w*.073,inner=w-a*2
    for(const x of [-w*.425,w*.425])for(const z of [-d*.4,d*.4])cylinder(x,h*.06,z,.036,.027,h*.12,dark)
    pad(0,h*.205,0,w,h*.235,d,linen,.048,.005)
    pad(0,h*.59,-d*.421,w,h*.66,d*.15,linen)
    for(const side of [-1,1]){
      pad(side*(w-a)/2,h*.468,d*.048,a,h*.41,d*.89,linen,.052)
      pad(side*inner*.25,h*.407,d*.096,inner*.497,h*.177,d*.794,linen,.06)
      const back=pad(side*inner*.249,h*.714,-d*.278,inner*.496,h*.55,d*.208,linen,.08,.033)
      back.rotation.x=-.16;back.rotation.z=side*.013
      const cushion=pad(side*inner*.361,h*.701,-d*.053,w*.208,h*.48,d*.155,cloth(side===1?'#485a45':'#ae5d39'),.077,.047)
      cushion.rotation.set(-.26,-side*.33,-side*.22)
    }
    pad(-w*.16,h*.639,d*.012,w*.217,h*.323,d*.139,cloth('#e2c197'),.062,.026).rotation.set(-.28,.21,.08)
  }else if(kind==='bed'){
    for(const x of [-w*.43,w*.43])for(const z of [-d*.42,d*.42])cylinder(x,h*.105,z,.037,.034,h*.21,oak)
    block(0,h*.24,0,w,h*.22,d,oak,.016)
    block(0,h*.61,-d*.475,w,h*.78,d*.05,oak,.022)
    const sheet=cloth('#f8f6f0')
    pad(0,h*.43,0,w*.916,h*.24,d*.87,sheet)
    const linenTop=cloth('#fffaf1'),throwMat=cloth('#617463')
    linenTop.side=throwMat.side=T.DoubleSide
    for(const [layer,start,end] of [[0,-.254,.511],[1,-.256,-.144],[2,.184,.396]]){
      const bedcover=mesh(bedding(w,h,d,start,end,layer,photo&&detail),layer===2?throwMat:linenTop,0,0,0)
      bedcover.material.shadowSide=T.DoubleSide
    }
    for(const side of [-1,1]){
      pad(side*w*.236,h*.67,-d*.322,w*.429,h*.197,d*.218,sheet,.082,.041).rotation.set(.21,side*.039,side*.027)
      pad(side*w*.215,h*.707,-d*.228,w*.31,h*.15,d*.146,cloth('#e2d5c1'),.066,.022).rotation.set(.39,-side*.073,side*.04)
    }
  }else if(style==='studio-nightstand'){
    const r=Math.min(w,d)*.49
    cylinder(0,h*.941,0,r,r*.984,h*.118,oak)
    cylinder(0,h*.054,0,r*.81,r*.83,h*.108,oak)
    cylinder(0,h*.5,0,r*.36,r*.49,h*.82,oak)
    if(detail)for(let i=0;i<32;i++){
      const a=i/32*Math.PI*2,x=Math.cos(a)*r,z=Math.sin(a)*r
      leg([x*.49,h*.105,z*.49],[x*.36,h*.905,z*.36],.007,.006,oak)
    }
  }else if(style==='studio-mushroom'){
    const r=Math.min(w,d)*.49,glass=finish(asset.color,{roughness:.31})
    glass.userData.lampDiffuser=true
    const lathe=(mat,path)=>mesh(new T.LatheGeometry(path.map(([x,y])=>new T.Vector2(x*r,y*h)),40),mat,0,0,0)
    lathe(wood('#a18463'),[[0,0],[.54,0],[.53,.03],[.22,.42],[.22,.53]])
    lathe(glass,[[0,.44],[.93,.44],[1,.49],[.99,.64],[.92,.76],[.8,.85],[.63,.93],[.41,.975],[.15,.995],[0,1]])
  }else if(style==='studio-vase'){
    const body=finish(asset.color,{roughness:.53,bumpMap:woven(),bumpScale:.0018})
    const path=[[0,0],[.115,0],[.156,.069],[.169,.197],[.154,.255],[.062,.353],[.056,.415],[.043,.415],[.04,.36]]
    mesh(new T.LatheGeometry(path.map(([x,y])=>new T.Vector2(x*w,y*h)),40),body,0,0,0)
    const twig=finish('#624a32'),leaf=finish('#566437',{side:T.DoubleSide}),bud=finish('#a4491b')
    for(let i=0;i<7;i++){
      const a=i*2.399,rad=.465*(i/7)**.46
      const end=[Math.cos(a)*rad*w,(.974-rad*.56)*h,Math.sin(a)*rad*d]
      leg([0,h*.38,0],end,.0023,.0012,twig)
      for(let j=0;j<8;j++){
        const k=.29+j*.091,x=k*end[0],y=.38*h+k*(end[1]-h*.38),z=k*end[2]
        const blade=mesh(new T.SphereGeometry(1,8,6),leaf,x,y,z)
        blade.scale.set(.011,.026,.004)
        blade.rotation.set(.6,a,(j%2?1:-1)*.86,'YXZ')
      }
      if(i%2===0)mesh(new T.SphereGeometry(.014,10,8),bud,...end)
    }
  }else if(style==='studio-mirror'){
    const rim=cylinder(0,h*.5,0,w*.5,w*.5,d,finish(asset.color,{metalness:.7,roughness:.3}))
    rim.rotation.x=Math.PI/2;rim.scale.z=h/w
    const reflection=finish('#e1e2de',{metalness:.91,roughness:.19,envMapIntensity:2.1})
    const glass=mesh(new T.CircleGeometry(w*.48,60),reflection,0,h*.5,d*.51)
    glass.scale.y=h/w;glass.userData.mirror={w:w*.96,h:h*.96}
  }else if(kind==='rug'&&!asset.physical?.photoTexture){
    block(0,h*.46,0,w,h*.92,d,linen)
    const runner=style==='studio-kilim',map=runner?kelim():style==='studio-bathmat'?null:wool()
    mesh(new T.PlaneGeometry(w,d),finish(runner?'#ffffff':asset.color,{map,bumpMap:woven(),bumpScale:.007,roughness:1}),0,h,0).rotation.x=-Math.PI/2
  }else if(kind==='table'){
    const oval=(x,y,z,rx,rz,height,mat)=>{
      const obj=cylinder(x,y,z,rx,rx,height,mat);obj.scale.z=rz/rx
      return obj
    }
    for(const side of [-1,1]){
      oval(side*w*.276,h*.46,0,w*.084,d*.32,h*.917,oak).rotation.y=side*.38
    }
    oval(0,h*.944,0,w*.5,d*.5,h*.112,oak)
    oval(0,h*.889,0,w*.491,d*.494,h*.04,dark)
    if(detail){
      for(const [i,tint] of ['#44483c','#dfd1af','#a55539'].entries()){
        const y=h+.012+i*.024
        block(-w*.19,y,0,w*.268,.023,d*.363,finish(tint),.001).rotation.y=.06*i-.15
        block(-w*.19,y,0,w*.27,.016,d*.358,finish('#fff2d6'),.001).rotation.y=.06*i-.15
      }
      const stone=finish('#574539',{roughness:.35})
      mesh(new T.LatheGeometry([[0,0],[.045,0],[.11,.042],[.132,.069],[.129,.071],[.108,.049],[.065,.024],[0,.015]].map(p=>new T.Vector2(...p)),48),stone,w*.203,h,0)
    }
  }else if(kind==='canvas'&&!asset.physical?.photoTexture){
    block(0,h/2,0,w,h,d,wood('#56351f'))
    mesh(new T.PlaneGeometry(w*.965,h*.962),finish('#fff',{map:style==='studio-landscape'?landscape():art()}),0,h*.5,d*.51)
  }else if(kind==='lamp'&&lightFor(asset).type==='pendant'){
    const r=Math.min(w,d,h)*.496
    cylinder(0,h*.976,0,.048,.048,h*.048,dark)
    cylinder(0,(h+r)/2,0,.004,.004,h-r,dark)
    const paper=cloth(asset.color);paper.userData.lampDiffuser=true
    const points=Array.from({length:97},(_,i)=>{
      const t=i/96*2-1
      return new T.Vector2(r*(Math.sqrt(1-t*t*.94)+(i%3===0?-.009:0)),t*r*.806)
    })
    mesh(new T.LatheGeometry(points,48),paper,0,r*.81,0)
    for(let i=0;i<2;i++)cylinder(0,(.01+i*1.6)*r,0,r*.241,r*.241,.006,finish('#b4a58c'))
  }else if(kind==='lamp'&&lightFor(asset).type==='floor'){
    const r=Math.min(w,d)*.49
    cylinder(0,.016,0,r*.65,r*.68,.032,dark)
    cylinder(0,h*.464,0,.011,.011,h*.91,dark)
    const shade=cloth(asset.color);shade.userData.lampDiffuser=true
    const lamp=cylinder(0,h*.89,0,r*.92,r,h*.22,shade)
    lamp.material.side=T.DoubleSide
    for(const y of [.781,.998])cylinder(0,h*y,0,r*(y===.781?1:.92),r*(y===.781?1:.92),.006,finish('#9c815b'))
  }else if(kind==='shelf'){
    const b=.033
    for(const x of [-1,1])block(x*(w-b)*.5,h*.5,0,b,h,d,oak)
    const colors=['#d9b685','#553d33','#21352e','#bd673f','#f3e5d6','#b0a599','#373f4a','#c5b194']
    const bindings=colors.map(t=>finish(t))
    for(let k=0;k<6;k++){
      const y=h*(.06+k*.186)
      block(0,y-b/2,0,w-.06,b,d,oak)
      if(!detail||k===5)continue
      const count=[19,8,17,14,9][k]
      for(let i=0;i<count;i++){
        const a=w*.04,ht=h*(.09+.055*Math.abs(Math.sin(k*17+i*3.4))),c=d*(.59+.1*Math.cos(i))
        const x=(w*.45-i*a)*(k%2?1:-1)
        block(x,y+ht/2,.006,a*.98,ht,c,bindings[(k+5*i)%8],.001)
      }
      if(k%2)cylinder(-w*.28,y+h*.06,0,.078,.092,h*.12,bindings[3+k])
    }
  }else if(kind==='plant'&&plantFor(asset).species==='strelitzia'&&plantFor(asset).potShape==='round'){
    const cfg=plantFor(asset),ph=h*cfg.potHeight/100,r=w*cfg.potWidth/200
    const pot=finish(cfg.potColor,{bumpMap:woven(),bumpScale:.002})
    cylinder(0,ph*.5,0,r,r*.79,ph,pot)
    cylinder(0,ph*.96,0,r*1.028,r*1.028,ph*.08,pot)
    cylinder(0,ph+.001,0,r*.935,r*.935,.005,finish('#3d3128'))
    const stem=finish('#40522d'), leaves=Array.from({length:4},(_,i)=>{
      const mat=finish(cfg.leafColor,{side:T.DoubleSide,roughness:.43})
      mat.color.multiplyScalar(.34+.22*i)
      return mat
    })
    const count=Math.ceil(cfg.density*.18)
    for(let i=0;i<count;i++){
      const a=i*2.4,spread=.26+(i+1)/count*.96
      const length=(h-ph)*(.45-.125*spread)*cfg.leafScale/100
      const y=ph+(h-ph)*(.55-.22*spread+.07*Math.sin(i*37))
      const mid=new T.Vector3(Math.sin(a)*w*.19*spread,y,Math.cos(a)*d*.19*spread)
      const base=new T.Vector3(mid.x*.4,ph,mid.z*.4),axis=mid.clone().sub(base)
      const twig=cylinder(0,0,0,.004,.007,axis.length(),stem)
      twig.position.lerpVectors(base,mid,.5);twig.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize())
      const shape=new T.PlaneGeometry(1,1,6,22),v=shape.attributes.position
      for(let j=0;j<v.count;j++){
        const u=v.getX(j)*2,t=v.getY(j)+.5
        const angle=t*spread*1.84+.13
        const width=length*Math.pow(Math.sin(Math.PI*t),.6)*.156
        v.setXYZ(j,u*width,t*length*Math.cos(angle*.65),length*t*Math.sin(angle*.52)+Math.abs(u)*width*.36+.006*Math.cos(t*29)*u)
      }
      shape.computeVertexNormals()
      const leaf=mesh(shape,leaves[i%4],mid.x,mid.y,mid.z)
      leaf.rotation.set(.05,a,.29*Math.sin(i),'YXZ')
    }
    const extent=new T.Box3().setFromObject(root).getSize(new T.Vector3())
    root.scale.set(Math.min(1,w/extent.x),Math.min(1,h/extent.y),Math.min(1,d/extent.z))
  }else return null
  return root
}
