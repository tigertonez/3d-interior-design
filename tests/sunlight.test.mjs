import assert from 'node:assert/strict'
import {test} from 'node:test'
import { makeSchoeneberg } from '../src/schoeneberg.mjs'
import {
  daylightHours, directWindows, location, makeBerlinClock, makeLightProbe,
  modelSunVector, solarPosition, weatherSeries, weatherUrl,
} from '../src/sunlight.mjs'

const positions=day=>{
  const instant=makeBerlinClock(day)
  return minute=>solarPosition(instant(minute),location.latitude,location.longitude)
}

test('Berlin civil time follows summer time and treats skipped wall-clock times consistently',()=>{
  assert.equal(new Date(makeBerlinClock('2026-11-29')(720)).toISOString(),'2026-11-29T11:00:00.000Z')
  assert.equal(new Date(makeBerlinClock('2026-06-21')(720)).toISOString(),'2026-06-21T10:00:00.000Z')
  const spring=makeBerlinClock('2026-03-29')
  assert.equal(spring(150),spring(210))
  assert.equal(new Date(makeBerlinClock('2026-10-25')(150)).getUTCHours(),0)
})

test('solar direction changes sides and Berlin November daylight matches published times within three minutes',()=>{
  const winter=positions('2026-11-29'), summer=positions('2026-06-21')
  const {rise,set}=daylightHours(winter)
  assert(Math.abs(rise-(7*60+51))<=3)
  assert(Math.abs(set-(15*60+57))<=3)
  assert(summer(780).elevation>55&&winter(720).elevation<21)
  assert(modelSunVector(summer(500),270)[0]>0)
  assert(modelSunVector(summer(1100),270)[0]<0)
  assert(Math.abs(modelSunVector({azimuth:250,elevation:20},250)[2])<1e-12)
})

test('modeled glazing admits light and the opaque roof blocks an adjacent ray',()=>{
  const project=makeSchoeneberg(), light=makeLightProbe(project)
  assert(light([800,950,6250],[0,1,0]))
  assert(!light([800,950,7100],[0,1,0]))
  assert(!light([800,950,6250],[0,-1,0]))
  const spots=directWindows(project,positions('2026-06-21'),270)
  assert.equal(spots.length,3)
  assert(spots.find(spot=>spot.id==='bay').windows.length)
  assert(spots.find(spot=>spot.id==='coffee').windows.length)
})

test('weather fetches an approximate location and interpolates outdoor data in UTC',()=>{
  const result=new URL(weatherUrl('2026-11-28',52.481,13.351,'2026-11-29'))
  assert.equal(result.searchParams.get('latitude'),'52.48')
  assert.equal(result.searchParams.get('longitude'),'13.35')
  assert.equal(new URL(weatherUrl('2026-10-25',52,13,'2026-11-29')).hostname,'archive-api.open-meteo.com')
  assert.equal(weatherUrl('2027-01-01',52,13,'2026-11-29'),null)
  const rows=Array.from({length:24},(_,i)=>i)
  const weather=weatherSeries({time:rows.map(i=>i*3600),cloud_cover:rows,
    direct_normal_irradiance:rows.map(i=>i*10),diffuse_radiation:rows.map(i=>i*2)})
  assert.deepEqual(weather(1800000),{cloud:.5,direct:5,diffuse:1})
  assert.throws(()=>weatherSeries({time:[]}),/fehlen/)
})
