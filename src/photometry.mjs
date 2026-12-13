import * as T from '../vendor/three.module.min.js'

const rad=Math.PI/180
const textureCache=new Map()

export function parseIES(text){
  const marker=/^\s*TILT\s*=\s*NONE\s*$/im.exec(text)
  if(!marker)throw new Error('IES benötigt TILT=NONE.')
  const numbers=text.slice(marker.index+marker[0].length).trim().split(/[\s,]+/).map(Number)
  const [,,mult,vCount,hCount,type]=numbers
  if(type!==1||!Number.isInteger(vCount)||!Number.isInteger(hCount)||vCount<2||hCount<1||
     vCount*hCount>20000||!(mult>0)||numbers.length<13+vCount+hCount+vCount*hCount||
     !numbers.every(Number.isFinite))throw new Error('IES benötigt gültige photometrische Daten vom Typ C.')
  const vertical=numbers.slice(13,13+vCount), horizontal=numbers.slice(13+vCount,13+vCount+hCount)
  const data=numbers.slice(13+vCount+hCount,13+vCount+hCount+vCount*hCount).map(n=>n*mult)
  const last=horizontal.at(-1)
  const sorted=angles=>angles.every((a,i)=>!i||a>angles[i-1])
  if(vertical[0]<0||vertical.at(-1)>180||horizontal[0]!==0||![0,90,180,360].includes(last)||
     !sorted(vertical)||!sorted(horizontal)||data.some(n=>n<0)||!data.some(n=>n>0))throw new Error('IES enthält nicht unterstützte Winkel oder Candela-Werte.')
  const range=(angles,angle)=>{
    const hi=angles.findIndex(a=>a>angle), lo=hi<1?angles.length-1:hi-1
    return hi<1?[lo,lo,0]:[lo,hi,(angle-angles[lo])/(angles[hi]-angles[lo])]
  }
  const sample=(theta,phi)=>{
    if(theta<vertical[0]||theta>vertical.at(-1))return 0
    let azimuth=((phi%360)+360)%360
    if(last===0)azimuth=0
    else if(last===180)azimuth=Math.min(azimuth,360-azimuth)
    else if(last===90)azimuth=Math.min(azimuth%180,180-azimuth%180)
    const [a,b,t]=range(vertical,theta),[c,d,u]=range(horizontal,azimuth)
    const at=h=>data[h*vCount+a]*(1-t)+data[h*vCount+b]*t
    return at(c)*(1-u)+at(d)*u
  }
  return {sample,maximum:Math.max(...data),upper:vertical.at(-1),hasBacklight:vertical.some(v=>v>85&&data.some((n,i)=>i%vCount===vertical.indexOf(v)&&n>0))}
}

function cookie(text,halfAngle){
  const key=halfAngle+'|'+text
  if(textureCache.has(key))return textureCache.get(key)
  const profile=parseIES(text), count=64, tangent=Math.tan(halfAngle), pixel=new Uint8Array(count*count*4)
  let integral=0
  for(let j=0;j<count;j++)for(let i=0;i<count;i++){
    const x=((i+.5)/count*2-1)*tangent,y=((j+.5)/count*2-1)*tangent,r=Math.hypot(x,y)
    const theta=Math.atan(r), v=theta<=halfAngle?profile.sample(theta/rad,Math.atan2(y,x)/rad)/profile.maximum:0
    integral+=v/Math.pow(1+r*r,1.5)*Math.pow(tangent*2/count,2)
    pixel.set([Math.round(v*255),Math.round(v*255),Math.round(v*255),255],(j*count+i)*4)
  }
  const map=new T.DataTexture(pixel,count,count)
  map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true
  const result={map,integral:Math.max(.015,integral)}
  textureCache.set(key,result);return result
}

function blackBody(kelvin){
  const t=kelvin/100
  const clamped=n=>Math.max(0,Math.min(255,n))/255
  return new T.Color().setRGB(
    clamped(t<=66?255:329.6987*(t-60)**-.1332),
    clamped(t<=66?99.4708*Math.log(t)-161.1196:288.1222*(t-60)**-.0755),
    clamped(t>=66?255:t<=19?0:138.5177*Math.log(t-10)-305.0448),
    T.SRGBColorSpace)
}

export function lampLight(group,dimensions,config,item,shadowAllowed){
  if(!(item.lightOn??config.on))return
  const brightness=config.dimmable?(item.brightness??config.brightness)/100:1
  if(brightness<=0)return
  const [w,d,h]=dimensions.map(n=>n/1000)
  const color=blackBody(config.kelvin), flux=config.lumens*brightness
  const yaw=config.yaw*rad,pitch=config.pitch*rad
  const aim=new T.Vector3(Math.sin(yaw)*Math.sin(pitch),Math.cos(pitch),Math.cos(yaw)*Math.sin(pitch))
  const position=new T.Vector3(config.x*w,config.y*h,config.z*d)
  const directional=config.distribution!=='omni'||Boolean(config.ies)
  const halfAngle=config.angle*rad/2
  const light=directional?new T.SpotLight(color,flux/Math.max(.015,2*Math.PI*(1-Math.cos(halfAngle))),0,halfAngle,config.distribution==='wide'?.50:.23,2):
    new T.PointLight(color,flux/(4*Math.PI),0,2)
  if(config.ies){
    try{
      const {map,integral}=cookie(config.ies,halfAngle)
      light.map=map;light.intensity=flux/integral;light.penumbra=0
    }catch{}
  }
  light.position.copy(position)
  light.castShadow=shadowAllowed&&config.shadows
  light.shadow.mapSize.set(directional?512:256,directional?512:256)
  if(config.type==='softbox')light.shadow.radius=3
  light.shadow.camera.near=.035;light.shadow.camera.far=18
  light.shadow.bias=-.0002;light.shadow.normalBias=.012
  if(directional){
    light.target.position.copy(position).add(aim)
    group.add(light.target)
  }
  group.add(light)
  return light
}
