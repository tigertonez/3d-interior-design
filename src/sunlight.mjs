import { ceilingHeight, intervalInside, roomPoly, roomSlope, slopedOutline, wallFrame, wallHeight, windowOutline } from './model.mjs'
import {availableShootingSetups} from './shooting.mjs'

const RAD=Math.PI/180
const DAY=86400000
const NORTH=270
export const defaultLocation={latitude:52.52,longitude:13.405,west:NORTH}
export const location=typeof STUDIO_PORTABLE!=='undefined'&&STUDIO_PORTABLE?defaultLocation:{latitude:52.48,longitude:13.35,...(typeof STUDIO_SETTINGS!=='undefined'?STUDIO_SETTINGS.location:null),west:NORTH}
export const tempelhofSunHours=[1.4,2.6,4,5.4,7.5,7.7,7.4,7.1,5.3,3.6,1.7,1.1]
const localDate=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Berlin',year:'numeric',month:'2-digit',day:'2-digit'})
const offsetClock=new Intl.DateTimeFormat('en-US',{timeZone:'Europe/Berlin',timeZoneName:'shortOffset'})
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value))
const normalize=angle=>((angle%360)+360)%360
export const berlinToday=(now=new Date())=>localDate.format(now)
export const clock=minute=>String(Math.floor(minute/60)).padStart(2,'0')+':'+String(Math.round(minute)%60).padStart(2,'0')
export const compass=azimuth=>['N','NO','O','SO','S','SW','W','NW'][Math.round(azimuth/45)%8]

function berlinOffset(instant){
  const token=offsetClock.formatToParts(instant).find(part=>part.type==='timeZoneName').value
  return Number(token.slice(3))*3600000
}

export function makeBerlinClock(day){
  const midnight=Date.parse(day+'T00:00:00Z')
  const offsets=[...new Set([berlinOffset(midnight-DAY/2),berlinOffset(midnight+DAY/2)])].sort((a,b)=>b-a)
  if(offsets.length===1)return minute=>midnight+minute*60000-offsets[0]
  return minute=>{
    const local=midnight+minute*60000
    return offsets.map(offset=>local-offset).find(instant=>instant+berlinOffset(instant)===local)??local-offsets.at(-1)
  }
}

// NOAA General Solar Position Calculations, with UTC as the reference clock.
export function solarPosition(instant,latitude,longitude){
  const date=new Date(instant), year=date.getUTCFullYear(), start=Date.UTC(year,0,1)
  const days=(Date.UTC(year+1,0,1)-start)/DAY, fraction=(instant-start)/DAY
  const g=2*Math.PI/days*(fraction-.5)
  const equation=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g))
  const decl=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g)
  const hour=(normalize(((fraction%1)*1440+equation+4*longitude)/4)-180)*RAD
  const lat=latitude*RAD
  const elevation=Math.asin(clamp(Math.sin(lat)*Math.sin(decl)+Math.cos(lat)*Math.cos(decl)*Math.cos(hour),-1,1))/RAD
  const azimuth=normalize(Math.atan2(Math.sin(hour),Math.cos(hour)*Math.sin(lat)-Math.tan(decl)*Math.cos(lat))/RAD+180)
  return {elevation,azimuth}
}

export function modelSunVector({elevation,azimuth},west){
  const heading=(azimuth-west+NORTH)*RAD, altitude=elevation*RAD
  return [Math.sin(heading)*Math.cos(altitude),Math.sin(altitude),-Math.cos(heading)*Math.cos(altitude)]
}

export function daylightHours(position){
  let rise=null,set=null,previous=position(0).elevation
  for(let minute=5;minute<=1440;minute+=5){
    const current=position(minute).elevation
    if((previous<-.833)!==(current<-.833)){
      const crossing=Math.round(minute-5+5*(-.833-previous)/(current-previous))
      if(current>previous)rise=crossing
      else set=crossing
    }
    previous=current
  }
  return {rise,set}
}

export function ceilingSections(project){
  const roof=project.roof
  return project.rooms.flatMap(room=>{
    const poly=roomPoly(project,room)
    if(!roof.room)return [{outline:poly,base:roof.base,rx:roof.rx,rz:roof.rz,holes:[]}]
    const flat=outline=>({outline,base:roof.level,rx:0,rz:0,holes:[]})
    const profile=roomSlope(project,room.id)
    if(!profile)return [flat(poly)]
    const sloped={outline:slopedOutline(project,true,room.id),base:profile.base,rx:profile.rx,rz:profile.rz,
      holes:(project.roofWindows??[]).filter(o=>(o.room??roof.room)===room.id).map(windowOutline)}
    return [sloped,flat(slopedOutline(project,false,room.id))].filter(part=>part.outline.length>=3)
  })
}

const cross=(x,z,u,v)=>x*v-z*u
function facingRay(point,vector,a,b){
  const [x,,z]=point,[vx,,vz]=vector, ax=b[0]-a[0],az=b[1]-a[1]
  const det=cross(vx,vz,ax,az)
  if(Math.abs(det)<1e-8)return null
  const dx=a[0]-x,dz=a[1]-z
  const t=cross(dx,dz,ax,az)/det, segment=cross(dx,dz,vx,vz)/det
  return t>1&&segment>=0&&segment<=1?{t,segment}:null
}

export function shootingSpots(project){
  const points=typeof STUDIO_PORTABLE!=='undefined'&&STUDIO_PORTABLE?[]:[
    ['bay','Porträt am West-Erker','living','living-window-2',650,1450],
    ['coffee','Detail am Küchenfenster','kitchen','kitchen-window',720,900],
    ['living','Totale im Wohnzimmer','living','living-window-2',2800,1350],
  ]
  const windowSpots=points.flatMap(([id,label,roomId,openingId,depth,y])=>{
    const room=project.rooms.find(r=>r.id===roomId), opening=project.openings.find(o=>o.id===openingId)
    if(!room||!opening)return []
    const frame=wallFrame(project,project.walls.find(w=>w.id===opening.wall))
    const mid=frame.a.map((v,i)=>v+frame.dir[i]*opening.at)
    const poly=roomPoly(project,room)
    const side=intervalInside(poly,mid.map((v,i)=>v+frame.normal[i]*50))?1:-1
    const [x,z]=mid.map((v,i)=>v+side*frame.normal[i]*depth)
    return intervalInside(poly,[x,z])?[{id,label,point:[x,y,z]}]:[]
  })
  return [...availableShootingSetups(project).map(({id,label,probe})=>({id,label,point:probe})),...windowSpots]
}

export function makeLightProbe(project){
  const ceilings=ceilingSections(project)
  const walls=project.walls.map(wall=>({wall,frame:wallFrame(project,wall),
    glazing:project.openings.filter(o=>o.wall===wall.id&&(o.glazed||o.type==='window'))}))
  return (point,vector)=>{
    if(vector[1]<=0)return false
    for(const {wall,frame,glazing} of walls){
      const hit=facingRay(point,vector,frame.a,frame.b)
      if(!hit)continue
      const height=point[1]+hit.t*vector[1], along=hit.segment*frame.length
      const xyz=frame.a.map((v,i)=>v+hit.segment*(frame.b[i]-v))
      if(height<wallHeight(project,wall,xyz)&&!glazing.some(o=>Math.abs(o.at-along)<=o.width/2&&height>=o.sill&&height<=o.sill+o.height))return false
    }
    for(const roof of ceilings){
      const [x,y,z]=point,[vx,vy,vz]=vector, rate=vy-roof.rx*vx-roof.rz*vz
      if(Math.abs(rate)<1e-8)continue
      const t=(roof.base+roof.rx*x+roof.rz*z-y)/rate
      if(t<=1)continue
      const plan=[x+t*vx,z+t*vz]
      if(intervalInside(roof.outline,plan)&&!roof.holes.some(hole=>intervalInside(hole,plan)))return false
    }
    return true
  }
}

export function directWindows(project,position,west){
  const spots=shootingSpots(project), test=makeLightProbe(project)
  const samples=Array.from({length:144},(_,i)=>modelSunVector(position(i*10),west))
  return spots.map(spot=>{
    const windows=[]
    let start=null
    for(let i=0;i<=samples.length;i++){
      const direct=i<samples.length&&test(spot.point,samples[i])
      if(direct&&start===null)start=i*10
      if(!direct&&start!==null){
        if(i*10-start>=20)windows.push([start,i*10])
        start=null
      }
    }
    return {...spot,windows}
  })
}

export function weatherUrl(day,latitude,longitude,today=berlinToday()){
  const age=(Date.parse(day)-Date.parse(today))/DAY
  if(age>15)return null
  const base=age<-5?'https://archive-api.open-meteo.com/v1/archive':'https://api.open-meteo.com/v1/forecast'
  const query=new URLSearchParams({latitude:latitude.toFixed(2),longitude:longitude.toFixed(2),
    start_date:day,end_date:day,timezone:'Europe/Berlin',timeformat:'unixtime',
    hourly:'cloud_cover,direct_normal_irradiance,diffuse_radiation'})
  return base+'?'+query
}

export function weatherSeries(hourly){
  const count=hourly?.time?.length
  if(!Number.isInteger(count)||count<20||count>26)throw new Error('Wetterdaten für diesen Tag fehlen.')
  const keys=['cloud_cover','direct_normal_irradiance','diffuse_radiation']
  const rows=hourly.time.map((time,i)=>[time*1000,...keys.map(key=>hourly[key]?.[i])])
    .filter(row=>row.every(Number.isFinite))
  if(!rows.length)throw new Error('Wetterdaten für diesen Tag fehlen.')
  return instant=>{
    const index=rows.findIndex(row=>row[0]>=instant)
    const b=rows[index<0?rows.length-1:index], a=rows[Math.max(0,index<0?rows.length-1:index-1)]
    const fraction=b[0]===a[0]?0:clamp((instant-a[0])/(b[0]-a[0]),0,1)
    const [cloud,direct,diffuse]=b.slice(1).map((v,i)=>a[i+1]+fraction*(v-a[i+1]))
    return {cloud,direct,diffuse}
  }
}
