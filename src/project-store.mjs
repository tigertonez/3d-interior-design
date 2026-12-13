import {newId} from './model.mjs'

// A project is one independent record. Keep the original root key so existing
// v4 installs can still load their home. Never merge histories across flats.
export function projectStore(home,storage=()=>localStorage){
  const prefix=home+'-flat-',last=home+'-active'
  const temporary=new Map()
  const keyForNew=()=>prefix+newId()
  const allowed=key=>key===home||key?.startsWith(prefix)
  const read=key=>temporary.get(key)??storage().getItem(key)
  function initial(linked){
    const key=linked??storage().getItem(last)
    return allowed(key)&&read(key)?key:home
  }
  function save(key,project){
    const value=JSON.stringify(project)
    try{
      storage().setItem(key,value)
      temporary.delete(key)
      return true
    }catch{
      temporary.set(key,value)
      return false
    }
  }
  function entries(){
    const keys=new Set(temporary.keys()),list=[]
    try{for(const key of Object.keys(storage()))if(allowed(key))keys.add(key)}catch{}
    for(const key of keys){
      try{
        const data=JSON.parse(read(key))
        if(data?.format==='first-floor-studio')list.push({key,name:data.name,temporary:temporary.has(key)})
      }catch{continue}
    }
    return list
  }
  function uniqueName(original){
    const names=new Set(entries().map(p=>p.name))
    let name=original
    for(let i=2;names.has(name);i++)name=original.slice(0,164)+' ('+i+')'
    return name
  }
  function select(key){
    try{storage().setItem(last,key)}catch{}
  }
  return {initial,read,save,select,entries,keyForNew,uniqueName}
}
