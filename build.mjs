import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root=dirname(fileURLToPath(import.meta.url))
const css=readFileSync(join(root,'src/styles.css'),'utf8')
const shell=readFileSync(join(root,'src/index.html'),'utf8')
const license=readFileSync(join(root,'vendor/THREE-LICENSE.txt'),'utf8')
const bundle=execFileSync(process.argv[2]??'esbuild',[
  'src/app.mjs','--bundle','--format=iife','--platform=browser','--target=es2022',
  '--loader:.webp=dataurl',
  '--alias:three=./vendor/three.module.min.js','--legal-comments=inline',
],{cwd:root,encoding:'utf8',maxBuffer:5e6})

const html=shell
  .replace('/* STUDIO_STYLES */',()=>css)
  .replace('/* STUDIO_APP */',()=>`/*\n${license}\n*/\n${bundle.replaceAll(/<\/script/gi,'<\\/script')}`)

mkdirSync(join(root,'dist'),{recursive:true})
writeFileSync(join(root,'dist/index.html'),html)
console.log(`Built dist/index.html · ${Buffer.byteLength(html)} bytes`)
