import * as T from '../vendor/three.module.min.js'
import {readFile} from './inventory-files.mjs'

const types={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}
const reads={5120:'getInt8',5121:'getUint8',5122:'getInt16',5123:'getUint16',5125:'getUint32',5126:'getFloat32'}
const widths={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}
const semantics={POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv',TEXCOORD_1:'uv1',COLOR_0:'color',TANGENT:'tangent'}
const supported=new Set(['KHR_materials_unlit','KHR_texture_transform','KHR_mesh_quantization'])
function assertGlb(condition,message){if(!condition)throw new Error(message??'Das GLB-Modell enthält ungültige Geometriedaten.')}

export async function loadGlb(buffer){
  const view=new DataView(buffer)
  assertGlb(view.byteLength>=20&&view.getUint32(0,true)===0x46546c67&&view.getUint32(4,true)===2&&view.getUint32(8,true)===view.byteLength,
    'Erwartet wird eine eigenständige GLB-Datei (glTF 2.0).')
  let raw,binary
  for(let at=12;at+8<=view.byteLength;){
    const length=view.getUint32(at,true), type=view.getUint32(at+4,true)
    assertGlb(at+8+length<=view.byteLength)
    if(type===0x4e4f534a)raw=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,at+8,length)).trim())
    if(type===0x004e4942)binary=new DataView(buffer,at+8,length)
    at+=8+length
  }
  assertGlb(raw?.asset?.version==='2.0'&&binary&&!raw.buffers?.some(b=>b.uri)&&!raw.images?.some(i=>i.uri)&&
    !raw.extensionsRequired?.some(extension=>!supported.has(extension)),
    'Das Modell muss Texturen und Geometrie enthalten und ohne externe Dateien oder Kompressions-Erweiterungen auskommen.')
  assertGlb(Array.isArray(raw.nodes)&&raw.nodes.length<15000&&Array.isArray(raw.meshes))
  const byteView=index=>{
    const v=raw.bufferViews[index]
    assertGlb(v&&v.buffer===0&&Number.isInteger(v.byteLength)&&v.byteLength>=0)
    const offset=v.byteOffset??0
    assertGlb(Number.isInteger(offset)&&offset>=0&&offset+v.byteLength<=binary.byteLength)
    return new DataView(binary.buffer,binary.byteOffset+offset,v.byteLength)
  }
  const accessors=new Map()
  let components=0
  function attribute(index){
    if(accessors.has(index))return accessors.get(index)
    const a=raw.accessors[index], Type=types[a?.componentType], size=widths[a?.type]
    assertGlb(Type&&size&&!a.sparse&&Number.isInteger(a.count)&&a.count>0,'Dieses GLB enthält einen nicht unterstützten Geometriespeicher.')
    const source=byteView(a.bufferView), byte=Type.BYTES_PER_ELEMENT, stride=raw.bufferViews[a.bufferView].byteStride??size*byte
    const start=a.byteOffset??0
    components+=a.count*size
    assertGlb(components<=12e6&&Number.isInteger(start)&&start>=0&&stride>=size*byte&&start+(a.count-1)*stride+size*byte<=source.byteLength)
    const data=new Type(a.count*size), method=reads[a.componentType]
    for(let i=0;i<a.count;i++)for(let j=0;j<size;j++)data[i*size+j]=source[method](start+i*stride+j*byte,true)
    if(Type===Float32Array)assertGlb(data.every(Number.isFinite))
    const attr=new T.BufferAttribute(data,size,Boolean(a.normalized))
    accessors.set(index,attr);return attr
  }

  const images=new Map()
  async function tex(info,color=false){
    if(!info)return null
    const definition=raw.textures[info.index], image=raw.images[definition.source], sampler=raw.samplers?.[definition.sampler]
    if(!images.has(image)){
      const bytes=byteView(image.bufferView)
      assertGlb(['image/png','image/jpeg','image/webp'].includes(image.mimeType))
      images.set(image,createImageBitmap(new Blob([bytes],{type:image.mimeType}),{colorSpaceConversion:'none'}))
    }
    const texture=new T.Texture(await images.get(image))
    const wrap={33071:T.ClampToEdgeWrapping,33648:T.MirroredRepeatWrapping,10497:T.RepeatWrapping}
    const filters={9728:T.NearestFilter,9729:T.LinearFilter,9984:T.NearestMipmapNearestFilter,9985:T.LinearMipmapNearestFilter,
      9986:T.NearestMipmapLinearFilter,9987:T.LinearMipmapLinearFilter}
    texture.flipY=false;texture.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace
    texture.wrapS=wrap[sampler?.wrapS]??T.RepeatWrapping;texture.wrapT=wrap[sampler?.wrapT]??T.RepeatWrapping
    texture.minFilter=filters[sampler?.minFilter]??T.LinearMipmapLinearFilter;texture.magFilter=filters[sampler?.magFilter]??T.LinearFilter
    const transform=info.extensions?.KHR_texture_transform
    texture.channel=transform?.texCoord??info.texCoord??0
    if(transform?.offset)texture.offset.fromArray(transform.offset)
    if(transform?.scale)texture.repeat.fromArray(transform.scale)
    if(transform?.rotation)texture.rotation=transform.rotation
    texture.needsUpdate=true;return texture
  }
  const materials=new Map()
  function material(index,vertexColors){
    const key=index+'|'+vertexColors
    if(!materials.has(key))materials.set(key,(async()=>{
      const m=raw.materials?.[index]??{}, p=m.pbrMetallicRoughness??{}, rgba=p.baseColorFactor??[1,1,1,1]
      const transparent=m.alphaMode==='BLEND', color=new T.Color().fromArray(rgba)
      const common={color,opacity:rgba[3],transparent,depthWrite:!transparent,alphaTest:m.alphaMode==='MASK'?(m.alphaCutoff??.5):0,
        side:m.doubleSided?T.DoubleSide:T.FrontSide,vertexColors,map:await tex(p.baseColorTexture,true)}
      if(m.extensions?.KHR_materials_unlit)return new T.MeshBasicMaterial(common)
      const packed=await tex(p.metallicRoughnessTexture)
      const normalMap=await tex(m.normalTexture), emissiveMap=await tex(m.emissiveTexture)
      return new T.MeshStandardMaterial({...common,roughness:p.roughnessFactor??1,metalness:p.metallicFactor??1,
        roughnessMap:packed,metalnessMap:packed,normalMap,normalScale:new T.Vector2().setScalar(m.normalTexture?.scale??1),
        aoMap:await tex(m.occlusionTexture),aoMapIntensity:m.occlusionTexture?.strength??1,
        emissive:new T.Color().fromArray(m.emissiveFactor??[0,0,0]),emissiveMap})
    })())
    return materials.get(key)
  }
  const meshes=new Map()
  function mesh(index){
    if(!meshes.has(index))meshes.set(index,Promise.all(raw.meshes[index].primitives.map(async primitive=>{
      assertGlb((primitive.mode??4)===4&&primitive.attributes?.POSITION!==undefined&&!primitive.targets,
        'Für den Import werden statische, triangulierte GLB-Modelle unterstützt.')
      const geometry=new T.BufferGeometry()
      for(const [semantic,accessor] of Object.entries(primitive.attributes)){
        if(Object.hasOwn(semantics,semantic))geometry.setAttribute(semantics[semantic],attribute(accessor))
      }
      const count=geometry.attributes.position.count
      assertGlb(geometry.attributes.position.itemSize===3&&Object.values(geometry.attributes).every(a=>a.count===count))
      if(primitive.indices!==undefined){
        const indices=attribute(primitive.indices)
        assertGlb(indices.itemSize===1&&[Uint8Array,Uint16Array,Uint32Array].some(Type=>indices.array instanceof Type)&&indices.array.every(i=>i<count))
        geometry.setIndex(indices)
      }
      if(!geometry.attributes.normal)geometry.computeVertexNormals()
      const object=new T.Mesh(geometry,await material(primitive.material,Boolean(geometry.attributes.color)))
      object.castShadow=object.receiveShadow=true
      return object
    })))
    return meshes.get(index)
  }
  const nodes=new Set()
  async function node(index){
    const data=raw.nodes[index]
    assertGlb(data&&!nodes.has(index)&&data.skin===undefined,'Das GLB benötigt einen statischen, gültigen Szenenbaum.')
    nodes.add(index)
    const object=new T.Group()
    if(data.matrix)new T.Matrix4().fromArray(data.matrix).decompose(object.position,object.quaternion,object.scale)
    else{
      if(data.translation)object.position.fromArray(data.translation)
      if(data.rotation)object.quaternion.fromArray(data.rotation)
      if(data.scale)object.scale.fromArray(data.scale)
    }
    if(data.mesh!==undefined)object.add(...(await mesh(data.mesh)).map(m=>m.clone()))
    for(const child of data.children??[])object.add(await node(child))
    return object
  }
  const root=new T.Group(), scene=raw.scenes?.[raw.scene??0]
  assertGlb(scene?.nodes?.length)
  for(const index of scene.nodes)root.add(await node(index))
  const bounds=new T.Box3().setFromObject(root), size=bounds.getSize(new T.Vector3())
  assertGlb(size.toArray().every(n=>Number.isFinite(n)&&n>1e-7),'Das 3D-Modell muss drei messbare Abmessungen haben.')
  return {root,bounds,size}
}

const models=new Map()
export function savedModel(id,ready){
  if(!models.has(id)){
    const entry={model:null,error:null,handlers:new Set([ready])}
    models.set(id,entry)
    readFile(id).then(file=>{
      if(!file)throw new Error('Die GLB-Datei fehlt.')
      return file.arrayBuffer()
    }).then(loadGlb).then(model=>{entry.model=model},error=>{entry.error=error.message}).finally(()=>{
      for(const handler of entry.handlers)handler?.()
      entry.handlers.clear()
    })
  }
  const entry=models.get(id)
  if(!entry.model&&!entry.error)entry.handlers.add(ready)
  return entry.model
}
export function fitModel(model,dimensions){
  const root=model.root.clone(true), centered=model.bounds.getCenter(new T.Vector3())
  const offset=new T.Group(), scale=new T.Group()
  root.position.sub(new T.Vector3(centered.x,model.bounds.min.y,centered.z))
  offset.add(root)
  const [width,depth,height]=dimensions
  scale.scale.set(width/1000/model.size.x,height/1000/model.size.y,depth/1000/model.size.z)
  scale.add(offset)
  return scale
}
