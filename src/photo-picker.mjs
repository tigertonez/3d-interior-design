import {readFile,storeReferences} from './inventory-files.mjs'
import {photoMime,planDepth,prepareReference} from './photo-import.mjs'

const roles={room:'Raumansicht',detail:'Detail',plan:'Grundriss',other:'Sonstiges'}
const limits='48 Dateien · je 32 MiB · 128 MiB inkl. Möbel'
const printable=cm=>cm.toLocaleString('de-DE',{maximumFractionDigits:1})+' cm'
const mimeList='image/jpeg,image/png,image/webp,image/gif,image/avif,.heic,.heif,video/*,.pdf,.usdz,.usd,.obj,.ply,.glb,.json,.e57'

export function photoPicker({dialog,host,esc,icon,download,initial=[],onBusy,applyDimensions}){
  const entries=initial.map(ref=>({ref:{...ref}}))
  const urls=new Set()
  let current='',rooms=[],busy=false,closed=false,viewer
  host.classList.add('photo-picker')
  host.innerHTML=`
    <div class="picker-title"><h3>Fotos & Grundriss</h3><span data-total></span></div>
    <div class="room-drop">
      <label class="file-action pick-main">
        ${icon('upload')}<strong>Fotos oder Dateien auswählen</strong>
        <span data-drop-text>Hierher ziehen oder einfügen</span>
        <input type="file" name="references" accept="${mimeList}" multiple aria-label="Wohnungsfotos oder Grundriss auswählen">
      </label>
      <label class="file-action camera-pick">${icon('camera')} Foto aufnehmen
        <input type="file" accept="image/*" capture="environment" aria-label="Foto aufnehmen">
      </label>
    </div>
    <p class="picker-hint">Fotografiere bei Tageslicht aus jeder Ecke in den Raum.${applyDimensions?' Hast du einen maßstäblichen Plan als Bild? Wähle dafür „Grundriss“, um die Raumtiefe zu schätzen.':''}</p>
    <div data-progress role="status"></div>
    <div data-file-error role="alert"></div>
    <div data-files></div>
    <div class="local-note">${icon('check')}<span>Bleibt auf diesem Gerät. Im Projektexport enthalten.<small>${limits}</small></span></div>`
  const el=sel=>host.querySelector(sel),list=el('[data-files]'),zone=el('.room-drop')
  const error=el('[data-file-error]'),status=el('[data-progress]')
  function forget(entry){
    if(entry.url){URL.revokeObjectURL(entry.url);urls.delete(entry.url)}
  }
  dialog.addEventListener('close',()=>{
    closed=true;viewer?.close()
    for(const url of urls)URL.revokeObjectURL(url)
    urls.clear()
  },{once:true})
  const get=entry=>entry.file??readFile(entry.ref.id)
  async function thumbnail(entry,img){
    try{
      const blob=await get(entry)
      if(!img.isConnected||closed)return
      if(!blob||!photoMime.test(blob.type))throw new Error()
      if(!entry.url){entry.url=URL.createObjectURL(blob);urls.add(entry.url)}
      img.src=entry.url
      await img.decode()
      if(img.isConnected)img.closest('button').disabled=false
    }catch{
      if(img.isConnected)img.parentNode.textContent='Keine Vorschau'
    }
  }
  function show(entry,measure){
    const ref=entry.ref
    viewer=document.createElement('dialog')
    const panel=viewer
    panel.className='dialog photo-viewer'
    panel.setAttribute('aria-label',measure?'Raum im Grundriss markieren':'Foto ansehen')
    panel.innerHTML=`<header class="dialog-header"><h2>${measure?'Raum im Grundriss markieren':esc(ref.name)}</h2>
      <button type="button" class="icon-button" aria-label="Vorschau schließen" data-dismiss>${icon('x')}</button></header>
      ${measure?`<p>Nur für gerade, maßstäbliche Grundrisse. Tippe zwei diagonal gegenüberliegende Innenecken des Raums an. Gib die waagerechte Innenbreite ein.</p>`:''}
      <div class="photo-frame"><div class="photo-paper"><img src="${entry.url}" alt="${esc(ref.name)}" draggable="false"><div data-box hidden></div></div></div>
      ${measure?`<div class="plan-controls"><label class="small-field">Bekannte Breite in cm<input type="number" inputmode="decimal" min="80" max="2500" step="0.1" placeholder="z. B. 420" data-span></label>
        <output aria-live="polite"></output><button type="button" class="quiet" data-reset>Neu markieren</button><button type="button" class="primary" data-accept disabled>Maße übernehmen</button></div>`
        :`<p>${esc(ref.note??'')}</p>`}`
    document.body.append(panel)
    panel.addEventListener('close',()=>panel.remove(),{once:true})
    const find=selector=>panel.querySelector(selector)
    find('[data-dismiss]').onclick=()=>panel.close()
    panel.showModal()
    if(!measure)return
    const paper=find('.photo-paper'),img=find('img'),rect=find('[data-box]'),field=find('[data-span]'),accept=find('[data-accept]')
    paper.classList.add('mark-plan')
    let points=[],depth
    function update(){
      rect.hidden=!points.length
      if(points.length){
        const [a,b=a]=points
        rect.classList.toggle('opposite',(a[0]-b[0])*(a[1]-b[1])<0)
        Object.assign(rect.style,{left:Math.min(a[0],b[0])*100+'%',top:Math.min(a[1],b[1])*100+'%',
          width:Math.abs(a[0]-b[0])*100+'%',height:Math.abs(a[1]-b[1])*100+'%'})
      }
      accept.disabled=true
      try{
        depth=planDepth(points,img.naturalWidth,img.naturalHeight,field.valueAsNumber)
        find('output').textContent='Geschätzte Tiefe '+printable(depth)
        accept.disabled=false
      }catch(e){find('output').textContent=points.length===1?'Jetzt die gegenüberliegende Ecke.':e.message}
    }
    paper.onclick=event=>{
      const b=img.getBoundingClientRect()
      if(points.length===2)points=[]
      points.push([(event.clientX-b.left)/b.width,(event.clientY-b.top)/b.height])
      update()
    }
    field.oninput=update
    find('[data-reset]').onclick=()=>{points=[];update()}
    accept.onclick=()=>{
      applyDimensions(field.valueAsNumber,depth)
      delete ref.roomId;ref.role='plan'
      panel.close();paint()
      status.textContent='Maße aus dem Plan übernommen. Bitte vor Ort prüfen.'
    }
    update()
  }
  function roomOptions(select,chosen){
    select.replaceChildren(new Option('Ganze Wohnung',''))
    for(const r of rooms)select.add(new Option(r.name||'Neuer Raum',r.id))
    select.value=rooms.some(r=>r.id===chosen)?chosen:''
  }
  function paint(){
    list.replaceChildren()
    el('[data-total]').textContent=entries.length?entries.length+' / 48':'Optional'
    const ordered=entries.slice().sort((a,b)=>Number(b.ref.roomId===current)-Number(a.ref.roomId===current))
    for(const entry of ordered){
      const ref=entry.ref,photo=ref.kind==='photo'
      const card=document.createElement('div')
      card.className='room-photo'
      card.innerHTML=`<div class="photo-line">
        ${photo?`<button type="button" disabled class="photo-thumb" aria-label="Foto vergrößern · ${esc(ref.name)}"><img alt="${esc(ref.name)}"></button>`:`<div class="doc-thumb">${icon('upload')}</div>`}
        <div class="photo-caption"><button type="button" class="file-link" title="Datei speichern">${esc(ref.name)}</button>
          <select aria-label="Zuordnung von ${esc(ref.name)}" data-assign></select></div>
        <button type="button" class="icon-button" data-remove aria-label="Entfernen · ${esc(ref.name)}">${icon('x')}</button></div>
        <div class="photo-meta">
          <select aria-label="Motiv von ${esc(ref.name)}" data-role>${Object.entries(roles).map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select>
          <input type="text" aria-label="Notiz zu ${esc(ref.name)}" maxlength="240" value="${esc(ref.note)}" placeholder="Notiz, z. B. Blick zum Balkon">
        </div>
        ${photo&&applyDimensions?`<button type="button" class="quiet mark-action" disabled>${icon('ruler')} Raum im Grundriss messen</button>`:''}`
      list.append(card)
      const find=selector=>card.querySelector(selector),assign=find('[data-assign]'),role=find('[data-role]')
      roomOptions(assign,ref.roomId)
      assign.onchange=()=>{if(assign.value)ref.roomId=assign.value;else delete ref.roomId}
      role.value=ref.role??(photo?'room':'other')
      const mark=find('.mark-action')
      if(mark)mark.hidden=role.value!=='plan'
      role.onchange=()=>{
        ref.role=role.value
        if(ref.role==='plan'){delete ref.roomId;assign.value=''}
        if(mark)mark.hidden=ref.role!=='plan'
      }
      find('input').oninput=e=>{ref.note=e.target.value}
      find('[data-remove]').onclick=()=>{
        forget(entry);entries.splice(entries.indexOf(entry),1);error.textContent=status.textContent='';paint()
      }
      find('.file-link').onclick=async()=>{
        try{
          const blob=await get(entry)
          if(!blob)throw new Error('Diese Datei fehlt auf dem Gerät.')
          download(blob,ref.name)
        }catch(e){error.textContent=e.message}
      }
      if(photo){
        const zoom=find('.photo-thumb')
        thumbnail(entry,find('img')).then(()=>{if(mark)mark.disabled=zoom.disabled})
        zoom.onclick=()=>show(entry,false)
        if(mark)mark.onclick=()=>show(entry,true)
      }
    }
  }
  async function load(files){
    if(!files.length||busy||closed)return
    busy=true;onBusy(true)
    const problems=[]
    error.textContent=''
    try{
      for(const [index,file] of files.entries()){
        if(entries.length>=48){problems.push('Maximal 48 Dateien. Weitere Dateien wurden übersprungen.');break}
        status.textContent='Datei '+(index+1)+' von '+files.length+' wird vorbereitet …'
        const key=JSON.stringify([file.name,file.size,file.lastModified])
        if(entries.some(entry=>entry.key===key)){problems.push(file.name+' ist bereits ausgewählt.');continue}
        try{
          const {file:copy,kind}=await prepareReference(file)
          if(closed)return
          const plan=/grundri(ss|ß)|floor[ _-]?plan|\.pdf$/i.test(file.name)
          entries.push({key,file:copy,ref:{name:copy.name,kind,role:plan?'plan':kind==='photo'?'room':'other',...current&&!plan?{roomId:current}:{}}})
        }catch(e){problems.push(file.name+' · '+e.message)}
      }
      status.textContent=''
      error.textContent=problems.join(' ')
      paint()
    }finally{
      busy=false
      if(!closed)onBusy(false)
    }
  }
  for(const input of host.querySelectorAll('input[type=file]')){
    input.onchange=()=>{const files=Array.from(input.files);input.value='';load(files)}
  }
  zone.ondragover=e=>{e.preventDefault();e.stopPropagation();zone.classList.add('drag-over')}
  zone.ondragleave=()=>zone.classList.remove('drag-over')
  zone.ondrop=e=>{e.preventDefault();e.stopPropagation();zone.classList.remove('drag-over');load(Array.from(e.dataTransfer.files))}
  const paste=e=>{
    const incoming=Array.from(e.clipboardData?.files??[])
    if(!incoming.length)return
    e.preventDefault();load(incoming)
  }
  dialog.addEventListener('paste',paste)
  dialog.addEventListener('close',()=>dialog.removeEventListener('paste',paste),{once:true})
  return {
    setRooms(next,id){
      rooms=next;current=id??''
      paint()
    },
    rename(id,name){
      const room=rooms.find(r=>r.id===id)
      if(room)room.name=name
      for(const select of list.querySelectorAll('[data-assign]')){
        for(const option of select.options)if(option.value===id)option.textContent=name||'Neuer Raum'
      }
    },
    async save(p){
      if(busy)throw new Error('Warte kurz, bis alle Fotos vorbereitet sind.')
      const ids=new Set(p.rooms.map(r=>r.id))
      return storeReferences(entries.map(entry=>{
        const ref={...entry.ref}
        if(!ids.has(ref.roomId))delete ref.roomId
        return {...entry,ref}
      }),p.assets)
    },
  }
}
