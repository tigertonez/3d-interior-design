import {appendRoom,emptyApartment} from './apartment.mjs'
import {newId} from './model.mjs'
import {photoPicker} from './photo-picker.mjs'

const sides=['Oben','Rechts','Unten','Links']
const instructions=`
  <ol class="guide-list">
    <li><b>Grundriss und Maße</b> Zeichne eine Skizze von oben. Miss pro Raum von Innenwand zu Innenwand und vom Boden zur Decke. Notiere Wandstärken und bei Schrägen die Höhe an zwei Stellen samt Abstand.</li>
    <li><b>Fenster und Türen</b> Notiere Breite, Höhe und Abstand der Mitte zur Wandecke. Miss beim Fenster auch vom Boden bis zur Unterkante. Die Vorschau setzt Öffnungen zunächst mittig.</li>
    <li><b>Fotos oder Video</b> Fotografiere bei Tageslicht aus jeder Ecke, dazu Böden und Oberflächen. Filme alternativ langsam von Raum zu Raum. Benenne Dateien nach Raum und Blickrichtung.</li>
    <li><b>LiDAR oder RoomPlan</b> Scanne Wände, Ecken und Öffnungen vollständig. Vergleiche mindestens ein langes Wandmaß mit dem Maßband und übertrage die Maße ins Formular.</li>
  </ol>
  <p>Fotos, Scans und Videos dienen zum Nachschauen. Nur eingegebene Maße, Studio-JSON und OpenPlan3D-JSON mit einer Ebene erzeugen hier ein Modell.</p>`
const fields=(name,label,value,min,max)=>`<label class="small-field">${label}<span class="input-shell"><input name="${name}" type="number" step="0.1" required min="${min}" max="${max}" value="${value}"><span class="unit">cm</span></span></label>`
const options=(selected)=>sides.map((s,i)=>`<option value="${i}" ${selected===i?'selected':''}>${s}</option>`).join('')
export function setupPanel({dialog,openDialog,esc,icon,miniPlan,create,extend,saveFiles,download,importFile}){
  const find=s=>dialog.querySelector(s)
  function picker(options){
    return photoPicker({dialog,host:find('[data-picker]'),esc,icon,download,...options})
  }
  function guide(p,roomId){
    openDialog('Fotos & Aufmaß',`<div class="guide">
      <div class="setup-body"><section><div data-picker></div></section>
        <section><h3>${esc(p.name)}</h3>${instructions}</section></div>
      <footer class="asset-edit-footer"><div data-error role="alert"></div><div class="dialog-foot"><button class="primary" data-save>Speichern</button></div></footer></div>`,true)
    const btn=find('[data-save]'),error=find('[data-error]')
    const photos=picker({initial:p.references,onBusy:value=>btn.disabled=value})
    photos.setRooms(p.rooms,roomId)
    btn.onclick=async()=>{
      btn.disabled=true;find('[data-picker]').inert=true
      try{
        const refs=await photos.save(p)
        if(btn.isConnected&&dialog.open&&saveFiles(refs))dialog.close()
      }catch(e){error.textContent=e.message}
      finally{btn.disabled=false;if(btn.isConnected)find('[data-picker]').inert=false}
    }
  }
  function start(existing){
    const extending=!!existing,steps=[],drafts=[]
    let base=existing,preview,busy=false,roomId
    openDialog(extending?'Raum hinzufügen':'Neue Wohnung',`<form id="flat-form">
      <div class="setup-body">
        <section>
          ${extending?'':`<label class="small-field">Wohnungsname<input name="title" maxlength="80" required autofocus value="Meine Wohnung"></label>
          <div class="inline-fields two">${fields('height','Deckenhöhe',260,190,600)}${fields('thickness','Wandstärke',12,5,60)}</div>`}
          <div data-room></div>
          <p>Die Beispielmaße sind geschätzt. Miss innen von Wand zu Wand. Fotos helfen dir beim Einrichten, die Maße bestimmen das 3D-Modell.</p>
          <details class="geometry"><summary>${icon('ruler')} Tipps zum Aufmaß</summary>${instructions}</details>
          ${extending?'':`<button type="button" data-import class="quiet">${icon('upload')} Studio- oder OpenPlan3D-JSON öffnen</button>`}
        </section>
        <section class="setup-media">
          <div data-picker></div>
          <div class="setup-plan"><div data-plan></div><div data-count></div></div>
        </section>
      </div>
      <footer class="asset-edit-footer"><p data-error role="alert"></p><div class="dialog-foot">
        <button type="button" class="quiet" data-back>Abbrechen</button>
        <button type="button" class="quiet outline" data-next>${icon('plus')} Weiterer Raum</button>
        <button class="primary" type="submit">${extending?'Übernehmen':'Wohnung erstellen'}</button>
      </div></footer></form>`,true)
    const form=find('form'),control=name=>form.elements.namedItem(name)
    const value=name=>control(name).value
    const mm=name=>Math.round(control(name).valueAsNumber*10)
    const error=find('[data-error]'),next=find('[data-next]'),back=find('[data-back]'),submit=find('[type=submit]')
    function controls(){
      next.disabled=submit.disabled=busy||!preview
      back.disabled=busy
    }
    const photos=picker({
      initial:existing?.references,
      onBusy(value){busy=value;controls()},
      applyDimensions(width,depth){
        control('width').value=width;control('depth').value=depth
        control('source').value='estimate';update()
      }
    })
    if(!extending)find('[data-import]').onclick=()=>{dialog.close();importFile()}
    function update(){
      error.textContent='';preview=null
      try{
        const source=value('source')
        preview=appendRoom(base??emptyApartment(value('title'),mm('height'),mm('thickness'),source),{
          name:value('room'),width:mm('width'),depth:mm('depth'),source,
          anchor:base?value('anchor'):undefined,side:base?Number(value('side')):1,offset:base?mm('offset'):0,
          windowSide:Number(value('window')),door:control('door').checked
        })
        preview.rooms.at(-1).id=roomId
      }catch(e){error.textContent=e.message}
      const p=preview??base
      find('[data-plan]').innerHTML=p?miniPlan(p):''
      if(preview)find('[data-plan] [data-map-room]:last-of-type')?.classList.add('focused')
      find('[data-count]').textContent=p?p.rooms.map(r=>r.name).join(' · '):'Vorschau'
      controls()
    }
    function renderStep(previous){
      const index=(base?.rooms.length??0)+1
      const draft=drafts[steps.length]??={id:newId()}
      roomId=draft.id
      previous??=draft.values
      if(!extending)for(const name of ['title','height','thickness'])control(name).disabled=!!base
      find('[data-room]').innerHTML=`<h3>Raum ${index}</h3>
        <label class="small-field">Raumname<input name="room" required maxlength="80" value="${['Wohnzimmer','Schlafzimmer','Küche','Bad'][index-1]??'Raum '+index}"></label>
        <div class="inline-fields two">${fields('width','Innenbreite',base?350:500,80,2500)}${fields('depth','Tiefe',400,80,2500)}</div>
        ${base?`<div class="inline-fields two"><label class="small-field">Neben<select name="anchor">${base.rooms.map(r=>`<option value="${esc(r.id)}" ${r===base.rooms.at(-1)?'selected':''}>${esc(r.name)}</option>`).join('')}</select></label>
          <label class="small-field">Auf der Seite<select name="side">${options(1)}</select></label></div>
          ${fields('offset','Versatz entlang der Wand',0,-2500,2500)}
          <p>Positive Werte verschieben nach unten oder rechts.</p>`:''}
        <div class="inline-fields two">
          <label class="small-field">Fenster<select name="window"><option value="-1">Kein Fenster</option>${options(0)}</select></label>
          <label class="small-field">Maßquelle<select name="source"><option value="estimate">Geschätzt</option><option value="manual">Gemessen</option><option value="scan">Scan</option></select></label>
        </div>
        <label class="sun-check"><input type="checkbox" name="door" checked>${base?'Verbindungstür':'Eingang an der unteren Wand'}</label>`
      if(previous)for(const [name,v] of Object.entries(previous)){
        if(name==='door')control(name).checked=v
        else if(name!=='references'&&control(name)){
          const input=control(name)
          if(input.tagName!=='SELECT'||[...input.options].some(o=>o.value===v))input.value=v
        }
      }
      back.textContent=steps.length?'Zurück':'Abbrechen'
      photos.setRooms([...(base?.rooms??[]),{id:roomId,name:value('room')}],roomId)
      dialog.scrollTop=0;update()
    }
    form.oninput=event=>{
      if(event.target.closest('[data-picker]'))return
      if(event.target.name==='room')photos.rename(roomId,value('room'))
      if(event.target.name==='side'&&Number(value('window'))===(Number(value('side'))+2)%4){
        control('window').value=value('side')
      }
      update()
    }
    function remember(){
      const values=Object.fromEntries(new FormData(form))
      delete values.references
      drafts[steps.length].values={...values,door:control('door').checked}
    }
    next.onclick=()=>{
      if(busy||!preview||!form.reportValidity())return
      remember();steps.push(base)
      base=preview;renderStep()
    }
    back.onclick=()=>{
      if(!steps.length){dialog.close();return}
      remember();base=steps.pop();renderStep()
    }
    form.onsubmit=async event=>{
      event.preventDefault()
      if(busy||!preview)return
      const result=preview
      busy=true;controls();form.inert=true
      try{
        result.references=await photos.save(result)
        if(!dialog.open||!submit.isConnected)return
        if(extending?extend(result):create(result))dialog.close()
      }catch(e){error.textContent=e.message}
      finally{busy=false;controls();form.inert=false}
    }
    renderStep()
  }
  return {start,guide}
}
