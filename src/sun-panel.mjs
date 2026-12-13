import {
  berlinToday, clock, compass, daylightHours, directWindows, location, defaultLocation,
  makeBerlinClock, modelSunVector, solarPosition, tempelhofSunHours,
  weatherSeries, weatherUrl,
} from './sunlight.mjs'

const storagePrefix='first-floor-studio-sun-v1'
const german=new Intl.NumberFormat('de-DE',{maximumFractionDigits:1})
const dateLabel=new Intl.DateTimeFormat('de-DE',{timeZone:'Europe/Berlin',month:'long'})
const between=(value,min,max)=>Number.isFinite(value)&&value>=min&&value<=max
const fraction=(value,max)=>Math.min(1,Math.max(0,value/max))
const isDay=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value))
const display=time=>time===null?'–':clock(time)

export function makeSunPanel(getProject,applyLight,id=''){
  const STORAGE=storagePrefix+id
  const preferences={...(getProject().origin==='schematic'?location:defaultLocation), day:berlinToday(), minute:900, cloud:0, enabled:true}
  try{
    const saved=JSON.parse(localStorage.getItem(STORAGE))
    if(saved&&isDay(saved.day))preferences.day=saved.day
    for(const [key,min,max] of [['minute',0,1439],['cloud',0,100],['latitude',-89.9,89.9],['longitude',-180,180],['west',0,360]]){
      if(between(saved?.[key],min,max))preferences[key]=saved[key]
    }
    if(typeof saved?.enabled==='boolean')preferences.enabled=saved.enabled
  }catch{}
  let active=false,root,clockAt,position,daylight,spots=[],selected=null,weather=null,pending=null,weatherNote=''
  let playFrame=null,playStart=null,startAt=null,lastPaint=null,resume=null
  const node=name=>root?.querySelector('[data-sun="'+name+'"]')
  const write=()=>{try{localStorage.setItem(STORAGE,JSON.stringify(preferences))}catch{}}

  function daySettings(){
    clockAt=makeBerlinClock(preferences.day)
    position=minute=>solarPosition(clockAt(minute),preferences.latitude,preferences.longitude)
    daylight=daylightHours(position)
    spots=directWindows(getProject(),position,preferences.west)
  }

  function preview(){
    if(!preferences.enabled)return null
    const at=clockAt??makeBerlinClock(preferences.day)
    const sun=position?position(preferences.minute):solarPosition(at(preferences.minute),preferences.latitude,preferences.longitude)
    const atmosphere=weather?.(at(preferences.minute))
    const cloud=atmosphere?.cloud??preferences.cloud
    const height=Math.max(0,Math.sin(sun.elevation*Math.PI/180))
    const direct=height>0?(atmosphere?fraction(atmosphere.direct,850):Math.pow(height,.35)*(1-.94*Math.pow(cloud/100,1.5))):0
    const diffuse=atmosphere?fraction(atmosphere.diffuse,260):.36+cloud/230
    const ambient=sun.elevation<-6?.085:.50+1.04*fraction(height+.11,.61)+diffuse*.46
    return {...sun,vector:modelSunVector(sun,preferences.west),direct,ambient,
      spot:spots.find(spot=>spot.id===selected)?.point}
  }

  function setLight(){applyLight(active?preview():null)}
  function preset(key){
    if(!daylight)daySettings()
    stop(false);resume=null;active=true
    const {rise,set}=daylight
    const times={day:rise!==null&&set!==null?Math.round((rise+set)/2):720,evening:set===null?1080:Math.min(1439,Math.max(0,set-20)),night:0}
    preferences.minute=times[key];preferences.enabled=true
    if(root)node('enabled').checked=true
    tick();write()
  }

  function tick(){
    setLight()
    if(!root)return
    const sun=position(preferences.minute), data=weather?.(clockAt(preferences.minute))
    node('time').value=preferences.minute
    node('time').setAttribute('aria-valuetext',clock(preferences.minute))
    node('hour').textContent=clock(preferences.minute)
    node('sun-position').textContent=sun.elevation<-.833
      ?'Sonne unter dem Horizont'
      :compass(sun.azimuth)+' '+Math.round(sun.azimuth)+'°, '+german.format(sun.elevation)+'° Höhe'
    const at=preferences.minute/1440*280
    node('cursor').setAttribute('x1',String(at))
    node('cursor').setAttribute('x2',String(at))
    const cloud=Math.round(data?.cloud??preferences.cloud)
    node('cloud-label').textContent=cloud+' %'
    node('cloud').value=cloud
    node('weather-note').textContent=data
      ?'Open-Meteo, Stundenwerte außen, '+Math.round(data.direct)+' W/m² direkt-normal, '+Math.round(data.diffuse)+' W/m² diffus.'
      :weatherNote
    node('weather').disabled=Boolean(pending)
    node('weather').textContent=pending?'Wetterdaten werden geladen …':'Wetterdaten laden'
    node('play').textContent=playFrame!==null?'Pause':resume!==null?'Fortsetzen':'24 h abspielen'
    node('play').setAttribute('aria-pressed',String(playFrame!==null))
  }

  function focusSpot(id, fallback){
    daySettings()
    stop(false);resume=null;active=true
    selected=id;preferences.enabled=true
    if(root)node('enabled').checked=true
    const windows=spots.find(spot=>spot.id===id)?.windows??[]
    const longest=[...windows].sort(([a,b],[c,d])=>(d-c)-(b-a))[0]
    if(longest)preferences.minute=Math.round((longest[0]+longest[1])/2)
    else if(fallback!==undefined)preferences.minute=fallback
    drawDay();tick();write()
  }

  function drawDay(){
    if(!root)return
    node('rise').textContent=display(daylight.rise)
    node('set').textContent=display(daylight.set)
    const points=Array.from({length:73},(_,i)=>[280*i/72,37-fraction(position(i*20).elevation,65)*34])
    node('curve').setAttribute('d',points.map(([x,y],i)=>(i?'L':'M')+x.toFixed(1)+' '+y.toFixed(1)).join(' '))
    const month=Number(preferences.day.slice(5,7))-1
    node('climate').textContent='DWD Berlin-Tempelhof im '+dateLabel.format(clockAt(720))+': Ø '+german.format(tempelhofSunHours[month])+' Sonnenstunden täglich im langjährigen Mittel.'
    node('spots').innerHTML=spots.map(({id,label,windows})=>{
      const span=windows.length?windows.map(([from,to])=>clock(from)+'–'+clock(to)).join(', '):'Kein direktes Sonnenfenster im Modell'
      return '<button class="sun-spot" type="button" data-spot="'+id+'" aria-pressed="'+(selected===id)+'"><strong>'+label+'</strong><small>'+span+'</small></button>'
    }).join('')||'<p>Für diesen Grundriss sind keine Drehspots hinterlegt.</p>'
    for(const button of node('spots').querySelectorAll('[data-spot]'))button.onclick=()=>{
      focusSpot(selected===button.dataset.spot?null:button.dataset.spot)
    }
  }

  function stop(save=true){
    if(playFrame!==null)cancelAnimationFrame(playFrame)
    playFrame=playStart=startAt=lastPaint=null
    if(save)write()
  }

  function clearWeather(){
    pending?.abort();pending=null;weather=null;weatherNote=''
  }

  async function getWeather(){
    const url=weatherUrl(preferences.day,preferences.latitude,preferences.longitude)
    if(!url){weatherNote='Für dieses Datum liegt noch keine Vorhersage vor. Die Himmelslage bleibt manuell einstellbar.';tick();return}
    clearWeather()
    const request=new AbortController()
    const timeout=setTimeout(()=>request.abort(),7500)
    pending=request;weatherNote='Gerundete Koordinaten und Datum werden bei Open-Meteo abgefragt.'
    tick()
    try{
      const response=await fetch(url,{signal:request.signal})
      if(!response.ok)throw new Error('Wetterdaten fehlen.')
      const data=await response.json()
      if(pending===request)weather=weatherSeries(data.hourly)
    }catch{
      if(pending===request)weatherNote='Wetterdaten sind gerade nicht verfügbar. Du kannst die Bewölkung manuell setzen.'
    }finally{
      clearTimeout(timeout)
      if(pending===request){pending=null;tick()}
    }
  }

  function animate(now){
    playStart??=now
    if(lastPaint===null||now-lastPaint>=70){
      preferences.minute=Math.min(1439,startAt+Math.floor((now-playStart)*1440/24000))
      lastPaint=now
      tick()
    }
    if(preferences.minute>=1439){resume=null;stop();tick();return}
    playFrame=requestAnimationFrame(animate)
  }

  function mount(element){
    root=element;active=true
    daySettings()
    root.innerHTML=`
      <h3>Sonnenlicht</h3><p>Ortszeit Berlin · Standort unten anpassen</p>
      <div class="sun-time">
        <label class="small-field">Datum <input type="date" data-sun="date" value="${preferences.day}"></label>
        <div class="sun-clock"><strong data-sun="hour"></strong><span data-sun="sun-position"></span></div>
      </div>
      <svg class="sun-curve" viewBox="0 0 280 39" aria-hidden="true" preserveAspectRatio="none">
        <path d="M0 37H280" class="sun-horizon"/><path data-sun="curve" class="sun-path"/><line data-sun="cursor" y1="0" y2="39" class="sun-cursor"/>
      </svg>
      <label class="visually-hidden" for="sun-time-slider">Uhrzeit</label>
      <input type="range" min="0" max="1439" step="1" id="sun-time-slider" data-sun="time">
      <div class="item-actions sun-presets" aria-label="Lichtstimmung">
        <button type="button" class="quiet outline" data-light-time="day">Tag</button>
        <button type="button" class="quiet outline" data-light-time="evening">Abend</button>
        <button type="button" class="quiet outline" data-light-time="night">Nacht</button>
      </div>
      <div class="sun-events"><span>Aufgang <b data-sun="rise"></b></span><span>Untergang <b data-sun="set"></b></span></div>
      <div class="sun-actions">
        <button type="button" data-sun="play" class="primary" aria-pressed="false"></button>
        <label class="sun-check"><input type="checkbox" data-sun="enabled" ${preferences.enabled?'checked':''}> Licht im Modell</label>
      </div>
      <details class="geometry" open>
        <summary>Drehspots</summary>
        <p>Antippen, um den Punkt im Modell zu markieren und zur Lichtzeit zu springen.</p>
        <div data-sun="spots" class="sun-spots"></div>
        <p>Geometrische Zeitfenster bei freiem Himmel. Nachbarhäuser und Bäume fehlen.</p>
      </details>
      <details class="geometry">
        <summary>Wetter und Himmelslage</summary>
        <label class="small-field">Bewölkung <output data-sun="cloud-label"></output><input type="range" min="0" max="100" step="5" data-sun="cloud" value="${preferences.cloud}"></label>
        <button type="button" class="quiet outline" data-sun="weather"></button>
        <p>Beim Laden erhält Open-Meteo Datum und gerundete Koordinaten.</p><p data-sun="weather-note" role="status"></p>
        <p data-sun="climate"></p>
        <p><a class="click-source" href="https://open-meteo.com/en/docs" target="_blank" rel="noopener noreferrer">Wetterquelle</a> <a class="click-source" href="https://www.dwd.de/DWD/klima/beratung/ak/ak_103840_rw.pdf" target="_blank" rel="noopener noreferrer">DWD Klimawerte</a></p>
      </details>
      <details class="geometry">
        <summary>Standort und Ausrichtung</summary>
        <p>Standardort ist Berlin. Gib deine Koordinaten und die Richtung der linken Außenwand ein. 0° = Norden, 90° = Osten. Die Uhr zeigt Berliner Ortszeit.</p>
        <div class="inline-fields two">
          <label class="small-field">Breitengrad <input type="number" step=".0001" min="-89.9" max="89.9" value="${preferences.latitude}" data-sun="latitude"></label>
          <label class="small-field">Längengrad <input type="number" step=".0001" min="-180" max="180" value="${preferences.longitude}" data-sun="longitude"></label>
        </div>
        <label class="small-field">Azimut der Westfläche in Grad <input type="number" min="0" max="360" step="1" value="${preferences.west}" data-sun="west"></label>
        <p>Die Helligkeit ist relativ. Für Innenraum-Lux fehlen Glaswerte und ein Aufmaß der Umgebung.</p>
        <p><a class="click-source" href="https://gml.noaa.gov/grad/solcalc/solareqns.PDF" target="_blank" rel="noopener noreferrer">Sonnenrechnung</a></p>
      </details>`
    node('date').onchange=e=>{
      if(!isDay(e.target.value)){e.target.value=preferences.day;return}
      stop(false);resume=null;clearWeather();preferences.day=e.target.value;daySettings();drawDay();tick();write()
    }
    node('time').oninput=e=>{active=true;stop(false);resume=null;preferences.minute=e.target.valueAsNumber;tick();write()}
    node('cloud').oninput=e=>{active=true;clearWeather();preferences.cloud=e.target.valueAsNumber;tick();write()}
    node('enabled').onchange=e=>{preferences.enabled=e.target.checked;tick();write()}
    node('weather').onclick=getWeather
    for(const button of root.querySelectorAll('[data-light-time]'))button.onclick=()=>preset(button.dataset.lightTime)
    node('play').onclick=()=>{
      if(playFrame!==null){resume=preferences.minute;stop()}
      else{
        preferences.enabled=true;node('enabled').checked=true
        startAt=resume??0;preferences.minute=startAt;resume=null
        playFrame=requestAnimationFrame(animate)
      }
      tick()
    }
    for(const [key,min,max] of [['latitude',-89.9,89.9],['longitude',-180,180],['west',0,360]]){
      node(key).onchange=e=>{
        const value=e.target.valueAsNumber
        if(!between(value,min,max)){e.target.value=preferences[key];return}
        stop(false)
        if(key!=='west')clearWeather()
        preferences[key]=value;daySettings();drawDay();tick();write()
      }
    }
    drawDay();tick()
  }

  function unmount(){
    if(!root)return
    root=null
    if(playFrame!==null)stop()
  }
  return {mount,unmount,preview,preset,focusSpot,dispose(){unmount();clearWeather()},pause(){stop(false);active=false},refresh:()=>{if(active){daySettings();tick()}}}
}
