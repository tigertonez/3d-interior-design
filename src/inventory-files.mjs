import {newId} from './model.mjs'

export const fileLimit=32*1024*1024
const exportLimit=128*1024*1024
let opening
function openFiles(){
  if(!opening)opening=new Promise((resolve,reject)=>{
    const request=indexedDB.open('first-floor-studio-files',1)
    request.onupgradeneeded=()=>request.result.createObjectStore('attachments')
    request.onsuccess=()=>resolve(request.result)
    request.onerror=()=>reject(new Error('Der lokale Dateispeicher ist nicht verfügbar.'))
  })
  return opening
}
async function fileOperation(mode,work){
  const db=await openFiles()
  return new Promise((resolve,reject)=>{
    const txn=db.transaction('attachments',mode), result=work(txn.objectStore('attachments'))
    txn.oncomplete=()=>resolve(result?.result)
    txn.onabort=txn.onerror=()=>reject(new Error('Die Datei konnte lokal nicht verarbeitet werden.'))
  })
}
export const readFile=id=>fileOperation('readonly',store=>store.get(id))
export async function storeFile(file,kind){
  if(file.size===0||file.size>fileLimit)throw new Error('Eine Referenzdatei darf bis zu 32 MiB groß sein.')
  const id=newId()
  await fileOperation('readwrite',store=>store.put(file,id))
  return {id,kind,name:file.name.slice(0,180)}
}
const allFiles=project=>[...(project.references??[]),...project.assets.flatMap(a=>a.files??[])]
const refs=project=>[...new Set(allFiles(project).map(file=>file.id))]
function encode(blob){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(reader.result.slice(reader.result.indexOf(',')+1));reader.onerror=reject
    reader.readAsDataURL(blob)
  })
}
export async function packFiles(project){
  const files={}, ids=refs(project)
  let total=0
  for(const id of ids){
    const blob=await readFile(id)
    if(!blob)throw new Error('Eine Referenzdatei fehlt. Prüfe die Referenzen der Wohnung und der Möbel.')
    total+=blob.size
    if(total>exportLimit)throw new Error('Die Referenzdateien überschreiten zusammen 128 MiB.')
    files[id]={type:blob.type,data:await encode(blob)}
  }
  return ids.length?{...project,attachments:files}:project
}
export async function unpackFiles(project){
  const data=project.attachments, payload=[], imported=new Map()
  let total=0
  for(const id of refs(project)){
    if(!data?.[id]){
      if(!await readFile(id))throw new Error('Im Studio-Export fehlt eine Referenzdatei.')
      continue
    }
    const {type,data:encoded}=data[id]
    if(typeof type!=='string'||type.length>100||typeof encoded!=='string'||!encoded.length||encoded.length>fileLimit*4/3+8)throw new Error('Ungültige Referenzdatei im Export.')
    const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(encoded):Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
    total+=bytes.length
    if(bytes.length>fileLimit||total>exportLimit)throw new Error('Die Referenzdateien überschreiten die Größenbegrenzung.')
    const replacement=newId()
    imported.set(id,replacement)
    payload.push([replacement,new Blob([bytes],{type})])
  }
  if(payload.length)await fileOperation('readwrite',store=>{for(const [id,blob] of payload)store.put(blob,id)})
  for(const file of allFiles(project)){
    if(imported.has(file.id))file.id=imported.get(file.id)
  }
  delete project.attachments
}

// Validate the entire export budget before writing anything. A single
// transaction keeps a failed batch from leaving half a room in the database.
export async function storeReferences(entries,assets){
  const pending=new Map(),refs=entries.map(({file,ref})=>{
    if(!file)return {...ref}
    if(!file.size||file.size>fileLimit)throw new Error('Pro Datei sind bis zu 32 MiB möglich.')
    const id=newId()
    pending.set(id,file)
    return {...ref,id,name:file.name.slice(0,180)}
  })
  let bytes=0
  for(const id of new Set(allFiles({references:refs,assets}).map(f=>f.id))){
    const blob=pending.get(id)??await readFile(id)
    if(!blob)throw new Error('Eine gespeicherte Datei fehlt. Entferne den betreffenden Eintrag oder füge die Datei erneut hinzu.')
    bytes+=blob.size
    if(bytes>exportLimit)throw new Error('Alle Anhänge einschließlich Möbel dürfen zusammen maximal 128 MiB groß sein.')
  }
  if(pending.size)await fileOperation('readwrite',store=>{
    for(const [id,file] of pending)store.put(file,id)
  })
  return refs
}
