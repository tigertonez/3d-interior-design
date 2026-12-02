import {categories,categoryOf,defaultLight,defaultPlant,distributions,growthForms,inventoryStatus,kinds,lampMount,lampTypes,leafForms,mounts,properties,species,statuses,textures} from './inventory.mjs'
import {evidenceNames,newId} from './model.mjs'

const powerStates={solid:'Volle Kollision',rug:'Teppich unter Möbeln',none:'Ohne Körperkollision'}
const surfaceNames={round:'Rund',square:'Eckig'}
const provenance=['manufacturer','profile','manual','photo','scan','estimate','generic','seller']
export function inventoryEditor(form,existing,esc){
  const kind=existing?.kind??'box'
  const options=(values,current)=>Object.entries(values).map(([k,v])=>
    `<option value="${esc(k)}"${k===String(current)?' selected':''}>${esc(v)}</option>`).join('')
  const select=(name,label,values,value)=>`<label class="small-field">${label}<select name="${name}">${options(values,value)}</select></label>`
  const input=(name,label,value,attrs='')=>`<label class="small-field">${label}<input name="${name}" value="${esc(value)}" ${attrs}></label>`
  const number=(name,label,value,min,max,step=1)=>input(name,label,value,`type="number" min="${min}" max="${max}" step="${step}" required`)
  const check=(name,label,value)=>`<label class="sun-check"><input name="${name}" type="checkbox"${value?' checked':''}> ${label}</label>`
  const grid=content=>`<div class="inline-fields two">${content}</div>`
  const section=(label,content)=>`<details class="geometry"><summary>${label}</summary>${content}</details>`
  form.innerHTML=grid(select('acquisition','Anschaffungsstatus',statuses,existing?inventoryStatus(existing):'planned')+
      select('category','Kategorie',categories,existing?categoryOf(existing):'other')+
      select('kind','Geometrie',Object.hasOwn(kinds,kind)?kinds:{...kinds,[kind]:kind},kind)+
      input('manufacturer','Hersteller',existing?.manufacturer,'maxlength="180"')+
      input('model','Modell / Artikelnummer',existing?.model,'maxlength="180"')+
      input('measureReference','Quelle für neue Maße',existing?.measureReference,'maxlength="280" placeholder="z. B. Foto, Aufmaß, Datenblatt"'))+
    '<div data-physical-controls></div>'
  let currentKind=kind, lightProfile=existing?.light?.ies??''
  const body=form.querySelector('[data-physical-controls]')
  const get=name=>form.querySelector(`[name="${name}"]`)
  const val=name=>get(name).value
  const num=name=>get(name).valueAsNumber
  const checked=name=>get(name).checked
  let notify=()=>{}
  const row=(part,isSurface)=>{
    const name=input('partName','Name',part.name,'required maxlength="180"')
    const fields=isSurface?
      number('height','Höhe (%)',Math.round(part.height*1000)/10,0,100,.1)+
      number('width','Breite (%)',Math.round(part.halfWidth*2000)/10,2,100,.1)+
      number('depth','Tiefe (%)',Math.round(part.halfDepth*2000)/10,2,100,.1)+
      number('offset','Versatz nach vorn (%)',Math.round(part.offset*1000)/10,-49,49,.1):
      select('partType','Bauteil',{door:'Drehflügel',drawer:'Auszug'},part.type)+number('reach','Öffnungsweite (mm)',part.reach,0,6000)
    return `<div class="component-row" data-component="${esc(part.id)}">${grid(name+fields)}<button type="button" class="quiet" data-remove-component>Entfernen</button></div>`
  }
  function editLight(config){
    const {type,lumens,kelvin,angle,pitch,yaw,distribution,brightness,x,y,z,on,shadows,dimmable,accuracy,source}=config
    return grid(select('lightType','Bauform',lampTypes,type)+
      select('distribution','Lichtverteilung',distributions,distribution)+number('lumens','Lichtstrom (lm)',lumens,1,50000)+
      number('kelvin','Farbtemperatur (K)',kelvin,1600,15000)+number('angle','Öffnungswinkel (°)',angle,4,170)+
      number('pitch','Neigung ab oben (°)',pitch,0,180)+number('yaw','Drehung ab vorn (°)',yaw,-360,360)+
      number('brightness','Helligkeit (%)',brightness,0,100)+number('lightX','Quellposition X (%)',Math.round(x*1000)/10,-100,100,.1)+
      number('lightY','Quellposition Höhe (%)',Math.round(y*1000)/10,0,100,.1)+number('lightZ','Quellposition Z (%)',Math.round(z*1000)/10,-100,100,.1)+
      select('lightAccuracy','Genauigkeit',Object.fromEntries(provenance.map(k=>[k,evidenceNames[k]])),accuracy))+
      input('lightSource','Quelle / Profilname',source,'maxlength="1000"')+
      grid(check('on','Standardmäßig an',on)+check('shadows','Wirft Schatten',shadows)+check('dimmable','Dimmbar',dimmable))+
      '<label class="small-field">IES-Profil <input name="ies" type="file" accept=".ies,text/plain"></label>'+
      `<div class="item-actions"><span data-ies-note>${config.ies?'IES-Profil hinterlegt':'Abstrahlung nach den eingestellten Werten'}</span><button type="button" class="quiet" data-clear-ies${config.ies?'':' hidden'}>Profil entfernen</button></div>`
  }
  function editPlant(p){
    return grid(select('species','Art',Object.fromEntries(Object.entries(species).map(([k,v])=>[k,v.name])),p.species)+
      select('leafForm','Blattform',leafForms,p.leafForm??'natural')+select('growth','Wuchsform',growthForms,p.growth??'natural')+
      number('density','Blattdichte (%)',p.density,10,100)+number('leafScale','Blattgröße (%)',p.leafScale,25,200)+
      input('leafColor','Blattfarbe',p.leafColor,'type="color"')+select('potShape','Topfform',surfaceNames,p.potShape)+
      input('potColor','Topffarbe',p.potColor,'type="color"')+input('potMaterial','Topfmaterial',p.potMaterial,'maxlength="180"')+
      number('potWidth','Topfbreite (%)',p.potWidth,10,100)+number('potHeight','Topfhöhe (%)',p.potHeight,5,85))+
      `<p data-plant-needs>${esc(species[p.species].needs)}</p>`
  }
  function physicalControls(asset){
    const p=properties(asset)
    body.innerHTML=section('Material und Kollision',grid(input('color','Farbe',asset.color??'#b89572','type="color"')+
      input('material','Material',p.material,'maxlength="180"')+select('texture','Textur',textures,p.texture)+
      number('roughness','Rauheit (%)',Math.round(p.roughness*1000)/10,0,100,.1)+
      number('metalness','Metallanteil (%)',Math.round(p.metalness*1000)/10,0,100,.1)+
      number('opacity','Deckkraft (%)',Math.round(p.opacity*1000)/10,0,100,.1)+
      select('collision','Kollision',powerStates,p.collision)+select('mounting','Bevorzugte Montage',mounts,p.mounting)+
      number('fitX','Kollisionsbreite (%)',p.fit[0],1,100)+number('fitZ','Kollisionstiefe (%)',p.fit[1],1,100)+
      number('fitY','Kollisionshöhe (%)',p.fit[2],1,100)+number('clearance','Freiraum vorn (mm)',p.clearance,0,6000))+
      (['rug','canvas'].includes(asset.kind)?check('photoTexture','Vorschaubild als Oberflächentextur',p.photoTexture):''))+
      section('Ablageflächen und bewegliche Teile',
        '<h4>Ablageflächen</h4><div data-parts="surfaces">'+p.surfaces.map(v=>row(v,true)).join('')+
        '</div><button type="button" class="quiet outline" data-add-part="surfaces">Ablage hinzufügen</button>'+
        '<h4>Bewegliche Teile</h4><div data-parts="components">'+p.components.map(v=>row(v,false)).join('')+
        '</div><button type="button" class="quiet outline" data-add-part="components">Bauteil hinzufügen</button>')+
      (asset.kind==='lamp'?section('Leuchte und Lichtverteilung',editLight(asset.light??defaultLight())):'')+
      (asset.kind==='plant'?section('Pflanze und Topf',editPlant(asset.plant??defaultPlant())):'')
  }
  function setKind(newKind,record={}){
    if(!Object.hasOwn(kinds,newKind)&&newKind!==kind)return
    currentKind=newKind;get('kind').value=newKind
    get('category').value=categoryOf({kind:newKind,category:record.category})
    lightProfile=record.light?.ies??''
    physicalControls({...record,kind:newKind})
  }
  form.addEventListener('click',e=>{
    const add=e.target.closest('[data-add-part]'), remove=e.target.closest('[data-remove-component]')
    if(remove)remove.closest('[data-component]').remove()
    if(add){
      const group=body.querySelector(`[data-parts="${add.dataset.addPart}"]`)
      if(group.children.length>=8){notify('Bis zu acht Einträge pro Gruppe.',true);return}
      const surface=add.dataset.addPart==='surfaces'
      group.insertAdjacentHTML('beforeend',row(surface?{id:newId(),name:'Ablage',height:1,halfWidth:.45,halfDepth:.45,offset:0}:
        {id:newId(),name:'Auszug',type:'drawer',reach:400},surface))
    }
    if(e.target.closest('[data-clear-ies]')){
      lightProfile='';body.querySelector('[data-ies-note]').textContent='Abstrahlung nach den eingestellten Werten'
      e.target.closest('button').hidden=true
    }
  })
  form.addEventListener('change',e=>{
    const name=e.target.name
    if(name==='kind')setKind(val('kind'))
    if(name==='species'){
      get('leafColor').value=species[val('species')].color
      body.querySelector('[data-plant-needs]').textContent=species[val('species')].needs
    }
    if(name==='lightType'){
      const l=defaultLight(val('lightType'))
      get('mounting').value=lampMount(l.type)
      for(const key of ['lumens','kelvin','angle','pitch','yaw','distribution'])get(key).value=l[key]
      for(const axis of ['x','y','z'])get('light'+axis.toUpperCase()).value=l[axis]*100
    }
  })
  physicalControls(existing??{kind})
  function readRows(group,fn){
    return [...body.querySelectorAll(`[data-parts="${group}"] [data-component]`)].map(el=>{
      const value=key=>el.querySelector(`[name="${key}"]`).value
      return {id:el.dataset.component,name:value('partName').trim(),...fn(value)}
    })
  }
  function read(){
    const result={acquisition:val('acquisition'),category:val('category'),manufacturer:val('manufacturer').trim(),model:val('model').trim(),
      measureReference:val('measureReference').trim(),kind:currentKind,color:val('color'),
      physical:{material:val('material').trim(),texture:val('texture'),roughness:num('roughness')/100,metalness:num('metalness')/100,
        opacity:num('opacity')/100,collision:val('collision'),mounting:val('mounting'),fit:[num('fitX'),num('fitZ'),num('fitY')],clearance:num('clearance'),
        surfaces:readRows('surfaces',v=>({height:+v('height')/100,halfWidth:+v('width')/200,halfDepth:+v('depth')/200,offset:+v('offset')/100})),
        components:readRows('components',v=>({type:v('partType'),reach:+v('reach')})),photoTexture:get('photoTexture')?.checked??false}}
    if(currentKind==='lamp')result.light={type:val('lightType'),lumens:num('lumens'),kelvin:num('kelvin'),angle:num('angle'),pitch:num('pitch'),
      yaw:num('yaw'),distribution:val('distribution'),brightness:num('brightness'),x:num('lightX')/100,y:num('lightY')/100,z:num('lightZ')/100,
      on:checked('on'),shadows:checked('shadows'),dimmable:checked('dimmable'),source:val('lightSource').trim(),accuracy:val('lightAccuracy'),ies:lightProfile}
    if(currentKind==='plant')result.plant={species:val('species'),density:num('density'),leafScale:num('leafScale'),leafForm:val('leafForm'),growth:val('growth'),leafColor:val('leafColor'),
      potShape:val('potShape'),potColor:val('potColor'),potMaterial:val('potMaterial').trim(),potWidth:num('potWidth'),potHeight:num('potHeight')}
    return result
  }
  function setProfile(text,file,hasBacklight){
    lightProfile=text
    body.querySelector('[data-ies-note]').textContent=file.name+(hasBacklight?' (Vorschau auf den wirksamen Lichtkegel begrenzt)':'')
    body.querySelector('[data-clear-ies]').hidden=false
    get('lightSource').value=file.name.slice(0,1000)
    get('lightAccuracy').value='profile'
  }
  return {read,setKind,setProfile,onNotice:fn=>{notify=fn}}
}
