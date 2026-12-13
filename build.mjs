import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root=dirname(fileURLToPath(import.meta.url))
const privatePath=join(root,'src/studio.private.json')
const settings=existsSync(privatePath)?JSON.parse(readFileSync(privatePath,'utf8')):{}
const css=readFileSync(join(root,'src/styles.css'),'utf8')
const shell=readFileSync(join(root,'src/index.html'),'utf8')
const license=readFileSync(join(root,'vendor/THREE-LICENSE.txt'),'utf8')
const fonts=[
  {family:'Syne',file:'Syne',weight:'400 800',stretch:'normal'},
  {family:'Instrument Sans',file:'InstrumentSans',weight:'400 700',stretch:'75% 100%'},
].map(({family,file,weight,stretch})=>{
  const font=readFileSync(join(root,'vendor/fonts',file+'.ttf')).toString('base64')
  const notice=readFileSync(join(root,'vendor/fonts',file+'-OFL.txt'),'utf8')
  return `/* ${notice} */\n@font-face{font-family:"${family}";src:url(data:font/ttf;base64,${font}) format("truetype");font-weight:${weight};font-stretch:${stretch};font-style:normal;font-display:swap}`
}).join('\n')
function build(profile,filename){
  const bundle=execFileSync(process.argv[2]??'esbuild',[
    'src/app.mjs','--bundle','--format=iife','--platform=browser','--target=es2022',
    '--define:STUDIO_SETTINGS='+JSON.stringify(profile==='portable'?{}:settings),
    '--define:STUDIO_PORTABLE='+String(profile==='portable'),'--minify-syntax','--charset=utf8',
    '--loader:.webp=dataurl','--loader:.jpg=dataurl','--alias:studio-profile=./src/'+profile+'-profile.mjs',
    '--alias:three=./vendor/three.module.min.js','--legal-comments=inline',
  ],{cwd:root,encoding:'utf8',maxBuffer:5e6})

  const html=shell
    .replace('/* STUDIO_STYLES */',()=>fonts+'\n'+css)
    .replace('/* STUDIO_APP */',()=>`/*\n${license}\n*/\n${bundle.replaceAll(/<\/script/gi,'<\\/script')}`)

  if(profile==='portable'){
    // The portable entry must not ship the local floor plan, camera setups,
    // neighbourhood location, embedded listing photograph or local recordings.
    const privateCoordinates=Object.values(settings.location??{}).map(String).filter(value=>value.length>=6)
    for(const text of ['Schöneberg','schoeneberg',...privateCoordinates,...(settings.mattress?[settings.mattress]:[]),'3285673546',
      'bedroom-north','kitchen-wall-return','st-dining','shooting-sheer','references/fotos','data:image/webp;base64,']){
      if(html.includes(text))throw new Error('Lokale Projektdaten in der portablen Version: '+text)
    }
  }
  mkdirSync(join(root,'dist'),{recursive:true})
  writeFileSync(join(root,'dist',filename),html)
  console.log(`Built dist/${filename} · ${Buffer.byteLength(html)} bytes`)
}
build('local','index.html')
build('portable','First-Floor-Studio.html')
