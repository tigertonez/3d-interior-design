import { execFile } from 'node:child_process'
import { readFile, unwatchFile, watchFile } from 'node:fs'
import { createServer } from 'node:http'

const host='127.0.0.1',port=4173
const address=`http://${host}:${port}/`
const directory=new URL('./dist/',import.meta.url)
const page=new URL('index.html',directory)
const clients=new Set()
const reloadClient="<script>const previewUpdates=new EventSource('/updates');previewUpdates.addEventListener('reload',()=>location.reload());</script>"
function reload(current,previous) {
  if(!current.isFile()||current.mtimeMs===previous.mtimeMs&&current.size===previous.size)return
  for(const response of clients)response.write('event: reload\ndata: index.html\n\n')
}

const server=createServer((request,response)=>{
  const path=request.url?.split('?')[0]
  if(request.method!=='GET'){
    response.writeHead(405,{Allow:'GET'}).end();return
  }
  if(path==='/updates'){
    response.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store'})
    response.write(': Vorschau verbunden\n\n')
    clients.add(response)
    response.on('close',()=>clients.delete(response))
    return
  }
  if(path!=='/'&&path!=='/index.html'){
    response.writeHead(404).end();return
  }
  readFile(page,'utf8',(error,html)=>{
    if(error){
      response.writeHead(503,{'Content-Type':'text/plain; charset=utf-8'}).end('Die Vorschau-Datei dist/index.html fehlt.');return
    }
    response.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'})
    response.end(html.replace('</body>',()=>reloadClient+'</body>'))
  })
})
server.on('error',error=>{
  console.error(error.code==='EADDRINUSE'?`Port ${port} ist belegt. Falls die Vorschau bereits läuft, öffne ${address}`:error.message)
  process.exitCode=1
})
server.listen(port,host,()=>{
  console.log(`First Floor Studio · ${address}\nZum Beenden Ctrl+C drücken.`)
  watchFile(page,{interval:600,persistent:false},reload)
  if(process.argv.includes('--open')&&process.platform==='darwin')execFile('open',[address],error=>{
    if(error)console.log(`Öffne ${address} im Browser.`)
  })
})
function stop(){
  unwatchFile(page,reload)
  for(const response of clients)response.end()
  server.close()
}
process.once('SIGINT',stop)
process.once('SIGTERM',stop)
