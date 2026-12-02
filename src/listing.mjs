import { dimensions, parseDimensions } from './model.mjs'

export function kleinanzeigenLink(input) {
  try{
    const url=new URL(input)
    if(!['kleinanzeigen.de','www.kleinanzeigen.de','ebay-kleinanzeigen.de','www.ebay-kleinanzeigen.de'].includes(url.hostname)||
      !['https:','http:'].includes(url.protocol)||url.username||url.password||url.port)return null
    const match=url.pathname.match(/^\/s-anzeige\/([^/]+)\/(\d+)-\d+-\d+\/?$/)
    if(!match)return null
    const slug=decodeURIComponent(match[1]).replaceAll(/[-_]+/g,' ').trim().slice(0,85)
    const title=slug?slug[0].toLocaleUpperCase('de')+slug.slice(1):''
    return {url:'https://www.kleinanzeigen.de'+url.pathname.replace(/\/$/,''),id:match[2],title}
  }catch{return null}
}

export function isKleinanzeigen(input) {
  try{return /^(www\.)?(ebay-)?kleinanzeigen\.de$/.test(new URL(input).hostname)}
  catch{return false}
}

export function readListing(input) {
  const text=String(input??'').slice(0,15000)
  const data=parseDimensions(text)
  // A three-number group is mapped only when its order is stated in the text.
  const group=String.raw`(\d+(?:[.,]\d+)?)\s*[x×]\s*(\d+(?:[.,]\d+)?)\s*[x×]\s*(\d+(?:[.,]\d+)?)\s*(mm|cm|m)\b`
  const order=String.raw`([bth])\s*[/x×]\s*([bth])\s*[/x×]\s*([bth])`
  const found=[...text.matchAll(new RegExp(order+String.raw`\s*[:=]?\s*`+group,'gi'))]
    .map(m=>({order:m.slice(1,4),values:m.slice(4,7),unit:m[7]}))
  for(const m of text.matchAll(new RegExp(group+String.raw`\s*\(?\s*`+order,'gi'))){
    found.push({order:m.slice(5,8),values:m.slice(1,4),unit:m[4]})
  }
  const byField=Object.fromEntries(dimensions.map((field,i)=>[field,
    new Set([data.sizes[i],...(data.conflicts.find(c=>c.field===field)?.values??[])].filter(n=>n!==null))]))
  const letter={b:'width',t:'depth',h:'height'}
  for(const {order,values,unit} of found){
    const unique=new Set(order.map(c=>c.toLowerCase()))
    if(unique.size!==3)continue
    const scale={mm:1,cm:10,m:1000}[unit.toLowerCase()]
    order.forEach((c,i)=>{
      const value=Math.round(Number(values[i].replace(',','.'))*scale)
      if(value>0&&value<=15000)byField[letter[c.toLowerCase()]].add(value)
    })
  }
  const prices=[...new Set([...text.matchAll(/(?:^|\s)(\d{1,6}(?:\.\d{3})*(?:,\d{1,2})?)\s*(?:€|EUR\b)/giu)]
    .map(m=>Number(m[1].replaceAll('.','').replace(',','.'))))]
  return {
    sizes:dimensions.map(field=>byField[field].size===1?[...byField[field]][0]:null),
    conflicts:dimensions.filter(field=>byField[field].size>1).map(field=>({field,values:[...byField[field]]})),
    price:prices.length===1?prices[0]:null,
    ambiguousSize:!found.length&&new RegExp(group,'i').test(text),
  }
}

export const listingKinds={
  box:'Maßbox',lowboard:'Sideboard / Kommode',cabinet:'Schrank',shelf:'Regal',table:'Tisch',
  chair:'Stuhl',office:'Schreibtischstuhl',sofa:'Sofa',bedframe:'Bettgestell',
  bench:'Kücheninsel',rug:'Teppich',
}
const furniturePatterns=[
  ['lowboard',/\b(?:sideboards?|lowboards?|highboards?|kommoden?)\b/],
  ['cabinet',/\b(?:[\p{L}]*schr[aä]nk(?:e|en)?|vitrinen?)\b/u],
  ['shelf',/\b[\p{L}]*regal(?:e|en)?\b/u],
  ['office',/\b(?:büro|schreibtisch|dreh)[-\s]?st(?:uhl|ühle)\b/u],
  ['table',/\b[\p{L}]*tisch(?:e|en)?\b/u],
  ['chair',/\b[\p{L}]*st(?:uhl|ühle|ühlen)\b/u],
  ['sofa',/\b[\p{L}]*(?:sofas?|couch|couchen|couches)\b/u],
  ['bedframe',/\b(?:bett(?:gestell|rahmen)?|polsterbett|holzbett|doppelbett)\b/],
  ['bench',/\b(?:kücheninsel|rimforsa)\b/],
  ['rug',/\b(?:[\p{L}]*teppich(?:e|en)?|teppichläufer)\b/u],
]
function kindsIn(text){
  const input=String(text??'').toLocaleLowerCase('de')
  const office=/\b(?:büro|schreibtisch|dreh)[-\s]+st(?:uhl|ühle)\b/gu
  const cleaned=input.replace(office,'bürostuhl')
  const matches=furniturePatterns.filter(([,pattern])=>pattern.test(cleaned)).map(([kind])=>kind)
  return matches.includes('office')?matches.filter(kind=>kind!=='chair'):matches
}

export function suggestListingKind(title,description){
  const named=kindsIn(title)
  if(named.length)return named.length===1?named[0]:'box'
  const described=kindsIn(String(description??'').slice(0,300))
  return described.length===1?described[0]:'box'
}
