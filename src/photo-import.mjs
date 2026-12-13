import {fileLimit} from './inventory-files.mjs'

const longestEdge=2200
const documents=/\.(pdf|mp4|mov|webm|m4v|usdz?|obj|ply|glb|json|e57)$/i
const images=/\.(jpe?g|jfif|png|webp|avif|gif|heic|heif)$/i
export const photoMime=/^image\/(jpeg|png|webp|gif|avif|heic|heif)$/i

export function classify(file){
  if(!file.size||file.size>fileLimit)throw new Error('Wähle eine nicht leere Datei bis 32 MiB.')
  if(photoMime.test(file.type)||images.test(file.name))return 'photo'
  if(documents.test(file.name)||file.type.startsWith('video/'))return 'scan'
  throw new Error('Wähle ein Foto, einen PDF-Grundriss, ein Video oder eine Scandatei.')
}

// Re-encoding the decoded pixels respects the camera orientation and leaves
// location metadata out of the copy. Never replace the original on the device.
export async function prepareReference(file){
  const kind=classify(file)
  if(kind!=='photo')return {file,kind}
  const img=new Image(),url=URL.createObjectURL(file)
  try{
    img.src=url
    try{await img.decode()}catch{
      throw new Error('Dieses Bild lässt sich hier nicht lesen. Speichere es als JPG oder PNG und versuche es erneut.')
    }
    const w=img.naturalWidth,h=img.naturalHeight
    if(!w||!h)throw new Error('Das Foto hat keine lesbare Bildgröße.')
    const ratio=Math.min(1,longestEdge/Math.max(w,h))
    const c=document.createElement('canvas')
    c.width=Math.max(1,Math.round(w*ratio));c.height=Math.max(1,Math.round(h*ratio))
    const ctx=c.getContext('2d')
    ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height)
    ctx.imageSmoothingQuality='high';ctx.drawImage(img,0,0,c.width,c.height)
    const blob=await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',.89))
    if(!blob)throw new Error('Das Foto konnte nicht vorbereitet werden.')
    const name=(file.name.replace(/\.[^.]*$/,'').trim().slice(0,170)||'Foto')+'.jpg'
    return {file:new File([blob],name,{type:'image/jpeg'}),kind}
  }finally{URL.revokeObjectURL(url)}
}

// x/y are normalized positions in a flat, axis-aligned floor plan, not
// coordinates in a perspective room photo. Use pixels for the aspect ratio.
export function planDepth(points,pixelWidth,pixelHeight,widthCm){
  if(points.length!==2||points.some(p=>p.length!==2||p.some(x=>!Number.isFinite(x)||x<0||x>1)))
    throw new Error('Markiere zwei gegenüberliegende Innenecken.')
  const [a,b]=points
  const dx=Math.abs(b[0]-a[0])*pixelWidth,dy=Math.abs(b[1]-a[1])*pixelHeight
  if(!(dx>=5&&dy>=5))throw new Error('Die Markierung ist zu klein. Wähle diagonal gegenüberliegende Ecken.')
  if(!Number.isFinite(widthCm)||widthCm<80||widthCm>2500)throw new Error('Gib die bekannte Innenbreite in cm ein.')
  const depth=Math.round(10*widthCm*dy/dx)/10
  if(!Number.isFinite(depth)||depth<80||depth>2500)throw new Error('Prüfe die Ecken. Die berechnete Tiefe liegt außerhalb von 80 bis 2.500 cm.')
  return depth
}
